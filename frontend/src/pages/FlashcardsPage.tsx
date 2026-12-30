import { ArrowLeftRight, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FocusShell } from '@/components/layout';
import { Badge, Button, Card, ProgressBar } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function FlashcardsPage() {
  useDocumentTitle('Flashcard Revision');
  const { state, reviewFlashcard, playUiSound } = useLearnQuestStore();
  const [searchParams] = useSearchParams();
  const linkedTopicId = searchParams.get('topic') ?? '';

  // Mandatory 3-level pre-revision hierarchy selector (no random auto-start)
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [sessionActive, setSessionActive] = useState(false);

  // If opened from inside a Topic (?topic=...), skip the selector and start that topic directly.
  useEffect(() => {
    if (!linkedTopicId) return;
    const found = state.topics.find((t) => t.id === linkedTopicId);
    if (!found) return;
    setSelectedSubjectId(found.subjectId);
    setSelectedModuleId(found.moduleId);
    setSelectedTopicId(found.id);
    setIndex(0);
    setTypedAnswer('');
    setRevealed(false);
    setSessionActive(true);
  }, [linkedTopicId, state.topics]);

  const [index, setIndex] = useState(0);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [revealed, setRevealed] = useState(false);

  const modules = state.modules
    .filter((m) => m.subjectId === selectedSubjectId)
    .sort((a, b) => a.order - b.order);

  const topics = state.topics
    .filter((t) => t.moduleId === selectedModuleId)
    .sort((a, b) => a.order - b.order);

  const selectedTopic = topics.find((t) => t.id === selectedTopicId) ?? null;
  const topicCards = selectedTopicId
    ? state.flashcards.filter((c) => c.topicId === selectedTopicId)
    : [];

  const handleStartSession = () => {
    if (!selectedTopic || topicCards.length === 0) return;
    setIndex(0);
    setTypedAnswer('');
    setRevealed(false);
    setSessionActive(true);
    playUiSound('click');
  };

  const handleChangeTopic = () => {
    setSessionActive(false);
    setTypedAnswer('');
    setRevealed(false);
  };

  if (!sessionActive) {
    return (
      <FocusShell subtitle="Flashcard Revision" title="Select Topic to Start Revision" backTo="/">
        <div className="max-w-3xl mx-auto space-y-gutter-lg">
          <Card className="space-y-5">
            <div>
              <h2 className="font-display text-headline-md text-on-surface">
                Choose Subject → Module → Topic
              </h2>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Flashcards never start randomly. Select a specific topic first to begin active recall.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="fc-subject" className="font-label text-label-md text-on-surface">
                  1. Subject
                </label>
                <select
                  id="fc-subject"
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
                <label htmlFor="fc-module" className="font-label text-label-md text-on-surface">
                  2. Module
                </label>
                <select
                  id="fc-module"
                  value={selectedModuleId}
                  disabled={!selectedSubjectId}
                  onChange={(e) => {
                    setSelectedModuleId(e.target.value);
                    setSelectedTopicId('');
                  }}
                  className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface disabled:opacity-50"
                >
                  <option value="">
                    {selectedSubjectId ? 'Select module...' : 'Select subject first'}
                  </option>
                  {modules.map((mod) => (
                    <option key={mod.id} value={mod.id}>
                      {mod.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="fc-topic" className="font-label text-label-md text-on-surface">
                  3. Topic
                </label>
                <select
                  id="fc-topic"
                  value={selectedTopicId}
                  disabled={!selectedModuleId}
                  onChange={(e) => setSelectedTopicId(e.target.value)}
                  className="w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3 font-body text-body-md text-on-surface disabled:opacity-50"
                >
                  <option value="">
                    {selectedModuleId ? 'Select topic...' : 'Select module first'}
                  </option>
                  {topics.map((top) => (
                    <option key={top.id} value={top.id}>
                      {top.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedTopic ? (
              <div className="space-y-4 pt-4 border-t border-outline-variant/60">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-label text-label-lg text-on-surface">{selectedTopic.title}</p>
                  <Badge variant={topicCards.length > 0 ? 'success' : 'warning'}>
                    {topicCards.length} Flashcard(s) available
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Link to="/content">
                    <Button variant="ghost" size="sm">
                      Import flashcards for this topic
                    </Button>
                  </Link>
                  <Button
                    size="lg"
                    leftIcon={<Play className="h-4 w-4" />}
                    disabled={topicCards.length === 0}
                    onClick={handleStartSession}
                  >
                    Start Revision ({topicCards.length} Cards)
                  </Button>
                </div>
              </div>
            ) : null}
          </Card>
        </div>
      </FocusShell>
    );
  }

  const current = topicCards[index % Math.max(1, topicCards.length)];
  const reviewedTotal = state.flashcardReviews.filter((r) =>
    topicCards.some((c) => c.id === r.cardId),
  ).length;
  const positiveReviews = state.flashcardReviews.filter(
    (r) => topicCards.some((c) => c.id === r.cardId) && (r.rating === 'good' || r.rating === 'easy'),
  ).length;
  const scorePercent = reviewedTotal > 0 ? Math.round((positiveReviews / reviewedTotal) * 100) : 0;

  const handleRate = (rating: 'again' | 'hard' | 'good' | 'easy') => {
    if (!current) return;
    reviewFlashcard(current.id, typedAnswer, rating);
    playUiSound(rating === 'again' ? 'wrong' : 'correct');
    setTypedAnswer('');
    setRevealed(false);
    setIndex((prev) => (prev + 1) % topicCards.length);
  };

  return (
    <FocusShell
      subtitle="Spaced Repetition · Active Recall"
      title={selectedTopic?.title ?? 'Flashcard Revision'}
      backTo={linkedTopicId ? `/topics/${linkedTopicId}` : '/'}
      utilitySlot={
        <div className="flex items-center gap-2">
          <Badge variant="success" className="hidden sm:inline-flex">
            Score: {scorePercent}%
          </Badge>
          <Badge variant="neutral">
            <span className="font-mono">
              Card {topicCards.length ? (index % topicCards.length) + 1 : 0} / {topicCards.length}
            </span>
          </Badge>
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<ArrowLeftRight className="h-3.5 w-3.5" />}
            onClick={handleChangeTopic}
          >
            <span className="hidden sm:inline">Change Topic</span>
          </Button>
        </div>
      }
    >
      {!current ? (
        <Card className="text-center py-12 space-y-4">
          <p className="font-body text-body-md text-on-surface-variant">
            No flashcards found for this topic. Import cards in Content Management Studio.
          </p>
          <Link to="/content">
            <Button>Import flashcards</Button>
          </Link>
        </Card>
      ) : (
        <div className="max-w-3xl mx-auto space-y-gutter-md">
          <ProgressBar
            value={(index % topicCards.length) + 1}
            max={topicCards.length}
            size="sm"
            label="Deck progress"
          />

          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="neutral">Question Prompt</Badge>
              <span className="font-mono text-label-md text-primary">
                Interval: {current.intervalDays}d
              </span>
            </div>
            <h2 className="font-display text-headline-md text-on-surface leading-snug">
              {current.front}
            </h2>
            <p className="font-body text-label-md text-on-surface-variant">
              Type your recall below, then reveal to compare side-by-side.
            </p>
          </Card>

          <Card className="space-y-4">
            <label htmlFor="recall-input" className="font-label text-label-lg text-on-surface">
              Your typed answer
            </label>
            <textarea
              id="recall-input"
              rows={3}
              value={typedAnswer}
              onChange={(e) => setTypedAnswer(e.target.value)}
              placeholder="Write what you remember..."
              className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low p-3.5 font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <div className="flex items-center justify-between gap-3">
              <Button
                onClick={() => {
                  setRevealed((prev) => !prev);
                  playUiSound('flip');
                }}
              >
                {revealed ? 'Hide answer' : 'Reveal answer & compare'}
              </Button>
              <span className="font-body text-label-md text-on-surface-variant">
                {reviewedTotal} review(s) in this topic
              </span>
            </div>
          </Card>

          {revealed ? (
            <Card className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-md bg-surface-container-low border border-outline-variant p-4 space-y-1.5">
                  <p className="font-label text-label-md text-on-surface-variant">Your Answer</p>
                  <p className="font-body text-body-md text-on-surface">
                    {typedAnswer.trim() || 'No answer typed — compare with the reference recall.'}
                  </p>
                </div>
                <div className="rounded-md bg-surface-variant/60 border border-primary/25 p-4 space-y-1.5">
                  <p className="font-label text-label-md text-primary">Actual Answer</p>
                  <p className="font-body text-body-md text-on-surface">{current.back}</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-label text-label-md text-on-surface">
                  Rate recall &amp; schedule next revision
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <Button variant="secondary" onClick={() => handleRate('again')}>
                    Again · 1 min
                  </Button>
                  <Button variant="amber" onClick={() => handleRate('hard')}>
                    Hard · ~1.2×
                  </Button>
                  <Button variant="primary" onClick={() => handleRate('good')}>
                    Good · next interval
                  </Button>
                  <Button variant="secondary" onClick={() => handleRate('easy')}>
                    Easy · 4+ days
                  </Button>
                </div>
              </div>
            </Card>
          ) : null}
        </div>
      )}
    </FocusShell>
  );
}
