import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  HardDrive,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type DragEvent } from 'react';
import { Link } from 'react-router-dom';
import { PrivateDriveImage } from '@/components/common/PrivateDriveImage';
import { Badge, Button, Card, Input, ProgressBar } from '@/components/ui';
import { useGoogleDrive } from '@/context/GoogleDriveContext';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import {
  compressImageForDrive,
  formatBytes,
  type CompressedImageResult,
} from '@/lib/imageCompression';
import {
  parseFlashcardInput,
  parseMcqInput,
  type ParsedFlashcardDraft,
  type ParsedMcqDraft,
} from '@/lib/parsers';

interface PendingImageUpload extends CompressedImageResult {
  id: string;
  kind: 'note_image' | 'practice_image';
  progress: number;
  status: 'ready' | 'uploading' | 'error';
  error?: string;
}

export function ContentManagementPage() {
  useDocumentTitle('Content Management');
  const {
    state,
    updateTopic,
    addTopicYoutubeUrl,
    removeTopicYoutubeUrl,
    addMcqs,
    addFlashcards,
    playUiSound,
  } = useLearnQuestStore();
  const drive = useGoogleDrive();

  const [selectedTopicId, setSelectedTopicId] = useState(state.topics[0]?.id ?? '');
  const topic = state.topics.find((t) => t.id === selectedTopicId) ?? state.topics[0];

  const [preservePng, setPreservePng] = useState(true);
  const [pendingImages, setPendingImages] = useState<PendingImageUpload[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [driveMessage, setDriveMessage] = useState<string | null>(null);

  const [ytInput, setYtInput] = useState('');
  const [mcqRaw, setMcqRaw] = useState('');
  const [mcqPreview, setMcqPreview] = useState<ParsedMcqDraft[] | null>(null);
  const [mcqStatus, setMcqStatus] = useState<string | null>(null);

  const [fcRaw, setFcRaw] = useState('');
  const [fcPreview, setFcPreview] = useState<ParsedFlashcardDraft[] | null>(null);
  const [fcStatus, setFcStatus] = useState<string | null>(null);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      pendingImages.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDriveConnected = drive.status === 'connected';

  const queueFilesForPreview = async (files: File[], kind: 'note_image' | 'practice_image') => {
    if (!topic || files.length === 0) return;
    setDriveMessage(null);
    setCompressing(true);

    try {
      const results: PendingImageUpload[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const compressed = await compressImageForDrive(file, { preservePng });
        results.push({
          ...compressed,
          id: `pending-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          kind,
          progress: 0,
          status: 'ready',
        });
      }
      setPendingImages((prev) => [...prev, ...results]);
      playUiSound('click');
    } catch (err) {
      setDriveMessage(err instanceof Error ? err.message : 'Image compression failed.');
    } finally {
      setCompressing(false);
    }
  };

  const handleImageSelect = (
    event: ChangeEvent<HTMLInputElement>,
    kind: 'note_image' | 'practice_image',
  ) => {
    const files = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = '';
    void queueFilesForPreview(files, kind);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, kind: 'note_image' | 'practice_image') => {
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files);
    void queueFilesForPreview(files, kind);
  };

  const removePending = (id: string) => {
    setPendingImages((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleUploadAllPending = async () => {
    if (!topic || !isDriveConnected || pendingImages.length === 0) return;
    const subject = state.subjects.find((s) => s.id === topic.subjectId);
    const mod = state.modules.find((m) => m.id === topic.moduleId);

    for (const item of pendingImages) {
      setPendingImages((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, status: 'uploading', progress: 5, error: undefined } : p)),
      );
      try {
        await drive.uploadAndSaveMetadata({
          file: item.file,
          target: {
            subjectTitle: subject?.title ?? 'General',
            moduleTitle: mod?.title ?? 'General Module',
            topicTitle: topic.title,
            kind: item.kind,
          },
          subjectId: topic.subjectId,
          moduleId: topic.moduleId,
          topicId: topic.id,
          originalSize: item.originalSize,
          compressedSize: item.compressedSize,
          width: item.width,
          height: item.height,
          category: item.kind,
          onProgress: (percent) => {
            setPendingImages((prev) =>
              prev.map((p) => (p.id === item.id ? { ...p, progress: percent } : p)),
            );
          },
        });
        removePending(item.id);
        setDriveMessage(`Uploaded "${item.file.name}" privately to your Google Drive.`);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Upload failed.';
        setPendingImages((prev) =>
          prev.map((p) => (p.id === item.id ? { ...p, status: 'error', error: message } : p)),
        );
        drive.recordFailedUpload({
          file: item.file,
          target: {
            subjectTitle: subject?.title ?? 'General',
            moduleTitle: mod?.title ?? 'General Module',
            topicTitle: topic.title,
            kind: item.kind,
          },
          subjectId: topic.subjectId,
          moduleId: topic.moduleId,
          topicId: topic.id,
          originalSize: item.originalSize,
          compressedSize: item.compressedSize,
          width: item.width,
          height: item.height,
          error: message,
        });
      }
    }
    playUiSound('achievement');
  };

  const handleFileTextRead = (event: ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleParseMcqs = () => {
    setMcqStatus(null);
    setMcqPreview(
      parseMcqInput(
        mcqRaw,
        'auto',
        state.mcqs.map((q) => q.question),
      ),
    );
  };

  const handleSaveMcqs = () => {
    if (!topic || !mcqPreview) return;
    const valid = mcqPreview.filter(
      (q) => !q.isDuplicate && q.correctLabel && q.question.trim() && q.optionA && q.optionB && q.optionC && q.optionD,
    );
    if (valid.length === 0) {
      setMcqStatus('No valid, non-duplicate MCQs to save.');
      return;
    }
    const res = addMcqs(
      valid.map((q) => ({
        subjectId: topic.subjectId,
        moduleId: topic.moduleId,
        topicId: topic.id,
        question: q.question,
        options: [
          { label: 'A', text: q.optionA },
          { label: 'B', text: q.optionB },
          { label: 'C', text: q.optionC },
          { label: 'D', text: q.optionD },
        ],
        correctLabel: q.correctLabel as 'A' | 'B' | 'C' | 'D',
        explanation: q.explanation,
        difficulty: q.difficulty,
      })),
    );
    playUiSound('achievement');
    setMcqStatus(`Saved ${res.added} MCQ(s). Skipped ${res.skippedDuplicates} duplicate(s).`);
    setMcqPreview(null);
    setMcqRaw('');
  };

  const handleParseFlashcards = () => {
    setFcStatus(null);
    setFcPreview(parseFlashcardInput(fcRaw, 'auto'));
  };

  const handleSaveFlashcards = () => {
    if (!topic || !fcPreview) return;
    const valid = fcPreview.filter((c) => c.front.trim() && c.back.trim());
    if (valid.length === 0) {
      setFcStatus('No valid flashcards to save.');
      return;
    }
    const added = addFlashcards(
      valid.map((c) => ({
        subjectId: topic.subjectId,
        topicId: topic.id,
        front: c.front,
        back: c.back,
      })),
    );
    playUiSound('achievement');
    setFcStatus(`Saved ${added} flashcard(s) to this topic.`);
    setFcPreview(null);
    setFcRaw('');
  };

  if (!topic) {
    return (
      <Card>
        <p className="font-body text-body-md text-on-surface-variant">
          Create a subject, module, and topic first to manage study content.
        </p>
      </Card>
    );
  }

  const topicNoteRecords = drive.mediaRecords.filter(
    (r) => r.topicId === topic.id && r.category === 'note_image',
  );
  const topicPracticeRecords = drive.mediaRecords.filter(
    (r) => r.topicId === topic.id && r.category === 'practice_image',
  );

  return (
    <div className="space-y-gutter-lg max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-headline-md text-on-surface">Content Management Studio</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Images are compressed in your browser and stored privately inside your own Google Drive.
            MCQs and flashcards are stored in Supabase PostgreSQL.
          </p>
        </div>
        <div className="w-full sm:w-80">
          <label htmlFor="cms-topic" className="block font-label text-label-md text-on-surface mb-1">
            Active topic
          </label>
          <select
            id="cms-topic"
            value={topic.id}
            onChange={(e) => setSelectedTopicId(e.target.value)}
            className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface"
          >
            {state.topics.map((t) => {
              const sub = state.subjects.find((s) => s.id === t.subjectId);
              return (
                <option key={t.id} value={t.id}>
                  {sub ? `${sub.title} — ` : ''}
                  {t.title}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Google Drive Connection Gate */}
      <Card variant="tonal" className="flex flex-wrap items-center justify-between gap-3 py-3.5">
        <div className="flex items-center gap-2.5">
          <HardDrive className={`h-4 w-4 shrink-0 ${isDriveConnected ? 'text-success' : 'text-warning'}`} />
          <p className="font-body text-label-md text-on-surface">
            {isDriveConnected
              ? `Google Drive connected (${drive.accountLabel ?? 'Active'}). Private folder: LearnQuest / Subject / Module / Topic.`
              : 'Google Drive is disconnected — uploads are blocked. Connect your Google account to upload private images.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/storage">
            <Button size="sm" variant="ghost">
              Storage page
            </Button>
          </Link>
          {isDriveConnected ? (
            <Button size="sm" variant="secondary" onClick={() => void drive.disconnect()}>
              Disconnect
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => void drive.connect()}
              disabled={!drive.configured || drive.status === 'connecting'}
            >
              {drive.status === 'connecting' ? 'Connecting...' : 'Connect Google Drive'}
            </Button>
          )}
        </div>
      </Card>

      {driveMessage ? <p className="font-mono text-label-md text-primary">{driveMessage}</p> : null}

      {/* Compression Preview Queue */}
      {pendingImages.length > 0 ? (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-title-lg text-on-surface">
                Ready to Upload ({pendingImages.length})
              </h3>
              <p className="font-body text-label-md text-on-surface-variant">
                Compressed in-browser (max 2400px, quality 0.88). Preview before uploading to Google Drive.
              </p>
            </div>
            <Button
              onClick={() => void handleUploadAllPending()}
              disabled={!isDriveConnected}
              leftIcon={<Upload className="h-4 w-4" />}
            >
              {isDriveConnected ? 'Upload all to Drive' : 'Connect Drive to upload'}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingImages.map((item) => (
              <div
                key={item.id}
                className="rounded-md border border-outline-variant bg-surface-container-low overflow-hidden"
              >
                <div className="relative">
                  <img src={item.previewUrl} alt={item.file.name} className="h-32 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePending(item.id)}
                    className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-surface/90 text-on-surface flex items-center justify-center"
                    aria-label="Remove preview"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="p-3 space-y-1.5">
                  <p className="font-label text-label-md text-on-surface truncate">{item.file.name}</p>
                  <p className="font-mono text-[11px] text-on-surface-variant">
                    {formatBytes(item.originalSize)} →{' '}
                    <strong className="text-primary">{formatBytes(item.compressedSize)}</strong> ·{' '}
                    {item.width}×{item.height}
                  </p>
                  {item.status === 'uploading' ? <ProgressBar value={item.progress} size="sm" /> : null}
                  {item.error ? <p className="text-[11px] text-error">{item.error}</p> : null}
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* Notes & Practice Text + Images */}
      <div className="flex items-center justify-end">
        <label className="inline-flex items-center gap-2 font-body text-label-md text-on-surface-variant">
          <input
            type="checkbox"
            checked={preservePng}
            onChange={(e) => setPreservePng(e.target.checked)}
          />
          Preserve PNG for diagrams, screenshots &amp; text-heavy images
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <Card
          className="space-y-4"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => handleDrop(e, 'note_image')}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-title-lg text-on-surface">Notes Text &amp; Images</h3>
            <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 py-1.5 font-label text-label-md text-primary hover:border-primary">
              <ImagePlus className="h-4 w-4" />
              {compressing ? 'Compressing...' : 'Add images'}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleImageSelect(e, 'note_image')}
                className="hidden"
              />
            </label>
          </div>
          <textarea
            rows={5}
            value={topic.notesText}
            onChange={(e) => updateTopic(topic.id, { notesText: e.target.value })}
            placeholder="Write topic notes..."
            className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low p-3 font-body text-body-md text-on-surface"
          />
          <p className="font-body text-[12px] text-on-surface-variant">
            Drag &amp; drop images here to compress and preview before uploading to Drive.
          </p>
          {topicNoteRecords.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {topicNoteRecords.map((rec) => (
                <div key={rec.id} className="relative rounded-sm overflow-hidden border border-outline-variant">
                  <PrivateDriveImage
                    driveFileId={rec.driveFileId}
                    alt={rec.originalFilename}
                    className="h-24 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => void drive.deleteMedia(rec)}
                    className="absolute top-1 right-1 h-6 w-6 rounded-full bg-surface/90 text-error flex items-center justify-center"
                    aria-label="Delete image"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </Card>

        <Card
          className="space-y-4"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => handleDrop(e, 'practice_image')}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-title-lg text-on-surface">Practice Material &amp; Images</h3>
            <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 py-1.5 font-label text-label-md text-primary hover:border-primary">
              <ImagePlus className="h-4 w-4" />
              {compressing ? 'Compressing...' : 'Add images'}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleImageSelect(e, 'practice_image')}
                className="hidden"
              />
            </label>
          </div>
          <textarea
            rows={5}
            value={topic.practiceText}
            onChange={(e) => updateTopic(topic.id, { practiceText: e.target.value })}
            placeholder="Write practice exercises..."
            className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low p-3 font-body text-body-md text-on-surface"
          />
          <p className="font-body text-[12px] text-on-surface-variant">
            Drag &amp; drop practice images here to compress and preview before uploading to Drive.
          </p>
          {topicPracticeRecords.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {topicPracticeRecords.map((rec) => (
                <div key={rec.id} className="relative rounded-sm overflow-hidden border border-outline-variant">
                  <PrivateDriveImage
                    driveFileId={rec.driveFileId}
                    alt={rec.originalFilename}
                    className="h-24 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => void drive.deleteMedia(rec)}
                    className="absolute top-1 right-1 h-6 w-6 rounded-full bg-surface/90 text-error flex items-center justify-center"
                    aria-label="Delete image"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </Card>
      </div>

      {/* YouTube Videos */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Youtube className="h-5 w-5 text-error" />
          <h3 className="font-display text-title-lg text-on-surface">YouTube Video Tutorials</h3>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <Input
            label="YouTube URL"
            placeholder="https://www.youtube.com/watch?v=..."
            value={ytInput}
            onChange={(e) => setYtInput(e.target.value)}
          />
          <Button
            variant="secondary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              if (!ytInput.trim()) return;
              addTopicYoutubeUrl(topic.id, ytInput.trim());
              setYtInput('');
            }}
          >
            Add video
          </Button>
        </div>
        {topic.youtubeUrls.length > 0 ? (
          <ul className="space-y-2">
            {topic.youtubeUrls.map((url) => (
              <li
                key={url}
                className="flex items-center justify-between gap-2 rounded-sm bg-surface-container-low border border-outline-variant px-3 py-2"
              >
                <span className="font-mono text-label-md text-on-surface truncate">{url}</span>
                <Button size="icon" variant="ghost" onClick={() => removeTopicYoutubeUrl(topic.id, url)}>
                  <Trash2 className="h-4 w-4 text-error" />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      {/* MCQ Importer */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-title-lg text-on-surface">MCQ Import (TXT / CSV / JSON)</h3>
            <p className="font-body text-label-md text-on-surface-variant">
              Saved in Supabase PostgreSQL. Detects duplicates, missing options, and invalid answers.
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 py-1.5 font-label text-label-md text-primary hover:border-primary">
            <FileUp className="h-4 w-4" />
            Upload file
            <input
              type="file"
              accept=".txt,.csv,.json"
              onChange={(e) => handleFileTextRead(e, setMcqRaw)}
              className="hidden"
            />
          </label>
        </div>
        <textarea
          rows={6}
          value={mcqRaw}
          onChange={(e) => setMcqRaw(e.target.value)}
          placeholder={`Q: What is the default quorum in a 3-node Raft cluster?\nA) 1\nB) 2\nC) 3\nD) 4\nAnswer: B\nExplanation: Majority of 3 is 2.`}
          className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low p-3 font-mono text-[13px] text-on-surface"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          {mcqStatus ? (
            <span className="font-label text-label-md text-success flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> {mcqStatus}
            </span>
          ) : (
            <span />
          )}
          <Button variant="secondary" onClick={handleParseMcqs} disabled={!mcqRaw.trim()}>
            Parse &amp; validate MCQs
          </Button>
        </div>

        {mcqPreview ? (
          <div className="space-y-3 pt-3 border-t border-outline-variant/60">
            {mcqPreview.map((q) => (
              <div
                key={q.id}
                className="rounded-md bg-surface-container-low border border-outline-variant p-3.5 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-label text-label-lg text-on-surface">
                    {q.question || '(Empty question)'}
                  </p>
                  {q.issues.length > 0 ? (
                    <Badge variant="warning">
                      <AlertTriangle className="h-3.5 w-3.5" /> {q.issues.length} issue(s)
                    </Badge>
                  ) : (
                    <Badge variant="success">Valid · Ans: {q.correctLabel}</Badge>
                  )}
                </div>
                {q.issues.length > 0 ? (
                  <p className="font-body text-label-md text-warning">{q.issues.join(' · ')}</p>
                ) : null}
              </div>
            ))}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setMcqPreview(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveMcqs}>Save valid MCQs to topic</Button>
            </div>
          </div>
        ) : null}
      </Card>

      {/* Flashcard Importer */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-title-lg text-on-surface">Flashcard Import (TXT / CSV / JSON)</h3>
            <p className="font-body text-label-md text-on-surface-variant">
              Saved in Supabase PostgreSQL. Supports Front::Back, Question | Answer, Q:/A:, CSV, or JSON.
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 py-1.5 font-label text-label-md text-primary hover:border-primary">
            <FileUp className="h-4 w-4" />
            Upload file
            <input
              type="file"
              accept=".txt,.csv,.json"
              onChange={(e) => handleFileTextRead(e, setFcRaw)}
              className="hidden"
            />
          </label>
        </div>
        <textarea
          rows={4}
          value={fcRaw}
          onChange={(e) => setFcRaw(e.target.value)}
          placeholder="What is AppendEntries? :: The RPC used by Raft leaders for heartbeats and log replication."
          className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low p-3 font-mono text-[13px] text-on-surface"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          {fcStatus ? (
            <span className="font-label text-label-md text-success flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> {fcStatus}
            </span>
          ) : (
            <span />
          )}
          <Button variant="secondary" onClick={handleParseFlashcards} disabled={!fcRaw.trim()}>
            Parse &amp; preview cards
          </Button>
        </div>

        {fcPreview ? (
          <div className="space-y-3 pt-3 border-t border-outline-variant/60">
            {fcPreview.map((card) => (
              <div
                key={card.id}
                className="rounded-md bg-surface-container-low border border-outline-variant p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-label text-label-lg text-on-surface">{card.front}</p>
                  <p className="font-body text-body-md text-on-surface-variant">{card.back}</p>
                </div>
                <Badge variant={card.issues.length > 0 ? 'warning' : 'success'}>
                  {card.issues.length > 0 ? 'Needs fix' : 'Ready'}
                </Badge>
              </div>
            ))}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setFcPreview(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveFlashcards}>Save flashcards to topic</Button>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
