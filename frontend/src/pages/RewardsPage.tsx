import { Award, BadgeCheck, Flame, Sparkles, Trophy, Zap } from 'lucide-react';
import { Badge, Card, ProgressBar } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const BADGE_CATALOG = [
  { id: 'streak-14', title: '14d Streak', desc: 'Studied for 14 consecutive days.', icon: Flame },
  { id: 'quiz-90', title: '90% Quiz', desc: 'Scored 90% or above on a practice sprint.', icon: BadgeCheck },
  { id: 'note-crafter', title: 'Note Crafter', desc: 'Organized structured study notes.', icon: Sparkles },
  { id: 'syllabus-builder', title: 'Architect', desc: 'Imported or created a full syllabus hierarchy.', icon: Award },
];

export function RewardsPage() {
  useDocumentTitle('Gamification & Rewards');
  const { state } = useLearnQuestStore();
  const level = Math.max(1, Math.floor(state.xp / 300) + 1);
  const currentLevelBase = (level - 1) * 300;
  const levelProgress = state.xp - currentLevelBase;

  return (
    <div className="space-y-gutter-lg">
      <Card variant="hero" padding="lg" className="flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-on-primary-container font-label text-label-md">
            <Trophy className="h-4 w-4" /> Level {level}
          </div>
          <h2 className="font-display text-headline-lg text-on-primary">
            {state.xp.toLocaleString()} Total XP
          </h2>
          <p className="font-body text-body-md text-on-primary/85">
            {300 - levelProgress} XP needed to reach Level {level + 1} · {state.streakDays}-day streak active
          </p>
        </div>
        <div className="w-full sm:w-72 space-y-2">
          <ProgressBar value={levelProgress} max={300} variant="amber" size="sm" trackClassName="bg-white/20" />
          <p className="font-mono text-label-md text-on-primary text-right">
            {levelProgress} / 300 XP
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {BADGE_CATALOG.map(({ id, title, desc, icon: Icon }) => {
          const unlocked = state.unlockedBadges.includes(id);
          return (
            <Card key={id} variant={unlocked ? 'elevated' : 'tonal'} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span
                  className={`h-10 w-10 rounded-DEFAULT flex items-center justify-center ${
                    unlocked ? 'bg-secondary-container/20 text-secondary' : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <Badge variant={unlocked ? 'success' : 'neutral'}>{unlocked ? 'Unlocked' : 'Locked'}</Badge>
              </div>
              <h3 className="font-display text-title-md text-on-surface">{title}</h3>
              <p className="font-body text-label-md text-on-surface-variant">{desc}</p>
            </Card>
          );
        })}
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-title-lg text-on-surface">XP Ledger (Duplicate-Protected)</h3>
          <Zap className="h-4 w-4 text-primary" />
        </div>
        <ul className="divide-y divide-outline-variant/70">
          {state.xpTransactions.map((tx) => (
            <li key={tx.id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-label text-label-lg text-on-surface">{tx.description}</p>
                <p className="font-mono text-[12px] text-on-surface-variant">{tx.source}</p>
              </div>
              <span className="font-mono text-label-lg text-success">+{tx.amount} XP</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
