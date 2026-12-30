import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';
import { isGoogleDriveConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import {
  connectGoogleDrive,
  deleteDriveFile,
  disconnectGoogleDrive,
  DriveAuthError,
  fetchDriveAccountLabel,
  fetchDriveFileBlob,
  hasActiveDriveSession,
  requestGoogleDriveAuthCode,
  setInMemoryDriveToken,
  uploadImageToGoogleDrive,
  type DriveHierarchyTarget,
  type DriveUploadedFile,
} from '@/services/googleDriveService';
import { mediaService, type MediaCategory, type MediaFileRecord } from '@/services/mediaService';

export type GoogleDriveStatus = 'disconnected' | 'connecting' | 'connected' | 'expired' | 'error';

export interface FailedUploadItem {
  id: string;
  file: File;
  target: DriveHierarchyTarget;
  subjectId: string;
  moduleId: string;
  topicId: string;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
  error: string;
  createdAt: string;
}

interface UploadWithMetadataInput {
  file: File;
  target: DriveHierarchyTarget;
  subjectId?: string | null;
  moduleId?: string | null;
  topicId?: string | null;
  originalSize: number;
  compressedSize: number;
  width?: number | null;
  height?: number | null;
  category: MediaCategory;
  onProgress?: (percent: number) => void;
}

interface GoogleDriveContextValue {
  configured: boolean;
  status: GoogleDriveStatus;
  accountLabel: string | null;
  lastVerifiedAt: string | null;
  error: string | null;
  mediaRecords: MediaFileRecord[];
  mediaLoading: boolean;
  failedUploads: FailedUploadItem[];
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  refreshMedia: () => Promise<void>;
  uploadAndSaveMetadata: (input: UploadWithMetadataInput) => Promise<{
    uploaded: DriveUploadedFile;
    record: MediaFileRecord;
  }>;
  fetchPrivateBlob: (driveFileId: string) => Promise<Blob>;
  deleteMedia: (record: MediaFileRecord) => Promise<void>;
  recordFailedUpload: (item: Omit<FailedUploadItem, 'id' | 'createdAt'>) => void;
  retryFailedUpload: (id: string) => Promise<void>;
  dismissFailedUpload: (id: string) => void;
}

const GoogleDriveContext = createContext<GoogleDriveContextValue | undefined>(undefined);

export function GoogleDriveProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [status, setStatus] = useState<GoogleDriveStatus>(() =>
    hasActiveDriveSession() ? 'connected' : 'disconnected',
  );
  const [accountLabel, setAccountLabel] = useState<string | null>(null);
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mediaRecords, setMediaRecords] = useState<MediaFileRecord[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [failedUploads, setFailedUploads] = useState<FailedUploadItem[]>([]);

  const handleAuthError = useCallback((err: unknown) => {
    if (err instanceof DriveAuthError) {
      setStatus('expired');
      setAccountLabel(null);
      setError(err.message);
    }
  }, []);

  const refreshMedia = useCallback(async () => {
    setMediaLoading(true);
    try {
      const records = await mediaService.listMediaFiles();
      setMediaRecords(records);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load media records.');
    } finally {
      setMediaLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userId) {
      setMediaRecords([]);
      setAccountLabel(null);
      setLastVerifiedAt(null);
      setFailedUploads([]);
      setStatus('disconnected');
      setError(null);
      return;
    }
    void refreshMedia();
  }, [refreshMedia, userId]);

  // Attempt silent persistent connection check via server-side `drive-oauth` Edge Function
  useEffect(() => {
    if (!supabase || !userId) return;
    let active = true;

    const trySilentRestore = async () => {
      const { data: sessionData } = await supabase!.auth.getSession();
      if (!sessionData.session) return;

      try {
        const { data, error: fnErr } = await supabase!.functions.invoke<{
          connection_status?: string;
          google_account_email?: string;
          last_verified_at?: string;
          access_token?: string;
          expires_in?: number;
        }>('drive-oauth', { body: { action: 'refresh' } });

        if (!active || fnErr || !data) return;
        if (data.connection_status === 'connected' && data.access_token) {
          setInMemoryDriveToken(data.access_token, data.expires_in ?? 3600);
          setAccountLabel(data.google_account_email ?? 'Connected Google Account');
          setLastVerifiedAt(data.last_verified_at ?? new Date().toISOString());
          setStatus('connected');
        } else if (data.connection_status === 'reconnect_required') {
          setStatus('expired');
          setError('Google Drive authorization was revoked or expired. Please reconnect.');
        }
      } catch {
        // Edge Function unavailable — stay cleanly disconnected without throwing errors
      }
    };

    void trySilentRestore();
    return () => {
      active = false;
    };
  }, [userId]);

  const connect = useCallback(async () => {
    setError(null);
    setStatus('connecting');
    try {
      if (supabase) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) {
          const code = await requestGoogleDriveAuthCode();
          const { data, error: fnErr } = await supabase.functions.invoke<{
            connection_status?: string;
            google_account_email?: string;
            last_verified_at?: string;
            access_token?: string;
            expires_in?: number;
            error?: string;
          }>('drive-oauth', {
            body: {
              action: 'exchange',
              code,
              redirect_uri: 'postmessage',
            },
          });

          if (fnErr || !data?.access_token) {
            throw new Error(data?.error || fnErr?.message || 'Failed to exchange Google authorization code.');
          }

          setInMemoryDriveToken(data.access_token, data.expires_in ?? 3600);
          setAccountLabel(data.google_account_email ?? 'Connected Google Account');
          setLastVerifiedAt(data.last_verified_at ?? new Date().toISOString());
          setStatus('connected');
          return;
        }
      }

      await connectGoogleDrive();
      const label = await fetchDriveAccountLabel().catch(() => 'Connected Google Account');
      setAccountLabel(label);
      setLastVerifiedAt(new Date().toISOString());
      setStatus('connected');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect Google Drive.');
      setStatus('error');
    }
  }, []);

  const disconnect = useCallback(async () => {
    setError(null);
    if (supabase) {
      await supabase.functions.invoke('drive-oauth', { body: { action: 'disconnect' } }).catch(() => {});
    }
    await disconnectGoogleDrive();
    setAccountLabel(null);
    setLastVerifiedAt(null);
    setStatus('disconnected');
  }, []);

  const uploadAndSaveMetadata = useCallback(
    async (input: UploadWithMetadataInput) => {
      let uploaded: DriveUploadedFile | null = null;
      try {
        uploaded = await uploadImageToGoogleDrive(input.file, input.target, input.onProgress);
      } catch (err) {
        handleAuthError(err);
        throw err;
      }

      try {
        const record = await mediaService.createMediaRecord({
          subjectId: input.subjectId ?? null,
          moduleId: input.moduleId ?? null,
          topicId: input.topicId ?? null,
          driveFileId: uploaded.driveFileId,
          driveFolderId: uploaded.driveFolderId,
          originalFilename: input.file.name,
          mimeType: input.file.type,
          originalSize: input.originalSize,
          compressedSize: input.compressedSize,
          width: input.width ?? null,
          height: input.height ?? null,
          category: input.category,
        });
        setMediaRecords((prev) => [record, ...prev.filter((item) => item.id !== record.id)]);
        return { uploaded, record };
      } catch (dbErr) {
        // Case 1 partial failure: Drive upload succeeded but DB insert failed.
        // Attempt safe cleanup of the orphaned Drive file so no unlinked file remains.
        try {
          await deleteDriveFile(uploaded.driveFileId);
        } catch {
          // Cleanup failed silently — surface clear DB error below.
        }
        const message =
          dbErr instanceof Error
            ? dbErr.message
            : 'Database metadata save failed after upload.';
        setError(message);
        throw new Error(`${message} (Attempted cleanup of uploaded Drive file.)`);
      }
    },
    [handleAuthError],
  );

  const fetchPrivateBlob = useCallback(
    async (driveFileId: string) => {
      try {
        return await fetchDriveFileBlob(driveFileId);
      } catch (err) {
        handleAuthError(err);
        throw err;
      }
    },
    [handleAuthError],
  );

  const deleteMedia = useCallback(
    async (record: MediaFileRecord) => {
      try {
        if (hasActiveDriveSession()) {
          await deleteDriveFile(record.driveFileId);
        }
        await mediaService.deleteMediaRecord(record.id);
        setMediaRecords((prev) => prev.filter((item) => item.id !== record.id));
      } catch (err) {
        handleAuthError(err);
        throw err;
      }
    },
    [handleAuthError],
  );

  const recordFailedUpload = useCallback((item: Omit<FailedUploadItem, 'id' | 'createdAt'>) => {
    setFailedUploads((prev) => [
      {
        ...item,
        id: `fail-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  }, []);

  const dismissFailedUpload = useCallback((id: string) => {
    setFailedUploads((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const retryFailedUpload = useCallback(
    async (id: string) => {
      const targetItem = failedUploads.find((item) => item.id === id);
      if (!targetItem) return;
      try {
        await uploadAndSaveMetadata({
          file: targetItem.file,
          target: targetItem.target,
          subjectId: targetItem.subjectId,
          moduleId: targetItem.moduleId,
          topicId: targetItem.topicId,
          originalSize: targetItem.originalSize,
          compressedSize: targetItem.compressedSize,
          width: targetItem.width,
          height: targetItem.height,
          category: targetItem.target.kind,
        });
        dismissFailedUpload(id);
      } catch (err) {
        setFailedUploads((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, error: err instanceof Error ? err.message : 'Retry failed.' }
              : item,
          ),
        );
      }
    },
    [dismissFailedUpload, failedUploads, uploadAndSaveMetadata],
  );

  return (
    <GoogleDriveContext.Provider
      value={{
        configured: isGoogleDriveConfigured,
        status,
        accountLabel,
        lastVerifiedAt,
        error,
        mediaRecords,
        mediaLoading,
        failedUploads,
        connect,
        disconnect,
        refreshMedia,
        uploadAndSaveMetadata,
        fetchPrivateBlob,
        deleteMedia,
        recordFailedUpload,
        retryFailedUpload,
        dismissFailedUpload,
      }}
    >
      {children}
    </GoogleDriveContext.Provider>
  );
}

export function useGoogleDrive() {
  const ctx = useContext(GoogleDriveContext);
  if (!ctx) {
    throw new Error('useGoogleDrive must be used inside GoogleDriveProvider');
  }
  return ctx;
}
