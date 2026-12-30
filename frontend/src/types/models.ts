export interface UserProfile {
  id: string;
  fullName: string;
  firstName: string;
  email: string;
  title: string;
  initials: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  streakDays: number;
  dailyGoalMinutes: number;
  dailyCompletedMinutes: number;
  weeklyActivity: boolean[]; // Mon..Sun
}

export interface Subject {
  id: string;
  title: string;
  description: string;
  category: string;
  completedModules: number;
  totalModules: number;
  progressPercent: number;
  xpEarned: number;
  accentColor: string;
  lastStudiedLabel: string;
}

export interface ModuleItem {
  id: string;
  subjectId: string;
  title: string;
  order: number;
  topicCount: number;
  completedTopics: number;
  estimatedMinutes: number;
}

export interface TopicItem {
  id: string;
  moduleId: string;
  subjectId: string;
  title: string;
  summary: string;
  readTimeMinutes: number;
  masteryPercent: number;
  completed: boolean;
}

export interface McqOption {
  id: string;
  label: string;
  text: string;
}

export interface McqQuestion {
  id: string;
  subjectId: string;
  topicTitle: string;
  prompt: string;
  options: McqOption[];
  correctOptionId: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface FlashcardItem {
  id: string;
  deckId: string;
  deckTitle: string;
  topicRef: string;
  prompt: string;
  answer: string;
  masteryScore: number;
  nextReviewLabel: string;
}

export interface NoteDraft {
  id: string;
  title: string;
  subjectTitle: string;
  updatedAtLabel: string;
  pageCount: number;
  status: 'mock-ready' | 'draft';
  previewLines: string[];
}

export interface AchievementBadge {
  id: string;
  label: string;
  description: string;
  iconName: 'award' | 'badge-check' | 'sparkles' | 'flame';
  unlocked: boolean;
}

export interface ActivityItem {
  id: string;
  title: string;
  meta: string;
  xpGain: number;
}
