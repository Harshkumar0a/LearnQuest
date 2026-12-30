import { HardDrive, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGoogleDrive } from '@/context/GoogleDriveContext';
import { cn } from '@/lib/cn';

export interface PrivateDriveImageProps {
  driveFileId: string;
  alt: string;
  className?: string;
}

/**
 * Fetches a private Google Drive image via authenticated `fetch`,
 * renders it with a temporary Blob URL, and automatically revokes the URL
 * on unmount or when `driveFileId` changes.
 */
export function PrivateDriveImage({ driveFileId, alt, className }: PrivateDriveImageProps) {
  const { status, fetchPrivateBlob } = useGoogleDrive();
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== 'connected') {
      setBlobUrl(null);
      setError(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    setLoading(true);
    setError(null);

    fetchPrivateBlob(driveFileId)
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to load private image.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [driveFileId, fetchPrivateBlob, status]);

  if (status !== 'connected') {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-1.5 bg-surface-container-low text-on-surface-variant p-4 text-center',
          className,
        )}
      >
        <HardDrive className="h-5 w-5 text-primary" aria-hidden="true" />
        <span className="font-label text-[12px]">Reconnect Drive to view</span>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={cn('flex items-center justify-center bg-surface-container-low', className)}>
        <Loader2 className="h-5 w-5 animate-spin text-primary" aria-label="Loading private image" />
      </div>
    );
  }

  if (error || !blobUrl) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-1 bg-error-container/40 text-on-error-container p-3 text-center',
          className,
        )}
      >
        <span className="font-label text-[12px]">{error || 'Image unavailable'}</span>
      </div>
    );
  }

  return <img src={blobUrl} alt={alt} className={className} />;
}
