import imageCompression from 'browser-image-compression';

export interface CompressedImageResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
  mimeType: string;
  previewUrl: string;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function shouldPreservePng(file: File, forcePreservePng: boolean): boolean {
  if (forcePreservePng && file.type === 'image/png') return true;
  const lower = file.name.toLowerCase();
  return (
    file.type === 'image/png' &&
    /(diagram|chart|graph|screenshot|screen|formula|equation|note|text|sheet)/.test(lower)
  );
}

function readImageDimensions(file: Blob): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth || 1, height: img.naturalHeight || 1 };
      URL.revokeObjectURL(url);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: 0, height: 0 });
    };
    img.src = url;
  });
}

function replaceExtension(filename: string, ext: string): string {
  const idx = filename.lastIndexOf('.');
  const base = idx > 0 ? filename.slice(0, idx) : filename;
  return `${base}.${ext}`;
}

/**
 * Compresses an image in the browser before uploading to Google Drive.
 * - Prefers WebP for photos/general scans.
 * - Preserves PNG for diagrams, screenshots, and text-heavy images when requested/detected.
 * - maxWidthOrHeight: 2400, initialQuality: 0.88, target ~1 MB without destroying legibility.
 */
export async function compressImageForDrive(
  inputFile: File,
  options: { preservePng?: boolean } = {},
): Promise<CompressedImageResult> {
  if (!inputFile.type.startsWith('image/')) {
    throw new Error(`"${inputFile.name}" is not a supported image file.`);
  }

  const preservePng = shouldPreservePng(inputFile, Boolean(options.preservePng));
  const targetMime = preservePng ? 'image/png' : 'image/webp';

  const compressedBlob = await imageCompression(inputFile, {
    maxSizeMB: 1,
    maxWidthOrHeight: 2400,
    initialQuality: 0.88,
    useWebWorker: true,
    fileType: targetMime,
    alwaysKeepResolution: false,
  });

  // Never upload a larger compressed file if original was already smaller and matching type.
  const useOriginal =
    compressedBlob.size >= inputFile.size &&
    (inputFile.type === 'image/png' || inputFile.type === 'image/webp');

  const finalBlob = useOriginal ? inputFile : compressedBlob;
  const finalMime = useOriginal ? inputFile.type : targetMime;
  const finalName = useOriginal
    ? inputFile.name
    : replaceExtension(inputFile.name, targetMime === 'image/png' ? 'png' : 'webp');

  const finalFile = new File([finalBlob], finalName, {
    type: finalMime,
    lastModified: Date.now(),
  });

  const dims = await readImageDimensions(finalFile);
  const previewUrl = URL.createObjectURL(finalFile);

  return {
    file: finalFile,
    originalSize: inputFile.size,
    compressedSize: finalFile.size,
    width: dims.width,
    height: dims.height,
    mimeType: finalMime,
    previewUrl,
  };
}
