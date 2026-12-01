import * as THREE from 'three';

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createPlazaTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#eef4fb';
  ctx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const step = 512 / tiles;
  const palette = ['#f8fafc', '#e6eff9', '#f1f5f9', '#e0ecfa'];

  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      ctx.fillStyle = palette[(x + y) % palette.length];
      ctx.fillRect(x * step + 4, y * step + 4, step - 8, step - 8);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.strokeRect(x * step + 4, y * step + 4, step - 8, step - 8);

      // Subtle corner star dot
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.arc(x * step + step * 0.5, y * step + step * 0.5, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeColorTexture(canvas, 10, 10, maxAnisotropy);
}

export function createGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle checker patches like stylized PK XD turf
  const step = 64;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#52e589' : '#44d678';
      ctx.fillRect(x * step, y * step, step, step);
    }
  }

  // Playful grass blades & clover specks
  for (let i = 0; i < 420; i++) {
    const gx = (i * 73) % 512;
    const gy = (i * 137) % 512;
    ctx.fillStyle = i % 3 === 0 ? '#86efac' : '#22c55e';
    ctx.fillRect(gx, gy, 3, 7);
  }

  return finalizeColorTexture(canvas, 14, 14, maxAnisotropy);
}

export function createSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const sx = (i * 47) % 256;
    const sy = (i * 89) % 256;
    ctx.fillStyle = i % 2 === 0 ? '#fcd34d' : '#fef3c7';
    ctx.fillRect(sx, sy, 3, 2);
  }

  return finalizeColorTexture(canvas, 8, 8, maxAnisotropy);
}

export function createStripeAwningTexture(
  c1: string,
  c2: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const stripes = 8;
  const w = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(i * w, 0, w, 256);
  }
  return finalizeColorTexture(canvas, 2, 1, maxAnisotropy);
}

export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#d97706';
    ctx.fillRect(0, i * 32, 256, 30);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, i * 32 + 30, 256, 2);
  }

  return finalizeColorTexture(canvas, 2, 2, maxAnisotropy);
}

export function createRadialShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSignLabelTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 76);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 28px Plus Jakarta Sans, sans-serif';
  ctx.fillText(subtitle, 256, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}
