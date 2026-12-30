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
import { Badge, Button, Card, EmptyState, Input, ProgressBar } from '@/components/ui';
import { useGoogleDrive } from '@/context/GoogleDriveContext';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';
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

type CmsTab = 'notes' | 'videos' | 'practice' | 'mcqs' | 'flashcards' | 'info';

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
    deleteMcq,
    addFlashcards,
    deleteFlashcard,
    playUiSound,
  } = useLearnQuestStore();
  const drive = useGoogleDrive();

  // Mandatory 3-level hierarchy selection (Subject -> Module -> Topic)
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [activeTab, setActiveTab] = useState<CmsTab>('notes');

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

  useEffect(() => {
    return () => {
      pendingImages.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const modulesForSubject = state.modules
    .filter((m) => m.subjectId === selectedSubjectId)
    .sort((a, b) => a.order - b.order);

  const topicsForModule = state.topics
    .filter((t) => t.moduleId === selectedModuleId)
    .sort((a, b) => a.order - b.order);

  const topic = topicsForModule.find((t) => t.id === selectedTopicId) ?? null;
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
    void queueFilesForPreview(Array.from(event.dataTransfer.files), kind);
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

  const topicNoteRecords = topic
    ? drive.mediaRecords.filter((r) => r.topicId === topic.id && r.category === 'note_image')
    : [];
  const topicPracticeRecords = topic
    ? drive.mediaRecords.filter((r) => r.topicId === topic.id && r.category === 'practice_image')
    : [];
  const topicMcqs = topic ? state.mcqs.filter((q) => q.topicId === topic.id) : [];
  const topicFlashcards = topic ? state.flashcards.filter((f) => f.topicId === topic.id) : [];

  const tabs: { id: CmsTab; label: string }[] = [
    { id: 'notes', label: `Notes Images (${topicNoteRecords.length})` },
    { id: 'videos', label: `Video Tutorial (${topic?.youtubeUrls.length ?? 0})` },
    { id: 'practice', label: `Practice Images (${topicPracticeRecords.length})` },
    { id: 'mcqs', label: `MCQ Questions (${topicMcqs.length})` },
    { id: 'flashcards', label: `Flashcards (${topicFlashcards.length})` },
    { id: 'info', label: 'Topic Information' },
  ];

  return (
    <div className="space-y-gutter-lg max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-headline-md text-on-surface">Content Management Studio</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Select Subject → Module → Topic to manage notes, videos, practice material, MCQs, and flashcards.
          </p>
        </div>
        <Link to="/syllabus-import">
          <Button variant="secondary" size="sm">
            Bulk syllabus import
          </Button>
        </Link>
      </div>

      {/* Mandatory 3-Level Hierarchy Selector */}
      <Card className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="cms-subject" className="font-label text-label-md text-on-surface">
              Step 1: Subject
            </label>
            <select
              id="cms-subject"
              value={selectedSubjectId}
              onChange={(e) => {
                setSelectedSubjectId(e.target.value);
                setSelectedModuleId('');
                setSelectedTopicId('');
              }}
              className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface"
            >
              <option value="">Select subject...</option>
              {state.subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cms-module" className="font-label text-label-md text-on-surface">
              Step 2: Module
            </label>
            <select
              id="cms-module"
              value={selectedModuleId}
              disabled={!selectedSubjectId}
              onChange={(e) => {
                setSelectedModuleId(e.target.value);
                setSelectedTopicId('');
              }}
              className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface disabled:opacity-50"
            >
              <option value="">{selectedSubjectId ? 'Select module...' : 'Select subject first'}</option>
              {modulesForSubject.map((mod) => (
                <option key={mod.id} value={mod.id}>
                  {mod.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cms-topic" className="font-label text-label-md text-on-surface">
              Step 3: Topic
            </label>
            <select
              id="cms-topic"
              value={selectedTopicId}
              disabled={!selectedModuleId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface disabled:opacity-50"
            >
              <option value="">{selectedModuleId ? 'Select topic...' : 'Select module first'}</option>
              {topicsForModule.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {!topic ? (
        <EmptyState
          icon={<HardDrive className="h-6 w-6" />}
          title={
            state.subjects.length === 0
              ? 'No subjects created yet'
              : 'Select Subject → Module → Topic'
          }
          description={
            state.subjects.length === 0
              ? 'Create your first subject or import your syllabus before adding study content.'
              : 'Choose all three levels above to unlock notes, video tutorials, practice images, MCQs, and flashcards.'
          }
          action={
            state.subjects.length === 0 ? (
              <Link to="/subjects">
                <Button>Create subject</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Google Drive Connection Gate */}
          <Card variant="tonal" className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <div className="flex items-center gap-2.5">
              <HardDrive className={`h-4 w-4 shrink-0 ${isDriveConnected ? 'text-success' : 'text-warning'}`} />
              <p className="font-body text-label-md text-on-surface">
                {isDriveConnected
                  ? `Google Drive connected (${drive.accountLabel ?? 'Active'}). Private folder: LearnQuest / Subject / Module / Topic.`
                  : 'Google Drive is disconnected — image uploads are blocked until you connect.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/storage">
                <Button size="sm" variant="ghost">Storage</Button>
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
                  {drive.status === 'connecting' ? 'Connecting...' : 'Connect Drive'}
                </Button>
              )}
            </div>
          </Card>

          {driveMessage ? <p className="font-mono text-label-md text-primary">{driveMessage}</p> : null}

          {/* Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-outline-variant pb-3">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'px-3.5 py-2 rounded-full font-label text-label-md transition-colors',
                  activeTab === tab.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Pending Compression Preview Queue */}
          {pendingImages.length > 0 ? (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-title-md text-on-surface">
                  Pending Upload Queue ({pendingImages.length})
                </h3>
                <Button
                  size="sm"
                  onClick={() => void handleUploadAllPending()}
                  disabled={!isDriveConnected}
                  leftIcon={<Upload className="h-4 w-4" />}
                >
                  {isDriveConnected ? 'Upload all to Drive' : 'Connect Drive to upload'}
                </Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {pendingImages.map((item) => (
                  <div key={item.id} className="rounded-md border border-outline-variant bg-surface-container-low overflow-hidden">
                    <div className="relative">
                      <img src={item.previewUrl} alt={item.file.name} className="h-28 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removePending(item.id)}
                        className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-surface/90 text-on-surface flex items-center justify-center"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="p-2.5 space-y-1">
                      <p className="font-label text-[12px] truncate">{item.file.name}</p>
                      <p className="font-mono text-[11px] text-on-surface-variant">
                        {formatBytes(item.originalSize)} → <strong className="text-primary">{formatBytes(item.compressedSize)}</strong>
                      </p>
                      {item.status === 'uploading' ? <ProgressBar value={item.progress} size="sm" /> : null}
                      {item.error ? <p className="text-[11px] text-error">{item.error}</p> : null}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {/* TAB 1: Notes Images */}
          {activeTab === 'notes' ? (
            <Card
              className="space-y-4"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, 'note_image')}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 font-body text-label-md text-on-surface-variant">
                  <input type="checkbox" checked={preservePng} onChange={(e) => setPreservePng(e.target.checked)} />
                  Preserve PNG for diagrams &amp; text-heavy images
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 py-1.5 font-label text-label-md text-primary hover:border-primary">
                  <ImagePlus className="h-4 w-4" />
                  {compressing ? 'Compressing...' : 'Add notes images'}
                  <input type="file" accept="image/*" multiple onChange={(e) => handleImageSelect(e, 'note_image')} className="hidden" />
                </label>
              </div>
              <textarea
                rows={5}
                value={topic.notesText}
                onChange={(e) => updateTopic(topic.id, { notesText: e.target.value })}
                placeholder="Write topic notes..."
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low p-3 font-body text-body-md text-on-surface"
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {topicNoteRecords.map((rec) => (
                  <div key={rec.id} className="relative rounded-sm overflow-hidden border border-outline-variant">
                    <PrivateDriveImage driveFileId={rec.driveFileId} alt={rec.originalFilename} className="h-32 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => void drive.deleteMedia(rec)}
                      className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-surface/90 text-error flex items-center justify-center"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {/* TAB 2: Video Tutorial */}
          {activeTab === 'videos' ? (
            <Card className="space-y-4">
              <div className="flex items-center gap-2">
                <Youtube className="h-5 w-5 text-error" />
                <h3 className="font-display text-title-lg text-on-surface">YouTube Video Tutorials</h3>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <Input label="YouTube URL" placeholder="https://www.youtube.com/watch?v=..." value={ytInput} onChange={(e) => setYtInput(e.target.value)} />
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
                    <li key={url} className="flex items-center justify-between gap-2 rounded-sm bg-surface-container-low border border-outline-variant px-3 py-2">
                      <span className="font-mono text-label-md text-on-surface truncate">{url}</span>
                      <Button size="icon" variant="ghost" onClick={() => removeTopicYoutubeUrl(topic.id, url)}>
                        <Trash2 className="h-4 w-4 text-error" />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </Card>
          ) : null}

          {/* TAB 3: Practice Images */}
          {activeTab === 'practice' ? (
            <Card
              className="space-y-4"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, 'practice_image')}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-title-lg text-on-surface">Practice Material &amp; Images</h3>
                <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 py-1.5 font-label text-label-md text-primary hover:border-primary">
                  <ImagePlus className="h-4 w-4" />
                  {compressing ? 'Compressing...' : 'Add practice images'}
                  <input type="file" accept="image/*" multiple onChange={(e) => handleImageSelect(e, 'practice_image')} className="hidden" />
                </label>
              </div>
              <textarea
                rows={5}
                value={topic.practiceText}
                onChange={(e) => updateTopic(topic.id, { practiceText: e.target.value })}
                placeholder="Write practice exercises..."
                className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low p-3 font-body text-body-md text-on-surface"
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {topicPracticeRecords.map((rec) => (
                  <div key={rec.id} className="relative rounded-sm overflow-hidden border border-outline-variant">
                    <PrivateDriveImage driveFileId={rec.driveFileId} alt={rec.originalFilename} className="h-32 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => void drive.deleteMedia(rec)}
                      className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-surface/90 text-error flex items-center justify-center"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {/* TAB 4: MCQ Questions */}
          {activeTab === 'mcqs' ? (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-title-lg text-on-surface">MCQ Import (TXT / CSV / JSON)</h3>
                <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 py-1.5 font-label text-label-md text-primary hover:border-primary">
                  <FileUp className="h-4 w-4" />
                  Upload file
                  <input type="file" accept=".txt,.csv,.json" onChange={(e) => handleFileTextRead(e, setMcqRaw)} className="hidden" />
                </label>
              </div>
              <textarea
                rows={6}
                value={mcqRaw}
                onChange={(e) => setMcqRaw(e.target.value)}
                placeholder={`Q: Sample question?\nA) Option 1\nB) Option 2\nC) Option 3\nD) Option 4\nAnswer: B\nExplanation: Why B is right.`}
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
                <div className="space-y-2.5 pt-3 border-t border-outline-variant/60">
                  {mcqPreview.map((q) => (
                    <div key={q.id} className="rounded-md bg-surface-container-low border border-outline-variant p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-label text-label-md text-on-surface">{q.question || '(Empty)'}</p>
                        {q.issues.length > 0 ? (
                          <Badge variant="warning"><AlertTriangle className="h-3.5 w-3.5" /> {q.issues.length} issue(s)</Badge>
                        ) : (
                          <Badge variant="success">Valid · Ans: {q.correctLabel}</Badge>
                        )}
                      </div>
                      {q.issues.length > 0 ? <p className="font-body text-[12px] text-warning mt-1">{q.issues.join(' · ')}</p> : null}
                    </div>
                  ))}
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={() => setMcqPreview(null)}>Cancel</Button>
                    <Button onClick={handleSaveMcqs}>Save valid MCQs</Button>
                  </div>
                </div>
              ) : null}

              {topicMcqs.length > 0 ? (
                <div className="space-y-2 pt-3 border-t border-outline-variant/60">
                  <p className="font-label text-label-md text-on-surface-variant">Saved MCQs ({topicMcqs.length})</p>
                  {topicMcqs.map((q) => (
                    <div key={q.id} className="flex items-center justify-between gap-2 rounded-sm border border-outline-variant bg-surface-container-low px-3 py-2">
                      <span className="font-body text-body-md text-on-surface truncate">{q.question}</span>
                      <Button size="icon" variant="ghost" onClick={() => deleteMcq(q.id)}>
                        <Trash2 className="h-4 w-4 text-error" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : null}
            </Card>
          ) : null}

          {/* TAB 5: Flashcards */}
          {activeTab === 'flashcards' ? (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-title-lg text-on-surface">Flashcard Import (TXT / CSV / JSON)</h3>
                <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 py-1.5 font-label text-label-md text-primary hover:border-primary">
                  <FileUp className="h-4 w-4" />
                  Upload file
                  <input type="file" accept=".txt,.csv,.json" onChange={(e) => handleFileTextRead(e, setFcRaw)} className="hidden" />
                </label>
              </div>
              <textarea
                rows={4}
                value={fcRaw}
                onChange={(e) => setFcRaw(e.target.value)}
                placeholder="Question :: Answer"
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
                <div className="space-y-2 pt-3 border-t border-outline-variant/60">
                  {fcPreview.map((card) => (
                    <div key={card.id} className="rounded-sm border border-outline-variant bg-surface-container-low p-3">
                      <p className="font-label text-label-md">{card.front}</p>
                      <p className="font-body text-label-md text-on-surface-variant">{card.back}</p>
                    </div>
                  ))}
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={() => setFcPreview(null)}>Cancel</Button>
                    <Button onClick={handleSaveFlashcards}>Save flashcards</Button>
                  </div>
                </div>
              ) : null}

              {topicFlashcards.length > 0 ? (
                <div className="space-y-2 pt-3 border-t border-outline-variant/60">
                  <p className="font-label text-label-md text-on-surface-variant">Saved Cards ({topicFlashcards.length})</p>
                  {topicFlashcards.map((card) => (
                    <div key={card.id} className="flex items-center justify-between gap-2 rounded-sm border border-outline-variant bg-surface-container-low px-3 py-2">
                      <span className="font-body text-body-md text-on-surface truncate">{card.front}</span>
                      <Button size="icon" variant="ghost" onClick={() => deleteFlashcard(card.id)}>
                        <Trash2 className="h-4 w-4 text-error" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : null}
            </Card>
          ) : null}

          {/* TAB 6: Topic Information */}
          {activeTab === 'info' ? (
            <Card className="space-y-4">
              <h3 className="font-display text-title-lg text-on-surface">Topic Information</h3>
              <Input
                label="Topic title"
                value={topic.title}
                onChange={(e) => updateTopic(topic.id, { title: e.target.value })}
              />
              <Input
                label="Summary"
                value={topic.summary}
                onChange={(e) => updateTopic(topic.id, { summary: e.target.value })}
              />
              <Input
                label="Estimated read time (minutes)"
                type="number"
                min={1}
                value={topic.readTimeMinutes}
                onChange={(e) => updateTopic(topic.id, { readTimeMinutes: Number(e.target.value) || 15 })}
              />
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
