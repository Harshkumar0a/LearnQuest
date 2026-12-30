import {
  AlertTriangle,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { PrivateDriveImage } from '@/components/common/PrivateDriveImage';
import { Badge, Button, Card, Dialog, EmptyState } from '@/components/ui';
import { useGoogleDrive } from '@/context/GoogleDriveContext';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatBytes } from '@/lib/imageCompression';
import type { MediaFileRecord } from '@/services/mediaService';

export function StorageManagementPage() {
  useDocumentTitle('Storage Management');
  const drive = useGoogleDrive();
  const { state } = useLearnQuestStore();
  const [filterSubjectId, setFilterSubjectId] = useState<string>('all');
  const [deleteTarget, setDeleteTarget] = useState<MediaFileRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredRecords =
    filterSubjectId === 'all'
      ? drive.mediaRecords
      : drive.mediaRecords.filter((rec) => rec.subjectId === filterSubjectId);

  const totalOriginalBytes = drive.mediaRecords.reduce((sum, r) => sum + r.originalSize, 0);
  const totalCompressedBytes = drive.mediaRecords.reduce((sum, r) => sum + r.compressedSize, 0);
  const savingsPercent =
    totalOriginalBytes > 0
      ? Math.max(0, Math.round(((totalOriginalBytes - totalCompressedBytes) / totalOriginalBytes) * 100))
      : 0;

  const isDisconnected = drive.status !== 'connected';

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await drive.deleteMedia(deleteTarget);
    } finally {
      setBusyId(null);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-gutter-lg max-w-6xl">
      {/* Header & Connection Status */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-headline-md text-on-surface">
            Storage Management (Private Google Drive)
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Every LearnQuest user stores Notes Images and Practice Images privately in their own
            Google Drive under <code className="font-mono text-primary">LearnQuest / Subject / Module / Topic</code>.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {drive.status === 'connected' ? (
            <Button variant="secondary" onClick={() => void drive.disconnect()}>
              Disconnect Google Drive
            </Button>
          ) : (
            <Button
              onClick={() => void drive.connect()}
              disabled={!drive.configured || drive.status === 'connecting'}
            >
              {drive.status === 'connecting'
                ? 'Connecting...'
                : drive.status === 'expired'
                  ? 'Reconnect Google Drive'
                  : 'Connect Google Drive'}
            </Button>
          )}
        </div>
      </div>

      {/* Disconnected / Expired Upload Block Notice */}
      {isDisconnected ? (
        <Card variant="tonal" className="flex flex-wrap items-start justify-between gap-4 border-warning/40">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-label text-label-lg text-on-surface">
                {drive.status === 'expired'
                  ? 'Google Drive session expired — reconnect to view or upload images'
                  : 'Google Drive is disconnected — new uploads are blocked'}
              </p>
              <p className="font-body text-label-md text-on-surface-variant">
                Access tokens are kept strictly in memory (never in localStorage or the database).
                {drive.error ? ` (${drive.error})` : ''}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => void drive.connect()}
            disabled={!drive.configured || drive.status === 'connecting'}
          >
            {drive.status === 'expired' ? 'Reconnect now' : 'Connect now'}
          </Button>
        </Card>
      ) : null}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="sm" className="space-y-1">
          <p className="font-label text-label-md text-on-surface-variant">Drive Status</p>
          <div className="flex items-center gap-2 pt-0.5">
            <Badge
              variant={
                drive.status === 'connected'
                  ? 'success'
                  : drive.status === 'expired' || drive.status === 'error'
                    ? 'error'
                    : 'neutral'
              }
            >
              {drive.status === 'connected'
                ? 'Connected'
                : drive.status === 'expired'
                  ? 'Reconnect required'
                  : drive.status === 'connecting'
                    ? 'Connecting...'
                    : drive.status === 'error'
                      ? 'Error'
                      : 'Disconnected'}
            </Badge>
          </div>
          {drive.accountLabel ? (
            <p className="font-body text-[12px] text-on-surface-variant truncate pt-1">
              {drive.accountLabel}
            </p>
          ) : null}
        </Card>

        <Card padding="sm" className="space-y-1">
          <p className="font-label text-label-md text-on-surface-variant">Tracked Images</p>
          <p className="font-mono text-headline-md text-on-surface">{drive.mediaRecords.length}</p>
          <p className="font-body text-[12px] text-on-surface-variant">Metadata stored in Supabase</p>
        </Card>

        <Card padding="sm" className="space-y-1">
          <p className="font-label text-label-md text-on-surface-variant">
            Total Uploaded (Compressed)
          </p>
          <p className="font-mono text-headline-md text-primary">
            {formatBytes(totalCompressedBytes)}
          </p>
          <p className="font-body text-[12px] text-on-surface-variant">
            Original: {formatBytes(totalOriginalBytes)}
          </p>
        </Card>

        <Card padding="sm" className="space-y-1">
          <p className="font-label text-label-md text-on-surface-variant">Compression Savings</p>
          <p className="font-mono text-headline-md text-success">{savingsPercent}%</p>
          <p className="font-body text-[12px] text-on-surface-variant">
            Tracked by LearnQuest only
          </p>
        </Card>
      </div>

      {/* Privacy & Quota Transparency Note */}
      <Card variant="tonal" className="flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <p className="font-body text-label-md text-on-surface-variant">
          All files are uploaded privately with the narrow <code className="font-mono">drive.file</code>{' '}
          scope and are never shared publicly. LearnQuest tracks only the total size of images it
          uploads — it does not estimate or claim your exact remaining Google Drive account quota.
        </p>
      </Card>

      {/* Failed Uploads & Retry */}
      {drive.failedUploads.length > 0 ? (
        <Card className="space-y-3 border-error/40">
          <h3 className="font-display text-title-lg text-on-surface">
            Failed Uploads ({drive.failedUploads.length})
          </h3>
          <div className="divide-y divide-outline-variant/70">
            {drive.failedUploads.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-label text-label-lg text-on-surface truncate">
                    {item.file.name}
                  </p>
                  <p className="font-body text-label-md text-error">{item.error}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={isDisconnected}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => void drive.retryFailedUpload(item.id)}
                  >
                    Retry
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => drive.dismissFailedUpload(item.id)}
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* Filter & Uploaded Files List */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-title-lg text-on-surface">
            Uploaded Images by Subject &amp; Topic
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={filterSubjectId}
              onChange={(e) => setFilterSubjectId(e.target.value)}
              className="h-9 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-label-md text-on-surface"
            >
              <option value="all">All subjects</option>
              {state.subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.title}
                </option>
              ))}
            </select>
            <Button
              size="icon"
              variant="secondary"
              onClick={() => void drive.refreshMedia()}
              title="Refresh metadata"
            >
              <RefreshCw className={`h-4 w-4 ${drive.mediaLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <EmptyState
            icon={<HardDrive className="h-6 w-6" />}
            title="No private Drive images tracked yet"
            description="Connect Google Drive and upload Notes Images or Practice Images inside Content Management to see them organized here."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRecords.map((rec) => {
              const subject = state.subjects.find((s) => s.id === rec.subjectId);
              const topic = state.topics.find((t) => t.id === rec.topicId);
              return (
                <div
                  key={rec.id}
                  className="rounded-md border border-outline-variant bg-surface-container-low overflow-hidden flex flex-col"
                >
                  <PrivateDriveImage
                    driveFileId={rec.driveFileId}
                    alt={rec.originalFilename}
                    className="h-40 w-full object-cover"
                  />
                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <p className="font-label text-label-lg text-on-surface truncate">
                        {rec.originalFilename}
                      </p>
                      <p className="font-body text-[12px] text-on-surface-variant truncate">
                        {subject?.title ?? 'Unassigned'} · {topic?.title ?? 'General'}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <Badge variant="neutral">{rec.category.replace('_', ' ')}</Badge>
                        {rec.width && rec.height ? (
                          <Badge variant="neutral">
                            {rec.width}×{rec.height}
                          </Badge>
                        ) : null}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-outline-variant/60 flex items-center justify-between gap-2 text-[12px] font-mono text-on-surface-variant">
                      <span>
                        {formatBytes(rec.originalSize)} →{' '}
                        <strong className="text-primary">{formatBytes(rec.compressedSize)}</strong>
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={busyId === rec.id}
                        onClick={() => setDeleteTarget(rec)}
                        title="Delete image"
                      >
                        <Trash2 className="h-4 w-4 text-error" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete private image?"
        description={
          deleteTarget
            ? `Removes "${deleteTarget.originalFilename}" from LearnQuest metadata${
                drive.status === 'connected' ? ' and deletes it from your connected Google Drive.' : '. Reconnect Google Drive if you also want it removed from Drive.'
              }`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleDeleteConfirm()}>
              Delete image
            </Button>
          </>
        }
      >
        <p className="font-body text-body-md text-on-surface-variant">
          No public links were created for this file. Deleting removes your metadata record in
          Supabase.
        </p>
      </Dialog>
    </div>
  );
}
