import { CanvasTexture, MeshStandardMaterial, RepeatWrapping } from 'three';
import { shared } from '../resources';

/** One tileable field of mineral grain, chipped seams and fine cracks for all of the masonry. */
function stoneMap() {
  return shared('map:stone', () => {
    let seed = 713;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#bababa';
    ctx.fillRect(0, 0, size, size);

    // Interpolate overlapping octaves. Duplicate the first row/column for seamless filtering.
    const grain = document.createElement('canvas');
    for (let n = 8; n <= size; n *= 2) {
      grain.width = grain.height = n + 1;
      const g = grain.getContext('2d')!;
      const pixels = g.createImageData(n + 1, n + 1);
      const noise = Uint8Array.from({ length: n * n }, () => random() * 255);
      for (let y = 0; y <= n; y++) {
        for (let x = 0; x <= n; x++) {
          const i = (y * (n + 1) + x) * 4;
          pixels.data.fill(noise[(y % n) * n + x % n], i, i + 3);
          pixels.data[i + 3] = 255;
        }
      }
      g.putImageData(pixels, 0, 0);
      ctx.globalAlpha = n === 8 ? 0.38 : 0.14;
      ctx.drawImage(grain, 0.5, 0.5, n, n, 0, 0, size, size);
    }

    // Draw across the wrap boundary, including a pale chipped edge on one lip.
    for (let i = 0; i < 62; i++) {
      const path = new Path2D();
      let x = random() * size, y = random() * size;
      path.moveTo(x, y);
      const a = random() * Math.PI * 2;
      const length = 2 + Math.floor(random() ** 3 * 10);
      for (let j = 0; j < length; j++) {
        const angle = a + (random() - 0.5) * 2.4;
        x += Math.sin(angle) * (3 + random() * 11);
        y += Math.cos(angle) * (3 + random() * 11);
        path.lineTo(x, y);
        if (random() < 0.22) {
          path.lineTo(x + Math.cos(angle) * 11, y - Math.sin(angle) * 11);
          path.moveTo(x, y);
        }
      }
      ctx.globalAlpha = 0.28 + random() * 0.48;
      ctx.lineWidth = 0.7 + random() * 1.6;
      for (const dx of [-size, 0, size]) {
        for (const dy of [-size, 0, size]) {
          ctx.setTransform(1, 0, 0, 1, dx, dy + 1.6);
          ctx.strokeStyle = '#ececec';
          ctx.stroke(path);
          ctx.translate(0, -1.6);
          ctx.strokeStyle = '#0c0c0c';
          ctx.stroke(path);
        }
      }
    }
    const map = new CanvasTexture(canvas);
    map.wrapS = map.wrapT = RepeatWrapping;
    return map;
  });
}

/** Project in board space so neighbouring blocks sample different stone, even when instanced. */
export function stoneMaterial() {
  return shared('mat:stonework', () => {
    const mat = new MeshStandardMaterial({ vertexColors: true, map: stoneMap(), roughness: 0.89 });
    mat.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
        #include <uv_vertex>
        vec4 stonePos = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          stonePos = instanceMatrix * stonePos;
        #endif
        vMapUv = (stonePos.xz + stonePos.y * vec2(0.75, -0.66)) / 6.0;
      `);
    };
    return mat;
  });
}
