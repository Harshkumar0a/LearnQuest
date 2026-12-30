import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, Card, EmptyState, ProgressBar } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';

export function TestResultsPage() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { state, startTest } = useLearnQuestStore();
  useDocumentTitle('Test Results');

  const attempt =
    state.completedAttempts.find((a) => a.attemptId === testId) ?? state.completedAttempts[0];

  if (!attempt) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-6 w-6" />}
        title="No completed tests yet"
        description="Complete a practice sprint or mock exam to view your detailed scorecard and retest options."
        action={
          <Link to="/tests/setup">
            <Button>Configure a test</Button>
          </Link>
        }
      />
    );
  }

  const wrongQuestions = attempt.questions.filter(
    (q) => attempt.answers[q.id] && attempt.answers[q.id] !== q.correctLabel,
  );
  const skippedQuestions = attempt.questions.filter((q) => !attempt.answers[q.id]);

  const handleRetest = (mode: 'wrong' | 'skipped' | 'all') => {
    const pool =
      mode === 'wrong' ? wrongQuestions : mode === 'skipped' ? skippedQuestions : attempt.questions;
    if (pool.length === 0) return;
    const next = startTest(
      {
        ...attempt.config,
        id: `retest-${Date.now()}`,
        title: `${attempt.config.title} (${mode === 'all' ? 'Retest' : `Retest ${mode}`})`,
        scopeType: 'retest',
        questionCount: pool.length,
        durationMinutes: Math.max(3, pool.length * 2),
      },
      pool,
    );
    if (next) navigate('/practice');
  };

  // Module-wise breakdown
  const moduleStats = new Map<string, { title: string; wrong: number; total: number }>();
  attempt.questions.forEach((q) => {
    const mod = state.modules.find((m) => m.id === q.moduleId);
    const key = mod?.id ?? 'unassigned';
    const current = moduleStats.get(key) ?? { title: mod?.title ?? 'General', wrong: 0, total: 0 };
    current.total++;
    if (attempt.answers[q.id] && attempt.answers[q.id] !== q.correctLabel) current.wrong++;
    moduleStats.set(key, current);
  });

  return (
    <div className="space-y-gutter-lg">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="success">Submitted</Badge>
          <h2 className="font-display text-headline-lg text-on-surface mt-1">{attempt.config.title}</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Time spent: {Math.floor(attempt.timeSpentSeconds / 60)}m {attempt.timeSpentSeconds % 60}s ·
            Negative marks deducted: −{attempt.negativeDeducted}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {wrongQuestions.length > 0 ? (
            <Button variant="amber" onClick={() => handleRetest('wrong')} leftIcon={<RotateCcw className="h-4 w-4" />}>
              Retest wrong ({wrongQuestions.length})
            </Button>
          ) : null}
          {skippedQuestions.length > 0 ? (
            <Button variant="secondary" onClick={() => handleRetest('skipped')}>
              Retest skipped ({skippedQuestions.length})
            </Button>
          ) : null}
          <Button onClick={() => handleRetest('all')}>Retest complete test</Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card padding="sm">
          <p className="font-label text-label-md text-on-surface-variant">Score</p>
          <p className="font-mono text-headline-md text-primary mt-1">
            {attempt.score} / {attempt.totalMarks}
          </p>
        </Card>
        <Card padding="sm">
          <p className="font-label text-label-md text-on-surface-variant">Accuracy</p>
          <p className="font-mono text-headline-md text-on-surface mt-1">{attempt.accuracyPercent}%</p>
        </Card>
        <Card padding="sm">
          <p className="font-label text-label-md text-on-surface-variant">Correct</p>
          <p className="font-mono text-headline-md text-success mt-1">{attempt.correctCount}</p>
        </Card>
        <Card padding="sm">
          <p className="font-label text-label-md text-on-surface-variant">Wrong</p>
          <p className="font-mono text-headline-md text-error mt-1">{attempt.wrongCount}</p>
        </Card>
        <Card padding="sm">
          <p className="font-label text-label-md text-on-surface-variant">Skipped</p>
          <p className="font-mono text-headline-md text-on-surface-variant mt-1">{attempt.skippedCount}</p>
        </Card>
      </div>

      {/* Syllabus Confidence Estimate */}
      <Card variant="tonal" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-title-md text-on-surface">
              Estimated Syllabus Confidence: {attempt.confidenceEstimatePercent}%
            </h3>
            <p className="font-body text-label-md text-on-surface-variant">
              Estimated learning-performance indicator based on this attempt&apos;s accuracy and coverage — not guaranteed mastery.
            </p>
          </div>
          <Badge variant="amber">Estimate</Badge>
        </div>
        <ProgressBar value={attempt.confidenceEstimatePercent} size="sm" />
      </Card>

      {/* Module Breakdown */}
      <Card className="space-y-3">
        <h3 className="font-display text-title-lg text-on-surface">Module-wise Incorrect Breakdown</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from(moduleStats.values()).map((mod) => (
            <div key={mod.title} className="rounded-md bg-surface-container-low border border-outline-variant p-3.5">
              <p className="font-label text-label-lg text-on-surface truncate">{mod.title}</p>
              <p className="font-mono text-label-md text-on-surface-variant mt-1">
                {mod.wrong} incorrect out of {mod.total} Q(s)
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* View Answers */}
      <div className="space-y-3">
        <h3 className="font-display text-headline-md text-on-surface">View Answers</h3>
        {attempt.questions.map((q, idx) => {
          const selected = attempt.answers[q.id];
          const isCorrect = selected === q.correctLabel;
          const isSkipped = !selected;
          return (
            <Card key={q.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-label-md text-primary">Q{idx + 1}</span>
                {isSkipped ? (
                  <Badge variant="neutral">Skipped</Badge>
                ) : isCorrect ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                  </Badge>
                ) : (
                  <Badge variant="error">
                    <XCircle className="h-3.5 w-3.5" /> Incorrect
                  </Badge>
                )}
              </div>
              <p className="font-display text-title-md text-on-surface">{q.question}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-body-md">
                {q.options.map((opt) => (
                  <div
                    key={opt.label}
                    className={cn(
                      'rounded-sm border px-3 py-2',
                      opt.label === q.correctLabel
                        ? 'border-success bg-success/10'
                        : opt.label === selected
                          ? 'border-error bg-error-container/50'
                          : 'border-outline-variant bg-surface-container-low',
                    )}
                  >
                    <span className="font-mono font-bold mr-2">{opt.label}.</span>
                    {opt.text}
                  </div>
                ))}
              </div>
              {q.explanation ? (
                <p className="font-body text-label-md text-on-surface-variant bg-surface-variant/40 rounded-sm p-3">
                  <strong className="text-on-surface">Explanation:</strong> {q.explanation}
                </p>
              ) : null}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
