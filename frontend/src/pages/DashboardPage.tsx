import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Flame,
  Plus,
  Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, EmptyState, ProgressBar } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';

const weekdayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const { state } = useLearnQuestStore();

  const xp = user?.xp ?? state.xp;
  const level = Math.max(1, user?.level ?? Math.floor(xp / 300) + 1);
  const nextLevelXp = level * 300;
  const currentLevelBase = (level - 1) * 300;
  const levelProgress = Math.max(0, xp - currentLevelBase);
  const remainingXp = Math.max(0, nextLevelXp - xp);
  const streakDays = user?.streakDays ?? state.streakDays;
  const dailyGoalMinutes = user?.dailyGoalMinutes ?? state.dailyGoalMinutes;
  const dailyCompletedMinutes = state.dailyCompletedMinutes;
  const goalRemaining = Math.max(0, dailyGoalMinutes - dailyCompletedMinutes);
  const firstName = user?.firstName || user?.fullName?.split(/\s+/)[0] || 'Learner';

  const continueTopic = state.topics.find((t) => !t.completed) ?? state.topics[0] ?? null;
  const recentAttempts = state.completedAttempts.slice(0, 3);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
      className="space-y-gutter-lg"
    >
      {/* Hero Banner */}
      <Card variant="hero" padding="lg" className="relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="font-label text-label-md text-on-primary-container">
              Level {level} · {user?.title || 'Student'}
            </p>
            <h2 className="font-display text-display-lg-mobile sm:text-headline-lg text-on-primary">
              Welcome back, {firstName}
            </h2>
            <p className="font-body text-body-md text-on-primary/85 leading-relaxed">
              {state.subjects.length === 0
                ? 'Start by creating your first subject or importing your syllabus to begin earning XP.'
                : `You are ${remainingXp.toLocaleString()} XP away from Level ${level + 1}. Keep learning to grow your ${streakDays}-day streak.`}
            </p>
          </div>

          <div className="w-full lg:w-[320px] rounded-md bg-white/10 border border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-label-md">
              <span className="font-label text-on-primary/85">XP to Level {level + 1}</span>
              <span className="font-mono font-bold text-on-primary">
                {levelProgress.toLocaleString()} / 300
              </span>
            </div>
            <ProgressBar
              value={levelProgress}
              max={300}
              variant="amber"
              size="sm"
              trackClassName="bg-white/20"
              label="XP progress toward next level"
            />
            <div className="flex items-center justify-between gap-2 text-label-md">
              <span className="font-body text-on-primary/80">Total: {xp.toLocaleString()} XP</span>
              <Link
                to={state.subjects.length === 0 ? '/subjects' : '/practice'}
                className="inline-flex items-center gap-1 font-label text-on-primary hover:underline"
              >
                {state.subjects.length === 0 ? 'Add subject' : 'Start practice'}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </Card>

      {/* Top 3 Stat Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        {/* Daily Study Goal */}
        <Card className="flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-title-md text-on-surface">Daily Study Goal</h3>
              <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                {dailyCompletedMinutes} of {dailyGoalMinutes} mins completed
              </p>
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-DEFAULT bg-surface-variant/70 text-primary shrink-0">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-2">
            <ProgressBar
              value={dailyCompletedMinutes}
              max={dailyGoalMinutes}
              size="sm"
              label="Daily study goal progress"
            />
            <p className="font-body text-label-md text-on-surface-variant">
              {goalRemaining > 0
                ? `${goalRemaining} mins remaining today`
                : 'Daily goal reached!'}
            </p>
          </div>
        </Card>

        {/* Learning Streak */}
        <Card className="flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-title-md text-on-surface">Learning Streak</h3>
              <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                {streakDays} consecutive {streakDays === 1 ? 'day' : 'days'}
              </p>
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-DEFAULT bg-secondary-container/20 text-secondary shrink-0">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {weekdayLabels.map((day, index) => {
              const active = (state.studyLog[index]?.minutes ?? 0) > 0;
              return (
                <span
                  key={`${day}-${index}`}
                  className={cn(
                    'h-8 rounded-full flex items-center justify-center font-label text-label-md transition-colors',
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container text-on-surface-variant',
                  )}
                >
                  {day}
                </span>
              );
            })}
          </div>
        </Card>

        {/* Continue Learning */}
        <Card className="flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-label text-label-md text-primary">Continue learning</p>
              <h3 className="font-display text-title-md text-on-surface mt-1">
                {continueTopic ? continueTopic.title : 'No topics yet'}
              </h3>
            </div>
            <BookOpen className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          </div>
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-outline-variant/60">
            <span className="font-body text-label-md text-on-surface-variant">
              {continueTopic
                ? continueTopic.completed
                  ? 'Completed'
                  : 'In progress'
                : 'Create a subject to begin'}
            </span>
            <Link to={continueTopic ? `/topics/${continueTopic.id}` : '/subjects'}>
              <Button size="sm">{continueTopic ? 'Resume topic' : 'Add subject'}</Button>
            </Link>
          </div>
        </Card>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg items-start">
        {/* Subject Progress */}
        <Card className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-display text-headline-md text-on-surface">Subject Progress</h3>
            <Link
              to="/subjects"
              className="font-label text-label-lg text-primary hover:underline whitespace-nowrap"
            >
              View all subjects
            </Link>
          </div>

          {state.subjects.length === 0 ? (
            <EmptyState
              icon={<Plus className="h-5 w-5" />}
              title="Your workspace is empty"
              description="Create your first subject or paste a syllabus to build your own private study hierarchy."
              action={
                <div className="flex flex-wrap gap-2 justify-center">
                  <Link to="/subjects">
                    <Button size="sm">Create subject</Button>
                  </Link>
                  <Link to="/syllabus-import">
                    <Button size="sm" variant="secondary">Import syllabus</Button>
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="space-y-3.5">
              {state.subjects.map((subject) => {
                const subModules = state.modules.filter((m) => m.subjectId === subject.id);
                const subTopics = state.topics.filter((t) => t.subjectId === subject.id);
                const completedTopics = subTopics.filter((t) => t.completed).length;
                const progress = subTopics.length > 0 ? Math.round((completedTopics / subTopics.length) * 100) : 0;

                return (
                  <Link
                    key={subject.id}
                    to={`/subjects/${subject.id}`}
                    className="block rounded-md bg-surface-container-low border border-outline-variant p-4 hover:border-primary transition-colors duration-state-change"
                  >
                    <div className="flex items-center justify-between gap-3 mb-2.5">
                      <h4 className="font-display text-title-md text-on-surface">{subject.title}</h4>
                      <span className="font-mono text-label-lg text-primary font-bold">
                        {progress}%
                      </span>
                    </div>
                    <ProgressBar value={progress} size="sm" label={`${subject.title} progress`} />
                    <div className="flex items-center justify-between gap-3 mt-2.5 text-label-md text-on-surface-variant">
                      <span>{subModules.length} module(s)</span>
                      <span>
                        {completedTopics} of {subTopics.length} topics completed
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right Column: Achievements + Recent Activity */}
        <div className="space-y-gutter-lg">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-title-lg text-on-surface">Achievements</h3>
              <Badge variant="primary">{state.unlockedBadges.length}</Badge>
            </div>
            {state.unlockedBadges.length === 0 ? (
              <div className="flex flex-col items-center text-center py-4 gap-2 text-on-surface-variant">
                <Trophy className="h-6 w-6 opacity-50" />
                <p className="font-body text-label-md">
                  Complete topics, quizzes, and streaks to unlock badges.
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {state.unlockedBadges.map((badgeId) => (
                  <Badge key={badgeId} variant="amber">
                    <Award className="h-3.5 w-3.5" /> {badgeId}
                  </Badge>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-4">
            <h3 className="font-display text-title-lg text-on-surface">Recent Activity</h3>
            {state.xpTransactions.length === 0 && recentAttempts.length === 0 ? (
              <p className="font-body text-label-md text-on-surface-variant">
                No activity recorded yet. Start studying to track progress here.
              </p>
            ) : (
              <ul className="divide-y divide-outline-variant/70">
                {state.xpTransactions.slice(0, 4).map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-on-surface truncate">
                        {item.description}
                      </p>
                      <p className="font-body text-label-md text-on-surface-variant">{item.source}</p>
                    </div>
                    <span className="font-mono text-label-md text-success whitespace-nowrap shrink-0">
                      +{item.amount} XP
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
