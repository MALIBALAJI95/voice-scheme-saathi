/**
 * Browser camera/file adapter kept isolated so Capacitor Camera plugin can replace
 * captureFromStream / readImageFile later without touching OCR or UI logic.
 */

export function hasCameraStreamSupport(): boolean {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
}

export async function openRearCameraStream(): Promise<MediaStream> {
  if (!hasCameraStreamSupport()) {
    throw new Error('Camera preview is unavailable on this browser.');
  }
  return navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
    audio: false
  });
}

export function captureVideoFrameAsDataUrl(video: HTMLVideoElement): string {
  const width = video.videoWidth || 1024;
  const height = video.videoHeight || 768;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(video, 0, 0, width, height);
  return canvas.toDataURL('image/png');
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read selected image.'));
    reader.readAsDataURL(file);
  });
}
