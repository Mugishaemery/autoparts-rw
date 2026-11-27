// Shrinks a phone photo before upload (NFR5: works on slow 3G). A 4 MB photo becomes about 100 KB.
// If anything fails we simply send the original file.
export async function shrinkImage(file, maxSide = 800, quality = 0.85) {
  try {
    const bitmap = await createImageBitmap(file); // also fixes phone rotation
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    return blob || file;
  } catch {
    return file;
  }
}

export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_BYTES = 5 * 1024 * 1024;
