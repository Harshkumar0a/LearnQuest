import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Layers,
  Maximize2,
  PlayCircle,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PrivateDriveImage } from '@/components/common/PrivateDriveImage';
import { Badge, Button, Card, EmptyState } from '@/components/ui';
import { useGoogleDrive } from '@/context/GoogleDriveContext';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';

function extractYoutubeEmbedUrl(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{6,})/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}` : null;
}

type TopicTab = 'notes' | 'videos' | 'practice' | 'mcqs' | 'flashcards';

export function TopicLearningPage() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const { state, toggleTopicComplete, startTest } = useLearnQuestStore();
  const drive = useGoogleDrive();

  const topic = state.topics.find((t) => t.id === topicId);
  useDocumentTitle(topic?.title ?? 'Topic Learning');

  const [tab, setTab] = useState<TopicTab>('notes');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);

  if (!topic) {
    return (
      <EmptyState
        icon={<BookOpen className="h-5 w-5" />}
        title="Topic not found"
        description="Pick a topic from your subjects library to start learning."
        action={
          <Link to="/subjects">
            <Button>Browse subjects</Button>
          </Link>
        }
      />
    );
  }

  const subject = state.subjects.find((s) => s.id === topic.subjectId);
  const topicMcqs = state.mcqs.filter((q) => q.topicId === topic.id);
  const topicCards = state.flashcards.filter((c) => c.topicId === topic.id);
  const noteImages = topic.images.filter((i) => i.kind === 'note_image');
  const practiceImages = topic.images.filter((i) => i.kind === 'practice_image');
  const driveNoteRecords = drive.mediaRecords.filter((r) => r.topicId === topic.id && r.category === 'note_image');
  const drivePracticeRecords = drive.mediaRecords.filter((r) => r.topicId === topic.id && r.category === 'practice_image');

  const tabs: { id: TopicTab; label: string }[] = [
    { id: 'notes', label: 'Notes' },
    { id: 'videos', label: `Videos (${topic.youtubeUrls.length})` },
    { id: 'practice', label: 'Practice' },
    { id: 'mcqs', label: `MCQs (${topicMcqs.length})` },
    { id: 'flashcards', label: `Flashcards (${topicCards.length})` },
  ];

  const handleStartTopicTest = () => {
    const attempt = startTest({
      id: `topic-${topic.id}`,
      title: `${topic.title} — Topic Quiz`,
      scopeType: 'topic',
      subjectId: topic.subjectId,
      moduleId: topic.moduleId,
      topicId: topic.id,
      testViewType: 'single',
      questionCount: Math.max(1, topicMcqs.length),
      durationMinutes: Math.max(5, topicMcqs.length * 2),
      positiveMarks: 4,
      negativeMarks: 1,
      shuffleQuestions: true,
      shuffleOptions: true,
      scratchpadEnabled: false,
    });
    if (attempt) navigate(`/practice?topic=${encodeURIComponent(topic.id)}`);
  };

  return (
    <div className="space-y-gutter-lg">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            to={subject ? `/subjects/${subject.id}` : '/subjects'}
            className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {subject?.title ?? 'Subjects'}
          </Link>
          <h2 className="font-display text-headline-lg text-on-surface">{topic.title}</h2>
          <p className="font-body text-body-md text-on-surface-variant max-w-2xl">{topic.summary}</p>
        </div>
        <Button
          variant={topic.completed ? 'secondary' : 'primary'}
          leftIcon={<CheckCircle2 className="h-4 w-4" />}
          onClick={() => toggleTopicComplete(topic.id)}
        >
          {topic.completed ? 'Completed' : 'Mark complete (+30 XP)'}
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-outline-variant pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'px-4 py-2 rounded-full font-label text-label-md transition-colors',
              tab === item.id
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'notes' ? (
        <div className="space-y-gutter-md">
          <Card className="space-y-3">
            <h3 className="font-display text-title-lg text-on-surface">Study Notes</h3>
            <div className="whitespace-pre-wrap font-body text-body-lg text-on-surface leading-relaxed">
              {topic.notesText || 'No notes added yet. Visit Content Management to add text or upload images.'}
            </div>
          </Card>

          {driveNoteRecords.length > 0 ? (
            <Card className="space-y-3">
              <h3 className="font-display text-title-md text-on-surface">
                Private Notes Images (Google Drive)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {driveNoteRecords.map((rec) => (
                  <div key={rec.id} className="rounded-md overflow-hidden border border-outline-variant">
                    <PrivateDriveImage
                      driveFileId={rec.driveFileId}
                      alt={rec.originalFilename}
                      className="h-44 w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {noteImages.length > 0 ? (
            <Card className="space-y-3">
              <h3 className="font-display text-title-md text-on-surface">Notes Images (Click to zoom)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {noteImages.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => {
                      setViewerIndex(idx);
                      setZoom(1);
                    }}
                    className="group relative rounded-md overflow-hidden border border-outline-variant text-left"
                  >
                    <img src={img.dataUrlOrUrl} alt={img.title} className="h-44 w-full object-cover" />
                    <span className="absolute bottom-2 right-2 h-8 w-8 rounded-full bg-surface/90 text-on-surface flex items-center justify-center opacity-90">
                      <Maximize2 className="h-4 w-4" />
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          ) : null}
        </div>
      ) : null}

      {tab === 'videos' ? (
        topic.youtubeUrls.length === 0 ? (
          <EmptyState
            icon={<PlayCircle className="h-6 w-6" />}
            title="No video tutorials yet"
            description="Add YouTube URLs inside Content Management to embed tutorials here."
            action={
              <Link to="/content">
                <Button variant="secondary">Add video URL</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
            {topic.youtubeUrls.map((url) => {
              const embed = extractYoutubeEmbedUrl(url);
              return (
                <Card key={url} padding="sm" className="space-y-2">
                  {embed ? (
                    <div className="aspect-video w-full rounded-sm overflow-hidden bg-black">
                      <iframe
                        src={embed}
                        title={url}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <p className="font-mono text-label-md text-on-surface-variant p-4">{url}</p>
                  )}
                </Card>
              );
            })}
          </div>
        )
      ) : null}

      {tab === 'practice' ? (
        <Card className="space-y-4">
          <h3 className="font-display text-title-lg text-on-surface">Practice Exercises</h3>
          <div className="whitespace-pre-wrap font-body text-body-lg text-on-surface leading-relaxed">
            {topic.practiceText || 'No practice material added yet.'}
          </div>
          {drivePracticeRecords.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {drivePracticeRecords.map((rec) => (
                <PrivateDriveImage
                  key={rec.id}
                  driveFileId={rec.driveFileId}
                  alt={rec.originalFilename}
                  className="rounded-md border border-outline-variant w-full object-contain max-h-96 bg-surface-container-low"
                />
              ))}
            </div>
          ) : null}
          {practiceImages.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {practiceImages.map((img) => (
                <img
                  key={img.id}
                  src={img.dataUrlOrUrl}
                  alt={img.title}
                  className="rounded-md border border-outline-variant w-full object-contain max-h-96 bg-surface-container-low"
                />
              ))}
            </div>
          ) : null}
        </Card>
      ) : null}

      {tab === 'mcqs' ? (
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <HelpCircle className="h-6 w-6 text-primary shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-title-lg text-on-surface">
                {topicMcqs.length} MCQ(s) available
              </h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Launch a distraction-free quiz scoped strictly to this topic.
              </p>
            </div>
          </div>
          <Button onClick={handleStartTopicTest} disabled={topicMcqs.length === 0}>
            Start topic MCQ test
          </Button>
        </Card>
      ) : null}

      {tab === 'flashcards' ? (
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Layers className="h-6 w-6 text-primary shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-title-lg text-on-surface">
                {topicCards.length} Flashcard(s) ready
              </h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Practice active recall with typed answers and side-by-side comparison.
              </p>
            </div>
          </div>
          <Link to={`/flashcards?topic=${encodeURIComponent(topic.id)}`}>
            <Button disabled={topicCards.length === 0}>Open flashcard revision</Button>
          </Link>
        </Card>
      ) : null}

      {/* Fullscreen Image Viewer Modal */}
      {viewerIndex !== null && noteImages[viewerIndex] ? (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col p-4">
          <div className="flex items-center justify-between text-white pb-3">
            <Badge variant="neutral">
              {viewerIndex + 1} / {noteImages.length}
            </Badge>
            <div className="flex items-center gap-2">
              <Button size="icon" variant="secondary" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="secondary" onClick={() => setZoom((z) => Math.min(3, z + 0.25))}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="secondary" onClick={() => setViewerIndex(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-auto flex items-center justify-center">
            <img
              src={noteImages[viewerIndex].dataUrlOrUrl}
              alt={noteImages[viewerIndex].title}
              style={{ transform: `scale(${zoom})` }}
              className="max-h-full max-w-full object-contain transition-transform"
            />
          </div>
          <div className="flex items-center justify-center gap-4 pt-3">
            <Button
              variant="secondary"
              disabled={viewerIndex === 0}
              onClick={() => setViewerIndex((i) => Math.max(0, (i ?? 0) - 1))}
              leftIcon={<ChevronLeft className="h-4 w-4" />}
            >
              Prev
            </Button>
            <Button
              variant="secondary"
              disabled={viewerIndex === noteImages.length - 1}
              onClick={() => setViewerIndex((i) => Math.min(noteImages.length - 1, (i ?? 0) + 1))}
              rightIcon={<ChevronRight className="h-4 w-4" />}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
