import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Card } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AnalyticsPage() {
  useDocumentTitle('Analytics & Progress');
  const { state } = useLearnQuestStore();

  const subjectChartData = state.subjects.map((sub) => {
    const topics = state.topics.filter((t) => t.subjectId === sub.id);
    const completed = topics.filter((t) => t.completed).length;
    const progress = topics.length > 0 ? Math.round((completed / topics.length) * 100) : 0;
    return {
      name: sub.title.split(' ').slice(0, 2).join(' '),
      progress,
    };
  });

  const avgAccuracy =
    state.completedAttempts.length > 0
      ? Math.round(
          state.completedAttempts.reduce((sum, a) => sum + a.accuracyPercent, 0) /
            state.completedAttempts.length,
        )
      : 0;

  return (
    <div className="space-y-gutter-lg">
      <div>
        <h2 className="font-display text-headline-md text-on-surface">Analytics &amp; Progress</h2>
        <p className="font-body text-body-md text-on-surface-variant">
          Study time, subject mastery, test history, and estimated performance indicators.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="sm">
          <p className="font-label text-label-md text-on-surface-variant">Total XP</p>
          <p className="font-mono text-headline-md text-primary mt-1">{state.xp.toLocaleString()}</p>
        </Card>
        <Card padding="sm">
          <p className="font-label text-label-md text-on-surface-variant">Tests Completed</p>
          <p className="font-mono text-headline-md text-on-surface mt-1">
            {state.completedAttempts.length}
          </p>
        </Card>
        <Card padding="sm">
          <p className="font-label text-label-md text-on-surface-variant">Avg Test Accuracy</p>
          <p className="font-mono text-headline-md text-success mt-1">{avgAccuracy}%</p>
        </Card>
        <Card padding="sm">
          <p className="font-label text-label-md text-on-surface-variant">Flashcard Reviews</p>
          <p className="font-mono text-headline-md text-on-surface mt-1">
            {state.flashcardReviews.length}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <Card className="space-y-4">
          <h3 className="font-display text-title-lg text-on-surface">Weekly Study Time (mins)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={state.studyLog}>
                <CartesianGrid strokeDasharray="3 3" stroke="#BDC9C6" opacity={0.4} />
                <XAxis dataKey="day" stroke="#6E7977" fontSize={12} />
                <YAxis stroke="#6E7977" fontSize={12} />
                <Tooltip />
                <Bar dataKey="minutes" fill="#005C55" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="space-y-4">
          <h3 className="font-display text-title-lg text-on-surface">Subject Completion (%)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#BDC9C6" opacity={0.4} />
                <XAxis dataKey="name" stroke="#6E7977" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#6E7977" fontSize={12} />
                <Tooltip />
                <Bar dataKey="progress" fill="#FE932C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-title-lg text-on-surface">Recent Test History</h3>
          <Badge variant="amber">Estimated indicators</Badge>
        </div>
        {state.completedAttempts.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant">
            No completed tests recorded yet. Finish a test sprint to see accuracy and confidence trends.
          </p>
        ) : (
          <div className="divide-y divide-outline-variant/70">
            {state.completedAttempts.map((att) => (
              <div key={att.attemptId} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-label text-label-lg text-on-surface">{att.config.title}</p>
                  <p className="font-body text-label-md text-on-surface-variant">
                    Score {att.score}/{att.totalMarks} · {att.correctCount} correct · {att.wrongCount} wrong
                  </p>
                </div>
                <Badge variant="success">{att.accuracyPercent}% accuracy</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
