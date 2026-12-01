import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createThaiFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 342;
  const ctx = canvas.getContext('2d')!;

  const h = canvas.height;
  const unit = h / 6;
  // Red (1), White (1), Navy Blue (2), White (1), Red (1)
  ctx.fillStyle = '#d91b24';
  ctx.fillRect(0, 0, canvas.width, unit);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, unit, canvas.width, unit);
  ctx.fillStyle = '#1e2b6b';
  ctx.fillRect(0, unit * 2, canvas.width, unit * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, unit * 4, canvas.width, unit);
  ctx.fillStyle = '#d91b24';
  ctx.fillRect(0, unit * 5, canvas.width, unit);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createFootballFieldTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Mowed grass stripes
  const stripeCount = 14;
  const stripeW = canvas.width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#65be43' : '#58af38';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
  }

  // Subtle low-poly grass noise specks
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(20,83,45,0.05)';
    const x = ((i * 197) % 1019);
    const y = ((i * 313) % 509);
    ctx.fillRect(x, y, 6, 4);
  }

  // White pitch markings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 6;
  const pad = 34;
  const pw = canvas.width - pad * 2;
  const ph = canvas.height - pad * 2;

  // Outer boundary
  ctx.strokeRect(pad, pad, pw, ph);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, pad);
  ctx.lineTo(canvas.width / 2, canvas.height - pad);
  ctx.stroke();

  // Center circle & dot
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 7, 0, Math.PI * 2);
  ctx.fill();

  // Left penalty box & 6-yard box
  ctx.strokeRect(pad, canvas.height / 2 - 110, 125, 220);
  ctx.strokeRect(pad, canvas.height / 2 - 55, 50, 110);

  // Right penalty box & 6-yard box
  ctx.strokeRect(canvas.width - pad - 125, canvas.height / 2 - 110, 125, 220);
  ctx.strokeRect(canvas.width - pad - 50, canvas.height / 2 - 55, 50, 110);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createSchoolSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  const drawSign = () => {
    // Rich royal blue sign background
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#1e3a8a');
    grad.addColorStop(1, '#172554');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Gold decorative border
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 16;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.5)';
    ctx.lineWidth = 4;
    ctx.strokeRect(38, 38, canvas.width - 76, canvas.height - 76);

    // Main Thai school name — auto-fit comfortably inside inner border
    const mainTitle = 'โรงเรียนบ้านเกาะค่าง';
    const maxTextWidth = canvas.width - 220;
    let titleSize = 104;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    while (titleSize > 44) {
      ctx.font = `700 ${titleSize}px "Kanit", "Noto Sans Thai", sans-serif`;
      if (ctx.measureText(mainTitle).width <= maxTextWidth) break;
      titleSize -= 2;
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillText(mainTitle, canvas.width / 2, 148, maxTextWidth);

    // Subtitle — auto-fit comfortably
    const subTitle = 'สพป.สงขลา เขต 3';
    let subSize = 52;
    while (subSize > 26) {
      ctx.font = `600 ${subSize}px "Noto Sans Thai", "Kanit", sans-serif`;
      if (ctx.measureText(subTitle).width <= maxTextWidth) break;
      subSize -= 2;
    }
    ctx.fillStyle = '#fde047';
    ctx.fillText(subTitle, canvas.width / 2, 262, maxTextWidth);
  };

  drawSign();
  const tex = finalizeColorTexture(canvas, maxAnisotropy);

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      drawSign();
      tex.needsUpdate = true;
    });
  }

  return tex;
}

export function createRoadTexture(
  maxAnisotropy: number,
  repeatX = 12,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Smooth cartoon asphalt
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 256, 256);

  // Shoulder lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(0, 12, 256, 6);
  ctx.fillRect(0, 238, 256, 6);

  // Dashed center line (yellow)
  ctx.fillStyle = '#facc15';
  ctx.fillRect(20, 124, 96, 8);
  ctx.fillRect(148, 124, 96, 8);

  return finalizeColorTexture(canvas, maxAnisotropy, repeatX, 1);
}

export function createCementRoadTexture(
  maxAnisotropy: number,
  repeatX = 4,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Clean light concrete/cement base
  ctx.fillStyle = '#d5dde5';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle concrete speckle
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(100,116,139,0.1)';
    ctx.fillRect((i * 73) % 252, (i * 139) % 252, 4, 4);
  }

  // Edge curb strips
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 256, 12);
  ctx.fillRect(0, 244, 256, 12);

  // Concrete slab expansion joints
  ctx.fillStyle = 'rgba(100, 116, 139, 0.28)';
  ctx.fillRect(0, 12, 3, 232);
  ctx.fillRect(128, 12, 3, 232);

  return finalizeColorTexture(canvas, maxAnisotropy, repeatX, repeatY);
}

export function createGlowPoolTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
  grad.addColorStop(0, 'rgba(255, 214, 102, 0.95)');
  grad.addColorStop(0.35, 'rgba(253, 186, 116, 0.45)');
  grad.addColorStop(0.75, 'rgba(251, 146, 60, 0.12)');
  grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createContactShadowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.14)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  return finalizeColorTexture(canvas, maxAnisotropy);
}
