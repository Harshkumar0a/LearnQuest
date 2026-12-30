import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FocusShell } from '@/components/layout';
import { Badge, Button, Card, ProgressBar } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function FlashcardsPage() {
  useDocumentTitle('Flashcard Revision');
  const { state, reviewFlashcard, playUiSound } = useLearnQuestStore();
  const [index, setIndex] = useState(0);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [revealed, setRevealed] = useState(false);

  const cards = state.flashcards;
  const current = cards[index % Math.max(1, cards.length)];
  const reviewedTotal = state.flashcardReviews.length;
  const positiveReviews = state.flashcardReviews.filter((r) => r.rating === 'good' || r.rating === 'easy').length;
  const scorePercent = reviewedTotal > 0 ? Math.round((positiveReviews / reviewedTotal) * 100) : 0;

  const handleRate = (rating: 'again' | 'hard' | 'good' | 'easy') => {
    if (!current) return;
    reviewFlashcard(current.id, typedAnswer, rating);
    playUiSound(rating === 'again' ? 'wrong' : 'correct');
    setTypedAnswer('');
    setRevealed(false);
    setIndex((prev) => (prev + 1) % cards.length);
  };

  return (
    <FocusShell
      subtitle="Spaced Repetition · Active Recall"
      title="Flashcard Revision"
      backTo="/"
      utilitySlot={
        <div className="hidden sm:flex items-center gap-2">
          <Badge variant="success">Score: {scorePercent}%</Badge>
          <Badge variant="neutral">
            <span className="font-mono">
              Card {cards.length ? (index % cards.length) + 1 : 0} / {cards.length}
            </span>
          </Badge>
        </div>
      }
    >
      {!current ? (
        <Card className="text-center py-12 space-y-4">
          <p className="font-body text-body-md text-on-surface-variant">
            No flashcards yet. Import cards via TXT, CSV, or JSON in Content Management.
          </p>
          <Link to="/content">
            <Button>Import flashcards</Button>
          </Link>
        </Card>
      ) : (
        <div className="max-w-3xl mx-auto space-y-gutter-md">
          <ProgressBar
            value={(index % cards.length) + 1}
            max={cards.length}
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
                {reviewedTotal} total review(s) logged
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
