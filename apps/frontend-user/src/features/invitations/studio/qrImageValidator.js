import jsQR from 'jsqr';

/**
 * Validates that an uploaded KHQR / bank gift QR image meets minimum print/scan
 * readability dimensions and can be decoded by a standard QR scanner.
 * Gracefully skips pixel decoding in headless/jsdom environments without 2D canvas.
 */
export async function validateGiftQrFile(file) {
  if (!file || typeof Image === 'undefined' || typeof document === 'undefined') {
    return { skipped: true };
  }
  const objectUrl = typeof URL?.createObjectURL === 'function' ? URL.createObjectURL(file) : '';
  if (!objectUrl) return { skipped: true };

  try {
    const dims = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ img, width: img.naturalWidth || img.width, height: img.naturalHeight || img.height });
      img.onerror = () => reject(new Error('invalid-image'));
      img.src = objectUrl;
    });

    const { img, width, height } = dims;
    const minSide = Math.min(width, height);
    let canvas;
    let ctx = null;
    try {
      canvas = document.createElement('canvas');
      canvas.width = Math.min(width, 900);
      canvas.height = Math.min(height, 900);
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }

    if (!ctx) {
      return { skipped: true, width, height };
    }

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const decoded = jsQR(imageData.data, canvas.width, canvas.height);

    if (!decoded) {
      return {
        ok: false,
        decoded: false,
        width,
        height,
        warningKm: 'មិនអាចអានកូដ QR ចេញពីរូបភាពនេះបានទេ។ សូមពិនិត្យថាជារូបភាព QR ច្បាស់ និងមានគែមពណ៌សជុំវិញ។',
        warningEn: 'Could not detect a readable QR code in this image. Ensure a crisp QR with a clean white border.',
      };
    }

    if (minSide < 220) {
      return {
        ok: false,
        decoded: true,
        width,
        height,
        warningKm: `រូបភាពមានទំហំតូច (${width}×${height}px)។ សូមប្រើរូបភាពយ៉ាងតិច 300×300px ដើម្បីងាយស្រួលស្កេន។`,
        warningEn: `Low QR resolution (${width}×${height}px). Upload at least 300×300px for reliable scanning.`,
      };
    }

    return {
      ok: true,
      decoded: true,
      width,
      height,
      infoKm: `កូដ QR អាចស្កេនបានច្បាស់ល្អ (${width}×${height}px)។`,
      infoEn: `Verified readable QR (${width}×${height}px).`,
    };
  } catch {
    return {
      ok: false,
      decoded: false,
      width: 0,
      height: 0,
      warningKm: 'មិនអាចផ្ទៀងផ្ទាត់រូបភាព QR បានទេ។',
      warningEn: 'Could not validate QR image readability.',
    };
  } finally {
    if (typeof URL?.revokeObjectURL === 'function') {
      URL.revokeObjectURL(objectUrl);
    }
  }
}
