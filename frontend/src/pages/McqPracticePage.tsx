import { Clock, Flag, PenTool, Settings2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DigitalScratchpad } from '@/components/common/DigitalScratchpad';
import { FocusShell } from '@/components/layout';
import { Badge, Button, Card } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function McqPracticePage() {
  useDocumentTitle('MCQ Practice');
  const navigate = useNavigate();
  const { state, startTest, updateAttemptState, submitActiveAttempt, playUiSound } = useLearnQuestStore();
  const [scratchpadOpen, setScratchpadOpen] = useState(false);

  // Auto-start a quick sample sprint if user visits /practice with no active attempt
  useEffect(() => {
    if (!state.activeAttempt && state.mcqs.length > 0) {
      startTest({
        id: 'quick-practice',
        title: 'Quick Practice Sprint',
        scopeType: 'syllabus',
        testViewType: 'single',
        questionCount: state.mcqs.length,
        durationMinutes: Math.max(5, state.mcqs.length * 2),
        positiveMarks: 4,
        negativeMarks: 1,
        shuffleQuestions: true,
        shuffleOptions: false,
        scratchpadEnabled: false,
      });
    }
  }, [startTest, state.activeAttempt, state.mcqs.length]);

  const attempt = state.activeAttempt;

  // Countdown timer
  useEffect(() => {
    if (!attempt) return;
    const interval = window.setInterval(() => {
      if (attempt.remainingSeconds <= 1) {
        window.clearInterval(interval);
        const done = submitActiveAttempt();
        if (done) navigate(`/tests/${done.attemptId}/results`);
      } else {
        updateAttemptState({ remainingSeconds: attempt.remainingSeconds - 1 });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [attempt, navigate, submitActiveAttempt, updateAttemptState]);

  if (!attempt) {
    return (
      <FocusShell subtitle="MCQ Engine" title="No questions available" backTo="/">
        <Card className="text-center py-12 space-y-4">
          <p className="font-body text-body-md text-on-surface-variant">
            Import MCQs in Content Management to start a test.
          </p>
          <Link to="/content">
            <Button>Go to Content Management</Button>
          </Link>
        </Card>
      </FocusShell>
    );
  }

  const { config, questions, answers, marked, currentIndex, remainingSeconds } = attempt;
  const current = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;

  const selectOption = (questionId: string, label: 'A' | 'B' | 'C' | 'D') => {
    updateAttemptState({ answers: { ...answers, [questionId]: label } });
    playUiSound('click');
  };

  const clearResponse = (questionId: string) => {
    const next = { ...answers };
    delete next[questionId];
    updateAttemptState({ answers: next });
  };

  const toggleMark = (questionId: string) => {
    updateAttemptState({ marked: { ...marked, [questionId]: !marked[questionId] } });
  };

  const handleSubmit = () => {
    if (!window.confirm(`Submit test now? You have answered ${answeredCount} of ${questions.length} question(s).`)) {
      return;
    }
    const done = submitActiveAttempt();
    playUiSound('achievement');
    if (done) navigate(`/tests/${done.attemptId}/results`);
  };

  return (
    <FocusShell
      subtitle={`${config.scopeType.toUpperCase()} · +${config.positiveMarks} / −${config.negativeMarks}`}
      title={config.title}
      backTo="/"
      utilitySlot={
        <div className="flex items-center gap-2">
          <Badge variant={remainingSeconds < 60 ? 'error' : 'neutral'}>
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono">{formatTimer(remainingSeconds)}</span>
          </Badge>
          <Button
            size="sm"
            variant={scratchpadOpen ? 'primary' : 'secondary'}
            leftIcon={<PenTool className="h-3.5 w-3.5" />}
            onClick={() => setScratchpadOpen((prev) => !prev)}
          >
            <span className="hidden sm:inline">Scratchpad</span>
          </Button>
          <Link to="/tests/setup" className="hidden md:inline-flex">
            <Button size="icon" variant="ghost" title="Test setup">
              <Settings2 className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-gutter-md">
        {scratchpadOpen ? <DigitalScratchpad onClose={() => setScratchpadOpen(false)} /> : null}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-gutter-lg items-start">
          {/* Questions Area */}
          <div className="lg:col-span-3 space-y-gutter-md">
            {config.testViewType === 'all' ? (
              questions.map((q, idx) => (
                <Card key={q.id} className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-label-md text-primary">Question {idx + 1}</span>
                    <Button
                      size="sm"
                      variant={marked[q.id] ? 'amber' : 'ghost'}
                      leftIcon={<Flag className="h-3.5 w-3.5" />}
                      onClick={() => toggleMark(q.id)}
                    >
                      {marked[q.id] ? 'Marked' : 'Mark'}
                    </Button>
                  </div>
                  <h2 className="font-display text-title-lg text-on-surface">{q.question}</h2>
                  <div className="space-y-2.5">
                    {q.options.map((opt) => {
                      const selected = answers[q.id] === opt.label;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => selectOption(q.id, opt.label)}
                          className={cn(
                            'w-full text-left rounded-md border p-3.5 flex items-start gap-3 transition-colors',
                            selected
                              ? 'border-primary bg-surface-variant/60 ring-1 ring-primary'
                              : 'border-outline-variant bg-surface-container-low hover:border-primary/60',
                          )}
                        >
                          <span
                            className={cn(
                              'h-7 w-7 rounded-full flex items-center justify-center font-mono text-label-md shrink-0',
                              selected ? 'bg-primary text-on-primary' : 'bg-surface-container-highest',
                            )}
                          >
                            {opt.label}
                          </span>
                          <span className="font-body text-body-md text-on-surface">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </Card>
              ))
            ) : current ? (
              <Card className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-label-md text-primary">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <Button
                    size="sm"
                    variant={marked[current.id] ? 'amber' : 'secondary'}
                    leftIcon={<Flag className="h-3.5 w-3.5" />}
                    onClick={() => toggleMark(current.id)}
                  >
                    {marked[current.id] ? 'Marked for review' : 'Mark for review'}
                  </Button>
                </div>

                <h2 className="font-display text-headline-md text-on-surface leading-snug">
                  {current.question}
                </h2>

                <div className="space-y-3">
                  {current.options.map((opt) => {
                    const selected = answers[current.id] === opt.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => selectOption(current.id, opt.label)}
                        className={cn(
                          'w-full text-left rounded-md border p-4 flex items-start gap-3.5 transition-all',
                          selected
                            ? 'border-primary bg-surface-variant/60 ring-1 ring-primary'
                            : 'border-outline-variant bg-surface-container-low hover:border-primary/60',
                        )}
                      >
                        <span
                          className={cn(
                            'h-7 w-7 rounded-full flex items-center justify-center font-mono text-label-md shrink-0',
                            selected ? 'bg-primary text-on-primary' : 'bg-surface-container-highest',
                          )}
                        >
                          {opt.label}
                        </span>
                        <span className="font-body text-body-md text-on-surface leading-relaxed">
                          {opt.text}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-outline-variant/60">
                  <Button variant="secondary" onClick={() => clearResponse(current.id)}>
                    Clear response
                  </Button>
                  <div className="flex items-center gap-2.5">
                    <Button
                      variant="secondary"
                      disabled={currentIndex === 0}
                      onClick={() => updateAttemptState({ currentIndex: Math.max(0, currentIndex - 1) })}
                    >
                      Previous
                    </Button>
                    <Button
                      onClick={() => {
                        if (currentIndex < questions.length - 1) {
                          updateAttemptState({ currentIndex: currentIndex + 1 });
                        } else {
                          handleSubmit();
                        }
                      }}
                    >
                      {currentIndex < questions.length - 1 ? 'Save & next' : 'Finish & submit'}
                    </Button>
                  </div>
                </div>
              </Card>
            ) : null}
          </div>

          {/* Question Palette */}
          <Card className="space-y-4 lg:sticky lg:top-20">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-title-md text-on-surface">Question Palette</h3>
              <span className="font-mono text-label-md text-on-surface-variant">
                {answeredCount}/{questions.length}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isAnswered = Boolean(answers[q.id]);
                const isMarked = Boolean(marked[q.id]);
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => updateAttemptState({ currentIndex: idx })}
                    className={cn(
                      'h-9 rounded-sm font-mono text-label-md border transition-colors',
                      isMarked
                        ? 'bg-secondary-container text-on-secondary-container border-secondary-container'
                        : isAnswered
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-container-low text-on-surface-variant border-outline-variant',
                      isCurrent ? 'ring-2 ring-primary ring-offset-1 ring-offset-surface' : '',
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-3 text-[12px] text-on-surface-variant font-body">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Answered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-secondary-container" /> Marked
              </span>
            </div>
            <Button className="w-full" onClick={handleSubmit}>
              Finish &amp; submit test
            </Button>
          </Card>
        </div>
      </div>
    </FocusShell>
  );
}
