import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { anchors, labels } from './registry';

/** Inside the canvas: project every registered label to screen space after the camera has moved. */
export function LabelProjector() {
  const camera = useThree((s) => s.camera);
  const v = useRef(new THREE.Vector3());
  useFrame((state) => {
    const { width, height } = state.size;
    for (const entry of labels.values()) {
      const p = v.current;
      if (entry.anchor) {
        const obj = anchors.get(entry.anchor);
        if (!obj) {
          entry.el.style.visibility = 'hidden';
          continue;
        }
        obj.getWorldPosition(p);
      } else if (entry.at) {
        p.set(entry.at[0], entry.at[1], entry.at[2]);
      } else continue;
      p.y += entry.lift;
      // Shrink labels a little as the camera pulls back, so a zoomed-out board isn't buried in HP bars.
      const dist = camera.position.distanceTo(p);
      const scale = Math.min(1.1, Math.max(0.68, 12 / dist));
      p.project(camera);
      if (p.z > 1 || p.z < -1 || Math.abs(p.x) > 1.1 || Math.abs(p.y) > 1.1) {
        entry.el.style.visibility = 'hidden';
        continue;
      }
      const x = ((p.x + 1) / 2) * width;
      const y = ((1 - p.y) / 2) * height;
      entry.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      // Nearer labels draw on top of farther ones.
      entry.el.style.zIndex = String(Math.round((1 - p.z) * 10000));
      entry.el.style.visibility = 'visible';
    }
  });
  return null;
}

/** Register a 3D object as a label anchor while it's mounted. */
export function registerAnchor(id: string, obj: THREE.Object3D | null): () => void {
  if (!obj) return () => {};
  anchors.set(id, obj);
  return () => {
    if (anchors.get(id) === obj) anchors.delete(id);
  };
}
