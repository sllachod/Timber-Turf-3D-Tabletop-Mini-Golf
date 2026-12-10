import * as THREE from 'three';

export interface TextureBundle {
  turfMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  boostMap: THREE.CanvasTexture;
  tableWoodMap: THREE.CanvasTexture;
  ballBumpMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  waterNormalMap: THREE.CanvasTexture;
  dispose: () => void;
}

function configureColorTexture(tex: THREE.CanvasTexture, maxAniso: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): TextureBundle {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // 1. Mowed miniature golf turf with subtle felt fiber grain & alternating stripe bands
  const turfCanvas = document.createElement('canvas');
  turfCanvas.width = 512;
  turfCanvas.height = 512;
  const tctx = turfCanvas.getContext('2d')!;
  const stripeCount = 8;
  const stripeH = turfCanvas.height / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    tctx.fillStyle = i % 2 === 0 ? '#2f824e' : '#379058';
    tctx.fillRect(0, i * stripeH, 512, stripeH);
  }
  // Fine felt nap speckles
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    tctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(12,40,22,0.06)';
    tctx.fillRect(x, y, 2, 2);
  }
  const turfMap = configureColorTexture(new THREE.CanvasTexture(turfCanvas), maxAniso, 2, 2);

  // 2. Oiled Walnut / Oak wood grain
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 512;
  woodCanvas.height = 512;
  const wctx = woodCanvas.getContext('2d')!;
  wctx.fillStyle = '#7c4d2b';
  wctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.045) * 14 + Math.cos(y * 0.13) * 5;
    wctx.strokeStyle = y % 6 === 0 ? 'rgba(42, 22, 10, 0.22)' : 'rgba(168, 114, 70, 0.14)';
    wctx.lineWidth = 1.6;
    wctx.beginPath();
    wctx.moveTo(0, y);
    wctx.bezierCurveTo(170, y + wave, 340, y - wave, 512, y);
    wctx.stroke();
  }
  const woodMap = configureColorTexture(new THREE.CanvasTexture(woodCanvas), maxAniso, 1, 1);

  // 3. Hand-dressed limestone / slate tile
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const sctx = stoneCanvas.getContext('2d')!;
  sctx.fillStyle = '#b4b1a6';
  sctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    sctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(40,42,46,0.08)';
    sctx.fillRect(x, y, 3, 3);
  }
  sctx.strokeStyle = 'rgba(60,58,52,0.22)';
  sctx.lineWidth = 3;
  for (let g = 0; g < 512; g += 128) {
    sctx.beginPath();
    sctx.moveTo(0, g);
    sctx.lineTo(512, g);
    sctx.moveTo(g, 0);
    sctx.lineTo(g, 512);
    sctx.stroke();
  }
  const stoneMap = configureColorTexture(new THREE.CanvasTexture(stoneCanvas), maxAniso, 2, 2);

  // 4. Speed Boost Chevron Track
  const boostCanvas = document.createElement('canvas');
  boostCanvas.width = 256;
  boostCanvas.height = 256;
  const bctx = boostCanvas.getContext('2d')!;
  bctx.fillStyle = '#1f5440';
  bctx.fillRect(0, 0, 256, 256);
  bctx.strokeStyle = '#f5b841';
  bctx.lineWidth = 22;
  bctx.lineCap = 'round';
  bctx.lineJoin = 'round';
  for (const cy of [72, 160, 248]) {
    bctx.beginPath();
    bctx.moveTo(44, cy + 44);
    bctx.lineTo(128, cy - 22);
    bctx.lineTo(212, cy + 44);
    bctx.stroke();
  }
  const boostMap = configureColorTexture(new THREE.CanvasTexture(boostCanvas), maxAniso, 1, 2);

  // 5. Studio / Workshop Tabletop surface
  const tableCanvas = document.createElement('canvas');
  tableCanvas.width = 512;
  tableCanvas.height = 512;
  const tbctx = tableCanvas.getContext('2d')!;
  tbctx.fillStyle = '#2d241c';
  tbctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    tbctx.strokeStyle = y % 9 === 0 ? 'rgba(15,10,6,0.34)' : 'rgba(92,70,48,0.12)';
    tbctx.lineWidth = 2;
    tbctx.beginPath();
    tbctx.moveTo(0, y);
    tbctx.lineTo(512, y + Math.sin(y * 0.03) * 6);
    tbctx.stroke();
  }
  const tableWoodMap = configureColorTexture(new THREE.CanvasTexture(tableCanvas), maxAniso, 6, 6);

  // 6. Golf ball dimple bump map (linear data texture)
  const dimpleCanvas = document.createElement('canvas');
  dimpleCanvas.width = 256;
  dimpleCanvas.height = 128;
  const dctx = dimpleCanvas.getContext('2d')!;
  dctx.fillStyle = '#ffffff';
  dctx.fillRect(0, 0, 256, 128);
  const cols = 18;
  const rows = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const offset = (r % 2) * (256 / cols / 2);
      const cx = (c * (256 / cols) + offset) % 256;
      const cy = (r + 0.5) * (128 / rows);
      const grad = dctx.createRadialGradient(cx, cy, 0.5, cx, cy, 5.5);
      grad.addColorStop(0, '#444444');
      grad.addColorStop(0.75, '#c8c8c8');
      grad.addColorStop(1, '#ffffff');
      dctx.fillStyle = grad;
      dctx.beginPath();
      dctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      dctx.fill();
    }
  }
  const ballBumpMap = new THREE.CanvasTexture(dimpleCanvas);
  ballBumpMap.wrapS = THREE.RepeatWrapping;
  ballBumpMap.wrapT = THREE.RepeatWrapping;
  ballBumpMap.anisotropy = maxAniso;
  ballBumpMap.needsUpdate = true;

  // 7. Radial soft contact shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shctx = shadowCanvas.getContext('2d')!;
  const shGrad = shctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  shGrad.addColorStop(0, 'rgba(10, 12, 10, 0.55)');
  shGrad.addColorStop(0.55, 'rgba(10, 12, 10, 0.22)');
  shGrad.addColorStop(1, 'rgba(10, 12, 10, 0.0)');
  shctx.fillStyle = shGrad;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;
  contactShadowMap.needsUpdate = true;

  // 8. Water ripple texture (linear data map for normal/bump shimmer)
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = 256;
  waterCanvas.height = 256;
  const wtctx = waterCanvas.getContext('2d')!;
  wtctx.fillStyle = '#8080ff';
  wtctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 65; i++) {
    const cx = Math.random() * 256;
    const cy = Math.random() * 256;
    const rad = 14 + Math.random() * 24;
    const g = wtctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    g.addColorStop(0, 'rgba(160, 160, 255, 0.35)');
    g.addColorStop(0.5, 'rgba(100, 120, 255, 0.25)');
    g.addColorStop(1, 'rgba(128, 128, 255, 0)');
    wtctx.fillStyle = g;
    wtctx.beginPath();
    wtctx.arc(cx, cy, rad, 0, Math.PI * 2);
    wtctx.fill();
  }
  const waterNormalMap = new THREE.CanvasTexture(waterCanvas);
  waterNormalMap.wrapS = THREE.RepeatWrapping;
  waterNormalMap.wrapT = THREE.RepeatWrapping;
  waterNormalMap.repeat.set(3, 3);
  waterNormalMap.needsUpdate = true;

  return {
    turfMap,
    woodMap,
    stoneMap,
    boostMap,
    tableWoodMap,
    ballBumpMap,
    contactShadowMap,
    waterNormalMap,
    dispose: () => {
      turfMap.dispose();
      woodMap.dispose();
      stoneMap.dispose();
      boostMap.dispose();
      tableWoodMap.dispose();
      ballBumpMap.dispose();
      contactShadowMap.dispose();
      waterNormalMap.dispose();
    },
  };
}

export function createFlagPennantTexture(holeNumber: number, accentHex = '#d9534f'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 256, 128);

  // Subtle fabric stripe
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(0, 0, 32, 128);

  // Clean crisp hole numeral
  ctx.fillStyle = '#fff9ee';
  ctx.font = '700 68px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(holeNumber), 108, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
