/** Build flat-shaded, vertex-painted props as one reusable buffer per model. */
import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';
import { shared } from '../resources';

export const STEP = Math.PI / 3;
export function polar(radius: number, y: number, angle: number) {
  return new Vector3(radius * Math.sin(angle), y, radius * Math.cos(angle));
}

type Layer = [radius: number, height: number, color: string];
const origin = new Vector3();

export class Model {
  private positions: number[] = [];
  private colors: number[] = [];
  private tint = new Color();

  triangle(a: Vector3, b: Vector3, c: Vector3, color: string, end = color) {
    this.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    const t = this.tint.set(color);
    this.colors.push(t.r, t.g, t.b, t.r, t.g, t.b);
    t.set(end);
    this.colors.push(t.r, t.g, t.b);
  }

  quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, color: string, end = color) {
    this.triangle(a, b, c, color, end);
    this.triangle(c, d, a, end, color);
  }

  /** Sweep from the foot, up the outside and in across the top. Each color paints the strip to the next layer. */
  profile(layers: Layer[], sides = 6, center = origin, rotation = 0) {
    for (let i = 0; i < sides; i++) {
      const a = rotation + i * Math.PI * 2 / sides;
      const b = rotation + (i + 1) * Math.PI * 2 / sides;
      for (let j = 1; j < layers.length; j++) {
        const [r, y, color] = layers[j - 1];
        const [s, h] = layers[j];
        const p = polar(r, y, a).add(center);
        const q = polar(r, y, b).add(center);
        const u = polar(s, h, b).add(center);
        const v = polar(s, h, a).add(center);
        if (r === 0) this.triangle(u, v, p, color);
        else if (s === 0) this.triangle(p, q, u, color);
        else this.quad(p, q, u, v, color);
      }
    }
  }

  /** A beveled block with a convex footprint wound counterclockwise as seen from above. */
  block(points: Vector3[], base: number, top: number, bevel: number, side: string, edge: string, face: string) {
    const center = new Vector3();
    points.forEach(p => center.add(p));
    center.divideScalar(points.length).setY(top);
    const lower = points.map(p => p.clone().setY(base));
    const upper = points.map(p => p.clone().setY(top - bevel));
    const cap = points.map(p => p.clone().lerp(center, bevel * 2).setY(top));
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length;
      this.quad(lower[i], lower[j], upper[j], upper[i], side);
      this.quad(upper[i], upper[j], cap[j], cap[i], edge);
      this.triangle(cap[i], cap[j], center, face);
    }
  }

  finish() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    return g;
  }
}

export function model(name: string, build: (model: Model) => void) {
  return shared('geo:terrain:' + name, () => {
    const m = new Model();
    build(m);
    return m.finish();
  });
}
