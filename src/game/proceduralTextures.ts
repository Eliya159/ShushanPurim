import * as THREE from 'three';

export interface PalaceTextureBundle {
  wallMap: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  floorMap: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  carpetMap: THREE.CanvasTexture;
  ceilingMap: THREE.CanvasTexture;
  gateMap: THREE.CanvasTexture;
  parchmentMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  // Linear space for bump/roughness maps (NoColorSpace)
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates all Shushan Palace procedural textures via HTML5 2D Canvas.
 * Zero external image URLs.
 */
export function createPalaceTextures(maxAnisotropy: number): PalaceTextureBundle {
  const aniso = Math.max(1, Math.min(maxAnisotropy, 8));

  // 1. Jerusalem Stone & Warm Alabaster Palace Wall + Bump Map
  const [wallCanvas, wctx] = createCanvas(512, 512);
  const [wallBumpCanvas, wbctx] = createCanvas(512, 512);

  // Warm sandstone mortar base
  wctx.fillStyle = '#b99b6f';
  wctx.fillRect(0, 0, 512, 512);
  wbctx.fillStyle = '#c8c8c8';
  wbctx.fillRect(0, 0, 512, 512);

  // Ashlar Jerusalem stone courses (richer warm limestone shades)
  const rows = 8;
  const rowH = 512 / rows;
  const stoneShades = ['#e5cfa8', '#dac096', '#ebd7b5', '#cfb386', '#e0c89f'];

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 4;
    const colW = 512 / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const shadeIdx = Math.abs((r * 7 + c * 13) % stoneShades.length);
      wctx.fillStyle = stoneShades[shadeIdx];
      wctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

      // Soft warm inner bevel highlight + lower shadow lip
      wctx.fillStyle = 'rgba(255, 246, 224, 0.35)';
      wctx.fillRect(x + 4, y + 4, colW - 8, 4);
      wctx.fillStyle = 'rgba(110, 78, 42, 0.22)';
      wctx.fillRect(x + 4, y + rowH - 7, colW - 8, 3);

      // Sandstone grain speckles
      for (let s = 0; s < 16; s++) {
        const sx = x + 6 + ((r * 37 + c * 53 + s * 29) % Math.max(1, colW - 12));
        const sy = y + 6 + ((r * 19 + c * 41 + s * 17) % Math.max(1, rowH - 12));
        wctx.fillStyle = s % 2 === 0 ? 'rgba(130, 96, 56, 0.28)' : 'rgba(255, 244, 218, 0.28)';
        wctx.fillRect(sx, sy, 3, 2);
      }

      // Mortar recess in bump map
      wbctx.strokeStyle = '#303030';
      wbctx.lineWidth = 5;
      wbctx.strokeRect(x + 2, y + 2, colW - 4, rowH - 4);
    }
  }

  // Royal golden Persian dado band along upper & lower frieze
  const drawGoldFrieze = (yPos: number) => {
    wctx.fillStyle = '#b58124';
    wctx.fillRect(0, yPos, 512, 20);
    wctx.fillStyle = '#7d1628';
    wctx.fillRect(0, yPos + 4, 512, 12);
    wctx.fillStyle = '#f2c75c';
    for (let i = 0; i < 16; i++) {
      const cx = i * 32 + 16;
      wctx.beginPath();
      wctx.moveTo(cx, yPos + 5);
      wctx.lineTo(cx + 8, yPos + 10);
      wctx.lineTo(cx, yPos + 15);
      wctx.lineTo(cx - 8, yPos + 10);
      wctx.closePath();
      wctx.fill();
    }
    wbctx.fillStyle = '#ffffff';
    wbctx.fillRect(0, yPos, 512, 20);
  };
  drawGoldFrieze(28);
  drawGoldFrieze(418);

  const wallMap = finalizeColorTexture(wallCanvas, aniso, 1, 1);
  const wallBump = finalizeDataTexture(wallBumpCanvas, aniso, 1, 1);

  // 2. Polished Alabaster & Marble Palace Floor + Bump Map
  const [floorCanvas, fctx] = createCanvas(512, 512);
  const [floorBumpCanvas, fbctx] = createCanvas(512, 512);

  fctx.fillStyle = '#b89f78';
  fctx.fillRect(0, 0, 512, 512);
  fbctx.fillStyle = '#dcdcdc';
  fbctx.fillRect(0, 0, 512, 512);

  const tileGrid = 4;
  const tSize = 512 / tileGrid;
  for (let r = 0; r < tileGrid; r++) {
    for (let c = 0; c < tileGrid; c++) {
      const isAlt = (r + c) % 2 === 0;
      fctx.fillStyle = isAlt ? '#e9d8b8' : '#d2ba92';
      fctx.fillRect(c * tSize + 3, r * tSize + 3, tSize - 6, tSize - 6);

      // Subtle marble veining
      fctx.strokeStyle = isAlt ? 'rgba(155, 124, 82, 0.34)' : 'rgba(248, 236, 212, 0.35)';
      fctx.lineWidth = 2.5;
      fctx.beginPath();
      fctx.moveTo(c * tSize + 10, r * tSize + 20);
      fctx.bezierCurveTo(
        c * tSize + tSize * 0.4,
        r * tSize + tSize * 0.3,
        c * tSize + tSize * 0.6,
        r * tSize + tSize * 0.75,
        c * tSize + tSize - 12,
        r * tSize + tSize - 18
      );
      fctx.stroke();

      // Inlaid gold corner diamond
      fctx.fillStyle = '#b8882d';
      fctx.beginPath();
      fctx.moveTo(c * tSize, r * tSize - 7);
      fctx.lineTo(c * tSize + 7, r * tSize);
      fctx.lineTo(c * tSize, r * tSize + 7);
      fctx.lineTo(c * tSize - 7, r * tSize);
      fctx.closePath();
      fctx.fill();

      fbctx.strokeStyle = '#505050';
      fbctx.lineWidth = 4;
      fbctx.strokeRect(c * tSize + 1, r * tSize + 1, tSize - 2, tSize - 2);
    }
  }

  const floorMap = finalizeColorTexture(floorCanvas, aniso, 17, 38);
  const floorBump = finalizeDataTexture(floorBumpCanvas, aniso, 17, 38);

  // 3. Royal Crimson Carpet Texture (rich deep velvet + subtle woven gold damask)
  const [carpetCanvas, cctx] = createCanvas(256, 256);
  cctx.fillStyle = '#7e1224';
  cctx.fillRect(0, 0, 256, 256);

  // Woven velvet ribs
  for (let y = 0; y < 256; y += 4) {
    cctx.fillStyle = y % 8 === 0 ? 'rgba(152, 26, 48, 0.28)' : 'rgba(52, 6, 15, 0.22)';
    cctx.fillRect(0, y, 256, 2);
  }

  // Subtle woven gold edge thread (no harsh white seam when tiled side-by-side)
  cctx.fillStyle = '#c99635';
  cctx.fillRect(0, 0, 8, 256);
  cctx.fillRect(248, 0, 8, 256);
  cctx.fillStyle = '#5a0b19';
  cctx.fillRect(8, 0, 4, 256);
  cctx.fillRect(244, 0, 4, 256);

  // Gold Persian center medallion
  cctx.save();
  cctx.translate(128, 128);
  cctx.strokeStyle = '#dca945';
  cctx.lineWidth = 5;
  cctx.beginPath();
  cctx.moveTo(0, -64);
  cctx.lineTo(54, 0);
  cctx.lineTo(0, 64);
  cctx.lineTo(-54, 0);
  cctx.closePath();
  cctx.stroke();

  cctx.fillStyle = '#9e1c33';
  cctx.fill();

  cctx.fillStyle = '#ecc262';
  cctx.beginPath();
  cctx.moveTo(0, -24);
  cctx.lineTo(20, 0);
  cctx.lineTo(0, 24);
  cctx.lineTo(-20, 0);
  cctx.closePath();
  cctx.fill();
  cctx.restore();

  const carpetMap = finalizeColorTexture(carpetCanvas, aniso, 1, 1);

  // 4. Coffered High Palace Ceiling Texture (bright warm cream + gilded ribs)
  const [ceilCanvas, clctx] = createCanvas(256, 256);
  clctx.fillStyle = '#e5d4b7';
  clctx.fillRect(0, 0, 256, 256);
  clctx.strokeStyle = '#c59944';
  clctx.lineWidth = 14;
  clctx.strokeRect(10, 10, 236, 236);
  clctx.fillStyle = '#f2e6cf';
  clctx.fillRect(24, 24, 208, 208);

  // Central gilded rosette
  clctx.fillStyle = '#d6a947';
  clctx.beginPath();
  clctx.arc(128, 128, 34, 0, Math.PI * 2);
  clctx.fill();
  clctx.fillStyle = '#f7e4a8';
  clctx.beginPath();
  clctx.arc(128, 128, 18, 0, Math.PI * 2);
  clctx.fill();

  const ceilingMap = finalizeColorTexture(ceilCanvas, aniso, 17, 38);

  // 5. Golden Gate Filigree Texture
  const [gateCanvas, gctx] = createCanvas(256, 512);
  gctx.fillStyle = '#d9a432';
  gctx.fillRect(0, 0, 256, 512);

  // Hammered royal panels
  gctx.strokeStyle = '#8b5d12';
  gctx.lineWidth = 10;
  gctx.strokeRect(12, 12, 232, 488);
  gctx.strokeStyle = '#ffdf85';
  gctx.lineWidth = 4;
  gctx.strokeRect(24, 24, 208, 464);

  // Persian arch motifs inside the gate door
  for (let y = 72; y <= 410; y += 110) {
    gctx.fillStyle = '#a57219';
    gctx.fillRect(42, y, 172, 82);
    gctx.strokeStyle = '#ffe599';
    gctx.lineWidth = 4;
    gctx.strokeRect(48, y + 6, 160, 70);
    gctx.fillStyle = '#f4c756';
    gctx.beginPath();
    gctx.arc(128, y + 41, 18, 0, Math.PI * 2);
    gctx.fill();
  }

  const gateMap = finalizeColorTexture(gateCanvas, aniso, 1, 1);

  // 6. Antique Megillah Parchment Scroll Texture
  const [parchCanvas, pctx] = createCanvas(256, 256);
  pctx.fillStyle = '#f6e3b4';
  pctx.fillRect(0, 0, 256, 256);
  pctx.fillStyle = '#e7ca88';
  pctx.fillRect(0, 0, 256, 18);
  pctx.fillRect(0, 238, 256, 18);
  // Decorative calligraphic script lines
  pctx.fillStyle = '#5c3a14';
  for (let y = 36; y <= 216; y += 20) {
    pctx.fillRect(24, y, 208, 4);
    pctx.fillStyle = 'rgba(92, 58, 20, 0.55)';
    pctx.fillRect(42, y + 7, 170, 2);
    pctx.fillStyle = '#5c3a14';
  }
  const parchmentMap = finalizeColorTexture(parchCanvas, aniso, 1, 1);

  // 7. Soft Radial Contact Shadow Map
  const [shadowCanvas, sctx] = createCanvas(128, 128);
  const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(20, 12, 6, 0.55)');
  grad.addColorStop(0.55, 'rgba(20, 12, 6, 0.22)');
  grad.addColorStop(1, 'rgba(20, 12, 6, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.needsUpdate = true;

  return {
    wallMap,
    wallBump,
    floorMap,
    floorBump,
    carpetMap,
    ceilingMap,
    gateMap,
    parchmentMap,
    contactShadowMap,
    dispose: () => {
      wallMap.dispose();
      wallBump.dispose();
      floorMap.dispose();
      floorBump.dispose();
      carpetMap.dispose();
      ceilingMap.dispose();
      gateMap.dispose();
      parchmentMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
