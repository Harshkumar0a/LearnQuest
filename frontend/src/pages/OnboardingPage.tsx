import { Check, Clock, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input } from '@/components/ui';
import { useLearnQuestStore } from '@/context/LearnQuestStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';

const GOAL_OPTIONS = [30, 45, 60, 90, 120];
const FOCUS_AREAS = [
  'Distributed Systems',
  'Operating Systems',
  'Data Structures & Algorithms',
  'Computer Networks',
  'Database Internals',
  'Mathematics & Logic',
];

export function OnboardingPage() {
  useDocumentTitle('Profile Onboarding');
  const navigate = useNavigate();
  const { state, playUiSound, awardXp } = useLearnQuestStore();

  const [goalMinutes, setGoalMinutes] = useState(state.dailyGoalMinutes || 60);
  const [selectedAreas, setSelectedAreas] = useState<string[]>(['Distributed Systems', 'Data Structures & Algorithms']);
  const [examTarget, setExamTarget] = useState('Semester Finals');

  const toggleArea = (area: string) => {
    setSelectedAreas((prev) =>
      prev.includes(area) ? prev.filter((item) => item !== area) : [...prev, area],
    );
    playUiSound('click');
  };

  const handleComplete = (event: FormEvent) => {
    event.preventDefault();
    awardXp('onboarding-complete', 'achievement', 50, 'Completed profile onboarding');
    playUiSound('achievement');
    navigate('/');
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div className="space-y-1.5">
        <Badge variant="amber">
          <Sparkles className="h-3.5 w-3.5" /> Step 1 of 1
        </Badge>
        <h1 className="font-display text-headline-lg text-on-surface">Personalize your quest</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Set your daily study pace and pick the subjects you want to focus on first.
        </p>
      </div>

      <form onSubmit={handleComplete} className="space-y-5">
        <div className="space-y-2">
          <p className="font-label text-label-lg text-on-surface inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-primary" /> Daily study goal
          </p>
          <div className="grid grid-cols-5 gap-2">
            {GOAL_OPTIONS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  setGoalMinutes(mins);
                  playUiSound('click');
                }}
                className={cn(
                  'h-11 rounded-DEFAULT border font-mono text-label-md transition-colors',
                  goalMinutes === mins
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-low text-on-surface border-outline-variant hover:border-primary',
                )}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="font-label text-label-lg text-on-surface">Focus subjects</p>
          <div className="flex flex-wrap gap-2">
            {FOCUS_AREAS.map((area) => {
              const active = selectedAreas.includes(area);
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => toggleArea(area)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-label text-label-md border transition-colors',
                    active
                      ? 'bg-surface-variant text-primary border-primary'
                      : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:border-primary/60',
                  )}
                >
                  {active ? <Check className="h-3.5 w-3.5" /> : null}
                  {area}
                </button>
              );
            })}
          </div>
        </div>

        <Input
          label="Primary exam or goal (optional)"
          value={examTarget}
          onChange={(e) => setExamTarget(e.target.value)}
          placeholder="e.g., Semester Finals, Technical Interviews"
        />

        <Button type="submit" size="lg" className="w-full">
          Launch my dashboard (+50 XP)
        </Button>
      </form>
    </Card>
  );
}
