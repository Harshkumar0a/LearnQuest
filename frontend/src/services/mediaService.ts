import { supabase } from '@/lib/supabase';

export type MediaCategory = 'note_image' | 'practice_image' | 'other';

export interface MediaFileRecord {
  id: string;
  userId: string;
  subjectId: string | null;
  moduleId: string | null;
  topicId: string | null;
  provider: 'google_drive';
  driveFileId: string;
  driveFolderId: string | null;
  originalFilename: string;
  mimeType: string;
  originalSize: number;
  compressedSize: number;
  width: number | null;
  height: number | null;
  category: MediaCategory;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMediaFileInput {
  subjectId?: string | null;
  moduleId?: string | null;
  topicId?: string | null;
  driveFileId: string;
  driveFolderId?: string | null;
  originalFilename: string;
  mimeType: string;
  originalSize: number;
  compressedSize: number;
  width?: number | null;
  height?: number | null;
  category: MediaCategory;
  displayOrder?: number;
}

const LOCAL_STORAGE_KEY = 'learnquest_media_files_meta_v1';

function isValidUuid(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function loadLocalRecords(): MediaFileRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as MediaFileRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalRecords(records: MediaFileRecord[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

function mapRow(row: Record<string, unknown>): MediaFileRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    subjectId: (row.subject_id as string | null) ?? null,
    moduleId: (row.module_id as string | null) ?? null,
    topicId: (row.topic_id as string | null) ?? null,
    provider: 'google_drive',
    driveFileId: String(row.drive_file_id),
    driveFolderId: (row.drive_folder_id as string | null) ?? null,
    originalFilename: String(row.original_filename),
    mimeType: String(row.mime_type),
    originalSize: Number(row.original_size ?? 0),
    compressedSize: Number(row.compressed_size ?? 0),
    width: row.width !== null && row.width !== undefined ? Number(row.width) : null,
    height: row.height !== null && row.height !== undefined ? Number(row.height) : null,
    category: (row.category as MediaCategory) ?? 'note_image',
    displayOrder: Number(row.display_order ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

/**
 * Metadata repository for private Google Drive images.
 * Supabase PostgreSQL is the permanent source of truth when authenticated.
 */
export const mediaService = {
  async listMediaFiles(): Promise<MediaFileRecord[]> {
    if (!supabase) {
      return loadLocalRecords();
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      return [];
    }

    const { data, error } = await supabase
      .from('media_files')
      .select('*')
      .eq('user_id', userData.user.id)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to load media metadata: ${error.message}`);
    }

    return (data ?? []).map((row) => mapRow(row as Record<string, unknown>));
  },

  async createMediaRecord(input: CreateMediaFileInput): Promise<MediaFileRecord> {
    const now = new Date().toISOString();

    if (supabase) {
      const { data: userData, error: authError } = await supabase.auth.getUser();
      if (authError || !userData.user) {
        throw new Error('You must be signed in to save image metadata.');
      }

      if (input.topicId && !isValidUuid(input.topicId)) {
        throw new Error(
          'Selected topic is not synced to Supabase yet. Refresh the page and select the synced topic before uploading.',
        );
      }

      const { data, error } = await supabase
        .from('media_files')
        .upsert(
          {
            user_id: userData.user.id,
            subject_id: isValidUuid(input.subjectId) ? input.subjectId : null,
            module_id: isValidUuid(input.moduleId) ? input.moduleId : null,
            topic_id: isValidUuid(input.topicId) ? input.topicId : null,
            provider: 'google_drive',
            drive_file_id: input.driveFileId,
            drive_folder_id: input.driveFolderId ?? null,
            original_filename: input.originalFilename,
            mime_type: input.mimeType,
            original_size: input.originalSize,
            compressed_size: input.compressedSize,
            width: input.width ?? null,
            height: input.height ?? null,
            category: input.category,
            display_order: input.displayOrder ?? 0,
          },
          { onConflict: 'user_id,drive_file_id' },
        )
        .select('*')
        .single();

      if (error) {
        throw new Error(`Failed to save media metadata in Supabase: ${error.message}`);
      }
      return mapRow(data as Record<string, unknown>);
    }

    const localRecord: MediaFileRecord = {
      id: `media-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      userId: 'local-mock-user',
      subjectId: input.subjectId ?? null,
      moduleId: input.moduleId ?? null,
      topicId: input.topicId ?? null,
      provider: 'google_drive',
      driveFileId: input.driveFileId,
      driveFolderId: input.driveFolderId ?? null,
      originalFilename: input.originalFilename,
      mimeType: input.mimeType,
      originalSize: input.originalSize,
      compressedSize: input.compressedSize,
      width: input.width ?? null,
      height: input.height ?? null,
      category: input.category,
      displayOrder: input.displayOrder ?? 0,
      createdAt: now,
      updatedAt: now,
    };
    saveLocalRecords([localRecord, ...loadLocalRecords()]);
    return localRecord;
  },

  async deleteMediaRecord(id: string): Promise<void> {
    if (supabase) {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        throw new Error('You must be signed in to delete media metadata.');
      }
      if (isValidUuid(id)) {
        const { error } = await supabase
          .from('media_files')
          .delete()
          .eq('id', id)
          .eq('user_id', userData.user.id);
        if (error) throw new Error(`Failed to delete media metadata: ${error.message}`);
        return;
      }
    }

    saveLocalRecords(loadLocalRecords().filter((r) => r.id !== id));
  },
};
