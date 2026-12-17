import * as THREE from "three";

let gradient: THREE.DataTexture | null = null;

export function toonGradient() {
  if (gradient) return gradient;
  const data = new Uint8Array([
    70, 74, 86, 255, 140, 146, 158, 255, 206, 210, 218, 255, 255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  gradient = tex;
  return tex;
}

export function toon(color: string, emissive = "#000000", emissiveIntensity = 0) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: toonGradient(),
    emissive,
    emissiveIntensity,
  });
}

export function basic(color: string, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 1,
    toneMapped: false,
  });
}

export function box(w: number, h: number, d: number) {
  return new THREE.BoxGeometry(w, h, d);
}

export function pbr(
  color: string,
  roughness = 0.68,
  metalness = 0.04,
  emissive = "#000000",
  emissiveIntensity = 0,
) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function mulberry(seed: number) {
  let s = seed || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(size: number, paint: (ctx: CanvasRenderingContext2D, rnd: () => number) => void, seed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  paint(ctx, mulberry(seed));
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");
  if (bctx) {
    bctx.drawImage(canvas, 0, 0);
    const img = bctx.getImageData(0, 0, size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15;
      d[i] = d[i + 1] = d[i + 2] = g;
    }
    bctx.putImageData(img, 0, 0);
  }
  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.colorSpace = THREE.NoColorSpace;
  return { map, bump };
}

let maps: {
  stone: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture };
  grass: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture };
  wood: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture };
  bark: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture };
  rock: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture };
} | null = null;

export function terrainMaps() {
  if (maps) return maps;
  maps = {
    stone: makeCanvas(512, (ctx, rnd) => {
      ctx.fillStyle = "#d9d0c0";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 70; i++) {
        const x = rnd() * 512;
        const y = rnd() * 512;
        const w = 46 + rnd() * 90;
        const h = 36 + rnd() * 70;
        const shade = 168 + Math.floor(rnd() * 70);
        ctx.fillStyle = `rgb(${shade},${shade - 8},${shade - 18})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y + rnd() * 10);
        ctx.lineTo(x + w - rnd() * 12, y + h);
        ctx.lineTo(x + rnd() * 8, y + h - rnd() * 8);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(70,62,52,0.55)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 28; i++) {
        ctx.beginPath();
        ctx.moveTo(rnd() * 512, rnd() * 512);
        ctx.lineTo(rnd() * 512, rnd() * 512);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(78,120,64,0.45)";
      for (let i = 0; i < 24; i++) {
        ctx.beginPath();
        ctx.ellipse(rnd() * 512, rnd() * 512, 8 + rnd() * 18, 4 + rnd() * 8, rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 11),
    grass: makeCanvas(512, (ctx, rnd) => {
      ctx.fillStyle = "#e7f2d8";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) {
        const g = 150 + Math.floor(rnd() * 90);
        ctx.fillStyle = `rgb(${g - 40},${g},${g - 70})`;
        ctx.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 5, 6 + rnd() * 14);
      }
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(${90 + rnd() * 40},${140 + rnd() * 50},${60},0.35)`;
        ctx.beginPath();
        ctx.ellipse(rnd() * 512, rnd() * 512, 20 + rnd() * 40, 12 + rnd() * 20, rnd(), 0, Math.PI * 2);
        ctx.fill();
      }
    }, 23),
    wood: makeCanvas(256, (ctx, rnd) => {
      ctx.fillStyle = "#e6d2b4";
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        const shade = 150 + Math.floor(rnd() * 60);
        ctx.fillStyle = `rgb(${shade + 30},${shade - 4},${shade - 40})`;
        ctx.fillRect(0, y, 256, 30);
        ctx.fillStyle = "rgba(90,58,32,0.35)";
        ctx.fillRect(0, y + 29, 256, 3);
        for (let i = 0; i < 8; i++) {
          ctx.strokeStyle = `rgba(90,60,30,${0.15 + rnd() * 0.35})`;
          ctx.beginPath();
          ctx.moveTo(0, y + 4 + i * 3);
          ctx.bezierCurveTo(80, y + rnd() * 10, 160, y + rnd() * 12, 256, y + 6 + i * 3);
          ctx.stroke();
        }
        if (rnd() > 0.45) {
          ctx.fillStyle = "rgba(110,72,40,0.45)";
          ctx.beginPath();
          ctx.ellipse(rnd() * 256, y + 14, 5 + rnd() * 6, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }, 31),
    bark: makeCanvas(256, (ctx, rnd) => {
      ctx.fillStyle = "#c8b09a";
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 7) {
        ctx.fillStyle = `rgba(50,32,22,${0.25 + rnd() * 0.45})`;
        ctx.fillRect(x, 0, 2 + rnd() * 2, 256);
      }
      for (let i = 0; i < 18; i++) {
        ctx.strokeStyle = "rgba(40,24,16,0.55)";
        ctx.lineWidth = 1 + rnd();
        ctx.beginPath();
        const x = rnd() * 256;
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + rnd() * 10, 80, x - rnd() * 10, 160, x + rnd() * 6, 256);
        ctx.stroke();
      }
    }, 41),
    rock: makeCanvas(256, (ctx, rnd) => {
      ctx.fillStyle = "#d5d0c8";
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 40; i++) {
        const shade = 110 + Math.floor(rnd() * 100);
        ctx.fillStyle = `rgb(${shade},${shade},${shade + 6})`;
        ctx.beginPath();
        ctx.ellipse(rnd() * 256, rnd() * 256, 10 + rnd() * 28, 8 + rnd() * 16, rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(40,40,48,0.45)";
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.moveTo(rnd() * 256, rnd() * 256);
        ctx.lineTo(rnd() * 256, rnd() * 256);
        ctx.stroke();
      }
    }, 53),
  };
  return maps;
}

export function textured(which: keyof ReturnType<typeof terrainMaps>, color: string, repeat: number, rough = 0.9) {
  const pack = terrainMaps()[which];
  const map = pack.map.clone();
  const bump = pack.bump.clone();
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  bump.repeat.set(repeat, repeat);
  map.colorSpace = THREE.SRGBColorSpace;
  bump.colorSpace = THREE.NoColorSpace;
  map.needsUpdate = true;
  bump.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    map,
    bumpMap: bump,
    bumpScale: which === "bark" ? 0.18 : 0.12,
    color,
    roughness: rough,
    metalness: 0.02,
  });
}
