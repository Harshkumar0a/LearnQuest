import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Clock,
  Flame,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, ProgressBar, Skeleton } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';
import { learningService, type DashboardSummary } from '@/services';

const weekdayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const badgeIconMap = {
  award: Award,
  'badge-check': BadgeCheck,
  sparkles: Sparkles,
  flame: Flame,
} as const;

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    let active = true;
    learningService.getDashboardSummary().then((data) => {
      if (active) setSummary(data);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!summary) {
    return (
      <div className="space-y-gutter-lg">
        <Skeleton className="h-44 w-full rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          <Skeleton className="h-40 rounded-lg" />
          <Skeleton className="h-40 rounded-lg" />
          <Skeleton className="h-40 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
          <Skeleton className="h-80 lg:col-span-2 rounded-lg" />
          <Skeleton className="h-80 rounded-lg" />
        </div>
      </div>
    );
  }

  const { user, subjects, achievements, recentActivity, continueTopic } = summary;
  const remainingXp = Math.max(0, user.nextLevelXp - user.xp);
  const goalRemaining = Math.max(0, user.dailyGoalMinutes - user.dailyCompletedMinutes);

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
              Level {user.level} · {user.title}
            </p>
            <h2 className="font-display text-display-lg-mobile sm:text-headline-lg text-on-primary">
              Welcome back, {user.firstName}
            </h2>
            <p className="font-body text-body-md text-on-primary/85 leading-relaxed">
              You are {remainingXp.toLocaleString()} XP away from Level {user.level + 1}. Complete
              today&apos;s Distributed Consensus review to keep your {user.streakDays}-day streak
              alive.
            </p>
          </div>

          <div className="w-full lg:w-[320px] rounded-md bg-white/10 border border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-label-md">
              <span className="font-label text-on-primary/85">XP to Level {user.level + 1}</span>
              <span className="font-mono font-bold text-on-primary">
                {user.xp.toLocaleString()} / {user.nextLevelXp.toLocaleString()}
              </span>
            </div>
            <ProgressBar
              value={user.xp}
              max={user.nextLevelXp}
              variant="amber"
              size="sm"
              trackClassName="bg-white/20"
              label="XP progress toward next level"
            />
            <div className="flex items-center justify-between gap-2 text-label-md">
              <span className="font-body text-on-primary/80">+{remainingXp} XP needed</span>
              <Link
                to="/practice"
                className="inline-flex items-center gap-1 font-label text-on-primary hover:underline"
              >
                Continue quest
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
                {user.dailyCompletedMinutes} of {user.dailyGoalMinutes} mins completed
              </p>
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-DEFAULT bg-surface-variant/70 text-primary shrink-0">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-2">
            <ProgressBar
              value={user.dailyCompletedMinutes}
              max={user.dailyGoalMinutes}
              size="sm"
              label="Daily study goal progress"
            />
            <p className="font-body text-label-md text-on-surface-variant">
              {goalRemaining > 0
                ? `${goalRemaining} mins remaining for +50 XP bonus`
                : 'Daily goal reached — +50 XP bonus unlocked'}
            </p>
          </div>
        </Card>

        {/* Learning Streak */}
        <Card className="flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-title-md text-on-surface">Learning Streak</h3>
              <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                {user.streakDays} consecutive days
              </p>
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-DEFAULT bg-secondary-container/20 text-secondary shrink-0">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {weekdayLabels.map((day, index) => {
              const active = user.weeklyActivity[index];
              const isToday = index === 5;
              return (
                <span
                  key={`${day}-${index}`}
                  className={cn(
                    'h-8 rounded-full flex items-center justify-center font-label text-label-md transition-colors',
                    isToday
                      ? 'bg-secondary-container text-on-secondary-container font-bold'
                      : active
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
                {continueTopic.title}
              </h3>
            </div>
            <PlayCircle className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          </div>
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-outline-variant/60">
            <span className="font-body text-label-md text-on-surface-variant">
              {continueTopic.masteryPercent}% module done
            </span>
            <Link to={`/topics/${continueTopic.id}`}>
              <Button size="sm">Resume topic</Button>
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

          <div className="space-y-3.5">
            {subjects.map((subject) => (
              <Link
                key={subject.id}
                to={`/subjects/${subject.id}`}
                className="block rounded-md bg-surface-container-low border border-outline-variant p-4 hover:border-primary transition-colors duration-state-change"
              >
                <div className="flex items-center justify-between gap-3 mb-2.5">
                  <h4 className="font-display text-title-md text-on-surface">{subject.title}</h4>
                  <span className="font-mono text-label-lg text-primary font-bold">
                    {subject.progressPercent}%
                  </span>
                </div>
                <ProgressBar
                  value={subject.progressPercent}
                  size="sm"
                  label={`${subject.title} progress`}
                />
                <div className="flex items-center justify-between gap-3 mt-2.5 text-label-md text-on-surface-variant">
                  <span>
                    {subject.completedModules} of {subject.totalModules} modules completed
                  </span>
                  <span className="font-mono">{subject.xpEarned.toLocaleString()} XP earned</span>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        {/* Right Column: Achievements + Recent Activity */}
        <div className="space-y-gutter-lg">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-title-lg text-on-surface">Achievements</h3>
              <Badge variant="primary">12</Badge>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {achievements.map((achievement) => {
                const Icon = badgeIconMap[achievement.iconName];
                return (
                  <Link
                    key={achievement.id}
                    to="/rewards"
                    className="rounded-md bg-surface-container-low border border-outline-variant p-3 flex flex-col items-center text-center gap-1.5 hover:border-primary transition-colors"
                  >
                    <span className="text-secondary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-label text-[12px] leading-tight text-on-surface">
                      {achievement.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card className="space-y-4">
            <h3 className="font-display text-title-lg text-on-surface">Recent Activity</h3>
            <ul className="divide-y divide-outline-variant/70">
              {recentActivity.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-label text-label-lg text-on-surface truncate">
                      {item.title}
                    </p>
                    <p className="font-body text-label-md text-on-surface-variant">{item.meta}</p>
                  </div>
                  <span className="font-mono text-label-md text-success whitespace-nowrap shrink-0">
                    +{item.xpGain} XP
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
