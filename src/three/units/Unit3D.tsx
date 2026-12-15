/**
 * One unit on the 3D board: its procedural model plus ground ring, blob shadow and target bracket.
 * Driven entirely from `UnitView` (the same view state the SVG tokens use); motion happens in
 * useFrame on refs, never through per-frame React state.
 */

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getEnemy } from '../../engine/data/enemies';
import { getHeroClass, isHeroClassId } from '../../engine/data/heroes';
import { getStance } from '../../engine/data/stances';
import type { Unit } from '../../engine/types';
import { useGame, type UnitMotion, type UnitView } from '../../store/gameStore';
import { arc, easeOutBack, easeOutCubic, lunge, moveSeconds, progress, shake } from './motion';
import { facingYaw, hexToWorld } from '../../ui/layout';
import { hexPointerHandlers } from '../PickLayer';
import { noRaycast, shared } from '../resources';
import { buildUnitModel } from './models';
import { registerAnchor } from '../labels/LabelProjector';

export const BOSS_SCALE = 1.35;
const FLY_HEIGHT = 0.26;

function blobTexture(): THREE.Texture {
  return shared('tex:blob', () => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    if (g) {
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(0,0,0,0.85)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

function flatPlane(): THREE.BufferGeometry {
  return shared('geo:plane1', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
}

function ringGeo(inner: number, outer: number): THREE.BufferGeometry {
  return shared(`geo:uring:${inner}:${outer}`, () => new THREE.RingGeometry(inner, outer, 48).rotateX(-Math.PI / 2));
}

/** Four arc segments: the "this can be targeted" bracket around a unit. */
function bracketGeo(): THREE.BufferGeometry {
  return shared('geo:bracket', () => {
    const arcs = [0, 1, 2, 3].map((i) => new THREE.RingGeometry(0.62, 0.7, 10, 1, i * (Math.PI / 2) + 0.25, Math.PI / 2 - 0.5));
    const merged = mergeGeometries(arcs) ?? new THREE.BufferGeometry();
    arcs.forEach((a) => a.dispose());
    return merged.rotateX(-Math.PI / 2);
  });
}

export interface Unit3DProps {
  unit: Unit;
  view: UnitView;
  groundY: number;
  selected: boolean;
  active: boolean;
  focused: boolean;
  exhausted: boolean;
  /** Colour of the "valid target" bracket, if this unit can be targeted by the selected ability. */
  targetColor: string | null;
  targetHovered: boolean;
}

const now = () => performance.now() / 1000;
const speed = () => useGame.getState().speed;

/** Run `fn` when `value` changes after mount (tick counters, flags). */
function useOnChange<T>(value: T, fn: (value: T) => void): void {
  const prev = useRef(value);
  const cb = useRef(fn);
  cb.current = fn;
  useEffect(() => {
    if (Object.is(prev.current, value)) return;
    prev.current = value;
    cb.current(value);
  }, [value]);
}

interface AnimState {
  from: THREE.Vector3;
  to: THREE.Vector3;
  moveStart: number | null;
  moveDur: number;
  motion: UnitMotion;
  teleportStart: number | null;
  lungeStart: number | null;
  lungeDir: { x: number; z: number };
  castStart: number | null;
  hitStart: number | null;
  healStart: number | null;
  spawnStart: number;
  deathStart: number | null;
}

const HIT_COLOR = new THREE.Color('#ffd0c8');
const HEAL_COLOR = new THREE.Color('#4ade80');

/**
 * Additive "flash shells": a copy of every model mesh (sharing its geometry) with one per-unit material,
 * hidden except while the unit flashes on a hit or heal. Shared model materials stay untouched.
 */
function useFlashShells(root: THREE.Object3D) {
  const flash = useMemo(() => {
    const material = new THREE.MeshBasicMaterial({
      color: HIT_COLOR,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const sources: THREE.Mesh[] = [];
    root.traverse((o) => {
      if (o instanceof THREE.Mesh) sources.push(o);
    });
    const shells = sources.map((src) => {
      const shell = new THREE.Mesh(src.geometry, material);
      shell.raycast = noRaycast;
      shell.visible = false;
      shell.renderOrder = 6;
      src.add(shell);
      return shell;
    });
    return { material, shells };
  }, [root]);
  useEffect(
    () => () => {
      flash.shells.forEach((s) => s.removeFromParent());
      flash.material.dispose();
    },
    [flash],
  );
  return flash;
}

export function Unit3D({ unit, view, groundY, selected, active, focused, exhausted, targetColor, targetHovered }: Unit3DProps) {
  const model = useMemo(() => buildUnitModel(unit.defId), [unit.defId]);
  useEffect(() => () => model.dispose(), [model]);
  const flash = useFlashShells(model.root);
  const weapon = useMemo(() => {
    const w = model.root.getObjectByName('weapon');
    return w ? { node: w, baseX: w.rotation.x } : null;
  }, [model]);

  const outer = useRef<THREE.Group>(null);
  const actionRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Object3D>(null);
  // Labels (HP bar etc.) follow this point, which moves with the unit but not with its facing.
  useEffect(() => registerAnchor(`unit:${unit.id}`, headRef.current), [unit.id]);
  const facingRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const bracketRef = useRef<THREE.Mesh>(null);
  const phase = useMemo(() => (unit.id.charCodeAt(unit.id.length - 1) % 17) * 0.37, [unit.id]);

  const hero = isHeroClassId(unit.defId);
  const color = isHeroClassId(unit.defId) ? getHeroClass(unit.defId).color : getEnemy(unit.defId).color;
  const teamColor = hero ? color : '#dc2626';
  const flying = unit.attributes.includes('flying');
  const structure = unit.attributes.includes('object');
  const scale = unit.boss ? BOSS_SCALE : 1;
  const target = hexToWorld(view.pos);
  const yaw = facingYaw(view.facing);
  const ringColor = focused && !hero ? '#fbbf24' : teamColor;
  const stanceColor = unit.stance && unit.stance !== 'sentinel' && !view.dying ? getStance(unit.stance).color : null;

  const anim = useRef<AnimState>({
    from: new THREE.Vector3(target.x, groundY, target.z),
    to: new THREE.Vector3(target.x, groundY, target.z),
    moveStart: null,
    moveDur: 0,
    motion: 'walk',
    teleportStart: null,
    lungeStart: null,
    lungeDir: { x: 0, z: 1 },
    castStart: null,
    hitStart: null,
    healStart: null,
    spawnStart: now(),
    deathStart: view.dying ? now() : null,
  });

  // Hex changed: walk (with a footstep hop), slide (push) or blink (teleport) to the new spot.
  useOnChange(`${target.x},${target.z},${groundY}`, () => {
    const a = anim.current;
    const o = outer.current;
    a.from.copy(o ? o.position : a.to);
    a.to.set(target.x, groundY, target.z);
    a.motion = view.motion;
    const hexes = a.from.distanceTo(a.to) / Math.sqrt(3);
    a.moveDur = moveSeconds(view.motion, hexes, speed());
    a.moveStart = a.moveDur > 0 ? now() : null;
    if (view.motion === 'teleport') a.teleportStart = now();
  });
  useOnChange(view.lungeTick, () => {
    anim.current.lungeDir = view.lunge;
    anim.current.lungeStart = now();
  });
  useOnChange(view.castTick, () => {
    anim.current.castStart = now();
  });
  useOnChange(view.hitTick, () => {
    anim.current.hitStart = now();
  });
  useOnChange(view.healTick, () => {
    anim.current.healStart = now();
  });
  useOnChange(view.dying, (dying) => {
    anim.current.deathStart = dying ? now() : null;
  });

  useFrame((state, dt) => {
    const o = outer.current;
    const act = actionRef.current;
    const f = facingRef.current;
    const b = bodyRef.current;
    if (!o || !f || !b || !act) return;
    const a = anim.current;
    const t = now();
    const sp = speed();
    const idleT = state.clock.elapsedTime + phase;
    model.update?.(idleT);

    // --- Position along the current step.
    const pm = progress(t, a.moveStart, a.moveDur);
    if (pm === null) {
      o.position.copy(a.to);
      a.moveStart = null;
    } else {
      o.position.lerpVectors(a.from, a.to, a.motion === 'push' ? easeOutCubic(pm) : pm);
      if (a.motion === 'walk' && !flying) o.position.y += arc(pm) * 0.07;
    }

    // --- Facing.
    let d = yaw - f.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    f.rotation.y += d * Math.min(1, dt * 12);

    // --- World-space action offsets: lunge toward the target, recoil shake.
    const pl = progress(t, a.lungeStart, 0.26 / sp);
    const ph = progress(t, a.hitStart, 0.36 / sp);
    const reach = pl === null ? 0 : lunge(pl) * 0.34;
    act.position.set(a.lungeDir.x * reach + (ph === null ? 0 : shake(ph) * 0.06), 0, a.lungeDir.z * reach);

    // --- Body pose: idle breathing/hover, cast lean, hit squash, heal swell, spawn rise, teleport blink, death topple.
    const pc = progress(t, a.castStart, 0.34 / sp);
    const pheal = progress(t, a.healStart, 0.6 / sp);
    const pt = progress(t, a.teleportStart, 0.3 / sp);
    const ps = progress(t, a.spawnStart, 0.5);
    const breathe = 1 + Math.sin(idleT * 2.2) * 0.018;
    let lift = flying ? FLY_HEIGHT + Math.sin(idleT * 1.8) * 0.05 : 0;
    let s = scale;
    let sy = structure ? 1 : breathe;
    let tilt = 0;
    if (!structure && pc !== null) tilt += 0.16 * arc(pc);
    if (!structure && ph !== null) {
      tilt -= 0.2 * arc(ph);
      sy *= 1 - 0.08 * arc(ph);
    }
    if (pheal !== null) s *= 1 + 0.06 * arc(pheal);
    if (pt !== null) s *= 1 - 0.9 * arc(pt);
    if (ps !== null) {
      s *= 0.3 + 0.7 * easeOutBack(ps);
      lift -= 0.6 * (1 - easeOutCubic(ps));
    }
    if (a.deathStart !== null) {
      const e = Math.min(1, (t - a.deathStart) / (0.45 / sp));
      tilt = -1.35 * easeOutCubic(e);
      lift -= 0.28 * e;
      s *= 1 - 0.3 * e;
    }
    b.position.y = lift;
    b.rotation.x = tilt;
    b.scale.set(s, s * sy, s);

    // The combat result is committed ahead of playback. Wait for visible damage
    // and the played telegraph before changing an articulated model's pose.
    if (model.pose) {
      const game = useGame.getState();
      model.pose({
        time: idleT,
        dt: dt * sp,
        cast: pc === null ? 0 : arc(pc),
        shotProgress: view.projectileCast && pc !== null ? pc : undefined,
        abilityId: pc !== null ? view.castAbilityId : undefined,
        strike: pl === null ? 0 : lunge(pl),
        step: pm !== null && a.motion === 'walk' ? arc(pm) : 0,
        blink: pt === null ? 0 : arc(pt),
        shielded: view.shield > 0,
        empowered: !game.isAnimating && unit.defId === 'spellbane' ? unit.statuses.some((status) => status.id === 'empower') : undefined,
        veilPierced: game.isAnimating ? undefined : !!unit.immuneSuppressedBy,
        stance: unit.stance,
        malice: !game.isAnimating && unit.maxMalice ? (unit.malice ?? 0) / unit.maxMalice : undefined,
        mana: !game.isAnimating && unit.maxMana ? unit.mana / unit.maxMana : undefined,
        zeal: !game.isAnimating && unit.maxZeal ? (unit.zeal ?? 0) / unit.maxZeal : undefined,
        archer: !game.isAnimating && unit.maxPrep ? { prepared: (unit.prep ?? 0) > 0, steady: !!unit.steady } : undefined,
        windingUp: !view.dying && game.telegraphs.some((tg) => tg.unitId === unit.id),
        bloodied: !!unit.bloodied && (!game.isAnimating || view.hp * 2 <= unit.maxHp),
      });
    } else if (weapon) {
      weapon.node.rotation.x = weapon.baseX - (pc === null ? 0 : 0.55 * arc(pc)) + (pl === null ? 0 : arc(pl));
    }

    // --- Flash shells: white-hot on hit, green on heal.
    const hitGlow = ph === null ? 0 : 0.9 * (1 - ph);
    const healGlow = pheal === null ? 0 : 0.55 * arc(pheal);
    const glow = Math.max(hitGlow, healGlow);
    if (glow > 0.01) {
      flash.material.color.copy(hitGlow >= healGlow ? HIT_COLOR : HEAL_COLOR);
      flash.material.opacity = glow;
    }
    const visible = glow > 0.01;
    if (flash.shells[0] && flash.shells[0].visible !== visible) for (const sh of flash.shells) sh.visible = visible;

    // --- Ground ring / bracket.
    const ring = ringRef.current;
    if (ring) {
      const pulse = selected || active ? 1 + Math.sin(idleT * 4) * 0.05 : 1;
      ring.scale.setScalar(scale * pulse);
      (ring.material as THREE.MeshBasicMaterial).opacity = a.deathStart !== null ? 0 : exhausted ? 0.3 : selected || active || focused ? 0.95 : 0.6;
    }
    const br = bracketRef.current;
    if (br) {
      br.rotation.y += dt * 0.8;
      br.scale.setScalar(scale * (targetHovered ? 1.08 : 1));
    }
  });

  const handlers = useMemo(() => hexPointerHandlers(() => unit.pos), [unit.pos]);
  // Initial transforms only: afterwards the frame loop owns position and facing (re-applying props would snap them).
  const [initial] = useState(() => ({ position: [target.x, groundY, target.z] as const, rotation: [0, yaw, 0] as const }));

  return (
    <group ref={outer} position={initial.position}>
      {/* Ground: blob shadow (smaller, fainter under flyers), team ring, target bracket. */}
      <mesh geometry={flatPlane()} position={[0, 0.015, 0]} scale={(flying ? 0.75 : 1.15) * scale} raycast={noRaycast} renderOrder={2}>
        <meshBasicMaterial map={blobTexture()} transparent depthWrite={false} opacity={flying ? 0.45 : 0.7} />
      </mesh>
      <mesh ref={ringRef} geometry={ringGeo(0.46, 0.55)} position={[0, 0.03, 0]} raycast={noRaycast} renderOrder={3}>
        <meshBasicMaterial color={ringColor} transparent opacity={0.6} depthWrite={false} toneMapped={false} />
      </mesh>
      {active && !view.dying && (
        <mesh geometry={ringGeo(0.36, 0.42)} position={[0, 0.032, 0]} scale={scale} raycast={noRaycast} renderOrder={3}>
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.55} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {stanceColor && (
        <mesh geometry={ringGeo(0.28, 0.34)} position={[0, 0.034, 0]} scale={scale} raycast={noRaycast} renderOrder={3}>
          <meshBasicMaterial color={stanceColor} transparent opacity={0.85} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {targetColor && (
        <mesh ref={bracketRef} geometry={bracketGeo()} position={[0, 0.04, 0]} raycast={noRaycast} renderOrder={4}>
          <meshBasicMaterial color={targetColor} transparent opacity={targetHovered ? 1 : 0.8} depthWrite={false} toneMapped={false} />
        </mesh>
      )}

      <group ref={actionRef}>
        <group ref={facingRef} rotation={initial.rotation}>
          <group
            ref={bodyRef}
            scale={scale}
            {...handlers}
          >
            <primitive object={model.root} />
          </group>
        </group>
      </group>

      <object3D ref={headRef} position={[0, (model.height + (flying ? FLY_HEIGHT : 0)) * scale + 0.14, 0]} />
    </group>
  );
}
