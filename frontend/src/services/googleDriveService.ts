import { env } from '@/lib/env';

/**
 * Private Google Drive Storage Service (Google Identity Services + Drive API v3)
 *
 * Security guarantees:
 * - Least-privilege scope: `https://www.googleapis.com/auth/drive.file`
 * - Zero Client Secret in frontend code.
 * - Short-lived access token kept STRICTLY IN MEMORY (never localStorage/sessionStorage/DB).
 * - Never creates public sharing permissions, never uses `anyone`, never stores public links.
 * - All downloads use authenticated `Authorization: Bearer` fetch returning a temporary Blob.
 * - Uses resumable uploads for larger files (>= 2 MB) with upload progress callbacks.
 */

export const GOOGLE_DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const ROOT_FOLDER_NAME = 'LearnQuest';
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const RESUMABLE_THRESHOLD_BYTES = 2 * 1024 * 1024; // 2 MB

export class DriveAuthError extends Error {
  code: 'missing_token' | 'expired' | 'revoked';
  constructor(message: string, code: 'missing_token' | 'expired' | 'revoked') {
    super(message);
    this.name = 'DriveAuthError';
    this.code = code;
  }
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GisCodeResponse {
  code?: string;
  error?: string;
  error_description?: string;
}

interface GisCodeClient {
  requestCode: () => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GisTokenResponse) => void;
    error_callback?: (error: { type: string; message?: string }) => void;
  }) => GisTokenClient;
  initCodeClient: (config: {
    client_id: string;
    scope: string;
    ux_mode?: 'popup' | 'redirect';
    access_type?: 'offline' | 'online';
    prompt?: string;
    callback: (response: GisCodeResponse) => void;
    error_callback?: (error: { type: string; message?: string }) => void;
  }) => GisCodeClient;
  revoke: (token: string, done?: () => void) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

// In-memory ONLY session state (cleared on page reload, expiry, revoke, or Disconnect)
let inMemoryAccessToken: string | null = null;
let tokenExpiresAt = 0;
const folderIdCache = new Map<string, string>();

function clearSession() {
  inMemoryAccessToken = null;
  tokenExpiresAt = 0;
  folderIdCache.clear();
}

function sanitizeFolderName(name: string): string {
  return name.trim().replace(/['"\\]/g, '').slice(0, 120) || 'Untitled';
}

function escapeDriveQuery(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function getValidAccessToken(): string | null {
  if (!inMemoryAccessToken) return null;
  if (Date.now() >= tokenExpiresAt - 30_000) {
    clearSession();
    return null;
  }
  return inMemoryAccessToken;
}

export function getTokenExpiresInSeconds(): number {
  if (!getValidAccessToken()) return 0;
  return Math.max(0, Math.round((tokenExpiresAt - Date.now()) / 1000));
}

async function waitForGisScript(timeoutMs = 7000): Promise<GoogleAccountsOAuth2> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const oauth2 = window.google?.accounts?.oauth2;
    if (oauth2) return oauth2;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Google Identity Services script failed to load. Check your network or ad blocker.');
}

/**
 * Requests a one-time OAuth 2.0 authorization code via GIS popup (`ux_mode: 'popup'`).
 * Pass this code to the server-side `drive-oauth` Edge Function with `redirect_uri: 'postmessage'`
 * so the refresh token is exchanged and encrypted strictly server-side.
 */
export async function requestGoogleDriveAuthCode(): Promise<string> {
  if (!env.googleClientId) {
    throw new Error('VITE_GOOGLE_CLIENT_ID is not configured in your environment.');
  }

  const oauth2 = await waitForGisScript();

  return new Promise<string>((resolve, reject) => {
    const client = oauth2.initCodeClient({
      client_id: env.googleClientId,
      scope: GOOGLE_DRIVE_SCOPE,
      ux_mode: 'popup',
      access_type: 'offline',
      prompt: 'consent',
      callback: (response) => {
        if (response.error || !response.code) {
          reject(new Error(response.error_description || response.error || 'Authorization was cancelled.'));
          return;
        }
        resolve(response.code);
      },
      error_callback: (err) => {
        reject(new Error(err.message || err.type || 'Google authorization popup failed.'));
      },
    });

    client.requestCode();
  });
}

export async function connectGoogleDrive(): Promise<string> {
  if (!env.googleClientId) {
    throw new Error('VITE_GOOGLE_CLIENT_ID is not configured in your environment.');
  }

  const oauth2 = await waitForGisScript();

  return new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: env.googleClientId,
      scope: GOOGLE_DRIVE_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error_description || response.error || 'Authorization was cancelled.'));
          return;
        }
        inMemoryAccessToken = response.access_token;
        tokenExpiresAt = Date.now() + (response.expires_in ?? 3600) * 1000;
        folderIdCache.clear();
        resolve(response.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err.message || err.type || 'Google authorization popup failed.'));
      },
    });

    client.requestAccessToken({ prompt: 'consent' });
  });
}

export function disconnectGoogleDrive(): Promise<void> {
  const token = inMemoryAccessToken;
  clearSession();

  if (!token || !window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    window.google?.accounts?.oauth2?.revoke(token, () => resolve());
  });
}

export function hasActiveDriveSession(): boolean {
  return Boolean(getValidAccessToken());
}

/**
 * Sets a short-lived access token obtained from the server-side `drive-oauth`
 * Supabase Edge Function (strictly in memory — never localStorage/sessionStorage).
 */
export function setInMemoryDriveToken(accessToken: string, expiresInSeconds = 3600): void {
  inMemoryAccessToken = accessToken;
  tokenExpiresAt = Date.now() + expiresInSeconds * 1000;
}

async function driveFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getValidAccessToken();
  if (!token) {
    throw new DriveAuthError('Google Drive is disconnected or your session expired. Please reconnect.', 'missing_token');
  }

  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
  });

  if (response.status === 401) {
    clearSession();
    throw new DriveAuthError('Google Drive access token expired. Please reconnect your Google account.', 'expired');
  }

  if (response.status === 403) {
    const text = await response.text();
    if (/insufficientPermissions|invalid_grant|revoked/i.test(text)) {
      clearSession();
      throw new DriveAuthError('Google Drive permissions were revoked. Please reconnect.', 'revoked');
    }
    throw new Error(`Google Drive API permission error (403): ${text || response.statusText}`);
  }

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Drive API error (${response.status}): ${errText || response.statusText}`);
  }

  return response;
}

async function findOrCreateFolder(name: string, parentId?: string): Promise<string> {
  const cleanName = sanitizeFolderName(name);
  const cacheKey = `${parentId ?? 'root'}::${cleanName}`;
  const cached = folderIdCache.get(cacheKey);
  if (cached) return cached;

  const queryParts = [
    `name = '${escapeDriveQuery(cleanName)}'`,
    `mimeType = '${FOLDER_MIME}'`,
    'trashed = false',
  ];
  if (parentId) {
    queryParts.push(`'${parentId}' in parents`);
  }

  const searchUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(queryParts.join(' and '))}&fields=files(id,name)&spaces=drive`;
  const searchRes = await driveFetch(searchUrl);
  const searchJson = (await searchRes.json()) as { files?: { id: string; name: string }[] };

  if (searchJson.files && searchJson.files.length > 0) {
    const existingId = searchJson.files[0].id;
    folderIdCache.set(cacheKey, existingId);
    return existingId;
  }

  const createRes = await driveFetch(`${DRIVE_API_BASE}/files?fields=id,name`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: cleanName,
      mimeType: FOLDER_MIME,
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });
  const created = (await createRes.json()) as { id: string };
  folderIdCache.set(cacheKey, created.id);
  return created.id;
}

export interface DriveHierarchyTarget {
  subjectTitle: string;
  moduleTitle: string;
  topicTitle: string;
  kind: 'note_image' | 'practice_image';
}

export interface DriveUploadedFile {
  driveFileId: string;
  driveFolderId: string;
  name: string;
  folderPath: string;
}

/**
 * Ensures `LearnQuest / Subject / Module / Topic / (Notes Images | Practice Images)`
 * exists in the connected user's own private Google Drive.
 */
export async function ensureTopicFolder(target: DriveHierarchyTarget): Promise<{
  folderId: string;
  folderPath: string;
}> {
  const rootId = await findOrCreateFolder(ROOT_FOLDER_NAME);
  const subjectId = await findOrCreateFolder(target.subjectTitle, rootId);
  const moduleId = await findOrCreateFolder(target.moduleTitle, subjectId);
  const topicId = await findOrCreateFolder(target.topicTitle, moduleId);
  const bucketName = target.kind === 'note_image' ? 'Notes Images' : 'Practice Images';
  const bucketId = await findOrCreateFolder(bucketName, topicId);

  return {
    folderId: bucketId,
    folderPath: `${ROOT_FOLDER_NAME} / ${sanitizeFolderName(target.subjectTitle)} / ${sanitizeFolderName(target.moduleTitle)} / ${sanitizeFolderName(target.topicTitle)} / ${bucketName}`,
  };
}

function uploadResumableXhr(
  uploadUrl: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ id: string; name: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as { id: string; name: string };
          onProgress?.(100);
          resolve(data);
        } catch {
          reject(new Error('Invalid response from Google Drive resumable upload.'));
        }
      } else if (xhr.status === 401) {
        clearSession();
        reject(new DriveAuthError('Google Drive token expired during upload.', 'expired'));
      } else {
        reject(new Error(`Resumable upload failed (${xhr.status}): ${xhr.responseText || xhr.statusText}`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during Google Drive upload.'));
    xhr.send(file);
  });
}

export async function uploadImageToGoogleDrive(
  file: File,
  target: DriveHierarchyTarget,
  onProgress?: (percent: number) => void,
): Promise<DriveUploadedFile> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files can be uploaded to Google Drive here.');
  }

  onProgress?.(5);
  const { folderId, folderPath } = await ensureTopicFolder(target);

  const metadata = {
    name: file.name,
    parents: [folderId],
    mimeType: file.type,
  };

  if (file.size >= RESUMABLE_THRESHOLD_BYTES) {
    // Initiate resumable upload session
    const initRes = await driveFetch(
      `${DRIVE_UPLOAD_BASE}/files?uploadType=resumable&fields=id,name`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': file.type,
          'X-Upload-Content-Length': String(file.size),
        },
        body: JSON.stringify(metadata),
      },
    );
    const uploadUrl = initRes.headers.get('Location');
    if (!uploadUrl) {
      throw new Error('Google Drive did not return a resumable upload session URL.');
    }
    const uploaded = await uploadResumableXhr(uploadUrl, file, onProgress);
    return {
      driveFileId: uploaded.id,
      driveFolderId: folderId,
      name: uploaded.name,
      folderPath,
    };
  }

  // Multipart upload for smaller compressed images
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);

  onProgress?.(45);
  const uploadRes = await driveFetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name`,
    {
      method: 'POST',
      body: form,
    },
  );
  const uploaded = (await uploadRes.json()) as { id: string; name: string };
  onProgress?.(100);

  return {
    driveFileId: uploaded.id,
    driveFolderId: folderId,
    name: uploaded.name,
    folderPath,
  };
}

/**
 * Privately downloads an image file from the connected user's Drive as a Blob.
 * Never exposes public links or stores tokens persistently.
 */
export async function fetchDriveFileBlob(driveFileId: string): Promise<Blob> {
  const res = await driveFetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}?alt=media`);
  return res.blob();
}

export async function deleteDriveFile(driveFileId: string): Promise<void> {
  await driveFetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}`, {
    method: 'DELETE',
  });
}

export async function fetchDriveAccountLabel(): Promise<string> {
  const res = await driveFetch(`${DRIVE_API_BASE}/about?fields=user(displayName,emailAddress)`);
  const data = (await res.json()) as { user?: { displayName?: string; emailAddress?: string } };
  return data.user?.emailAddress || data.user?.displayName || 'Connected Google Account';
}
