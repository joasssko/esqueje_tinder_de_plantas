// Prepara una foto antes de subirla:
// - corrige la orientación, la achica a 1600 px en el lado mayor y la re-codifica en WebP (o JPEG si el navegador no sabe WebP).
// - al re-dibujarla en un canvas se descartan TODOS los metadatos EXIF, incluidas las coordenadas GPS.
const MAX_SIDE = 1600;
const QUALITY = 0.82;

export async function prepareImage(file, maxSide = MAX_SIDE, forceJpeg = false) {
  if (!file || !file.type?.startsWith('image/')) throw new Error('Elige una foto (JPG, PNG, WebP o HEIC).');
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    bitmap = await loadViaImg(file);
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();

  let blob = forceJpeg ? null : await toBlob(canvas, 'image/webp', QUALITY);
  let ext = 'webp';
  if (!blob || blob.type !== 'image/webp') {
    blob = await toBlob(canvas, 'image/jpeg', 0.85);
    ext = 'jpg';
  }
  return new File([blob], `planta.${ext}`, { type: blob.type });
}

function toBlob(canvas, type, q) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, q));
}

function loadViaImg(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No pudimos leer esa foto. Prueba con otra.')); };
    img.src = url;
  });
}

// Pl@ntNet solo acepta JPEG o PNG: para identificar mandamos una copia JPEG más liviana.
export function jpegForIdentify(file) {
  return prepareImage(file, 1280, true);
}

export function prettySize(bytes) {
  return bytes > 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1) + ' MB' : Math.round(bytes / 1024) + ' KB';
}
