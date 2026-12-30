import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';
import { defaultSoundSettings, playSound, type SoundSettings } from '@/lib/sound';
import { normalizeQuestionHash, type ParsedSubject } from '@/lib/parsers';
import { supabaseDb } from '@/services/supabaseDb';

export interface LqSubject {
  id: string;
  title: string;
  description: string;
  category: string;
  accentColor: string;
}

export interface LqModule {
  id: string;
  subjectId: string;
  title: string;
  estimatedMinutes: number;
  order: number;
}

export interface LqTopicImage {
  id: string;
  title: string;
  dataUrlOrUrl: string;
  kind: 'note_image' | 'practice_image';
}

export interface LqTopic {
  id: string;
  subjectId: string;
  moduleId: string;
  title: string;
  summary: string;
  subtopics: string[];
  notesText: string;
  practiceText: string;
  youtubeUrls: string[];
  images: LqTopicImage[];
  readTimeMinutes: number;
  completed: boolean;
  order: number;
}

export interface LqMcq {
  id: string;
  subjectId: string;
  moduleId?: string;
  topicId?: string;
  question: string;
  options: { label: 'A' | 'B' | 'C' | 'D'; text: string }[];
  correctLabel: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface LqFlashcard {
  id: string;
  subjectId: string;
  topicId?: string;
  front: string;
  back: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: string;
}

export interface LqFlashcardReview {
  id: string;
  cardId: string;
  typedAnswer: string;
  rating: 'again' | 'hard' | 'good' | 'easy';
  scheduledDays: number;
  reviewedAt: string;
}

export interface LqTestConfig {
  id: string;
  title: string;
  scopeType: 'topic' | 'module' | 'syllabus' | 'custom' | 'retest';
  subjectId?: string;
  moduleId?: string;
  topicId?: string;
  testViewType: 'single' | 'all';
  questionCount: number;
  durationMinutes: number;
  positiveMarks: number;
  negativeMarks: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  scratchpadEnabled: boolean;
}

export interface LqSnapshotQuestion {
  id: string;
  mcqId: string;
  subjectId: string;
  moduleId?: string;
  topicId?: string;
  question: string;
  options: { label: 'A' | 'B' | 'C' | 'D'; text: string }[];
  correctLabel: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export interface LqActiveAttempt {
  attemptId: string;
  config: LqTestConfig;
  questions: LqSnapshotQuestion[];
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
  marked: Record<string, boolean>;
  remainingSeconds: number;
  currentIndex: number;
  startedAt: string;
}

export interface LqCompletedAttempt {
  attemptId: string;
  config: LqTestConfig;
  questions: LqSnapshotQuestion[];
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
  marked: Record<string, boolean>;
  totalMarks: number;
  score: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  negativeDeducted: number;
  accuracyPercent: number;
  confidenceEstimatePercent: number;
  timeSpentSeconds: number;
  submittedAt: string;
}

export interface LqXpTx {
  id: string;
  key: string;
  source: string;
  amount: number;
  description: string;
  createdAt: string;
}

export interface LqAiGeneration {
  id: string;
  topicId?: string;
  model: '@cf/black-forest-labs/flux-2-klein-4b';
  prompt: string;
  stylePreset: string;
  status: 'succeeded-mock' | 'blocked';
  estimatedNeurons: number;
  utcDay: string;
  createdAt: string;
  note: string;
}

interface LearnQuestState {
  subjects: LqSubject[];
  modules: LqModule[];
  topics: LqTopic[];
  mcqs: LqMcq[];
  flashcards: LqFlashcard[];
  flashcardReviews: LqFlashcardReview[];
  activeAttempt: LqActiveAttempt | null;
  completedAttempts: LqCompletedAttempt[];
  xp: number;
  streakDays: number;
  dailyGoalMinutes: number;
  dailyCompletedMinutes: number;
  xpTransactions: LqXpTx[];
  unlockedBadges: string[];
  soundSettings: SoundSettings;
  aiGenerations: LqAiGeneration[];
  aiGlobalUsedNeuronsToday: number;
  aiUtcDay: string;
  studyLog: { day: string; minutes: number }[];
}

const STORAGE_PREFIX = 'learnquest_state_v2_';
const AI_USER_DAILY_LIMIT = 10;
const AI_GLOBAL_DAILY_BUDGET_NEURONS = 8000;
const AI_ESTIMATED_NEURONS_PER_IMAGE = 160;

const todayUtc = () => new Date().toISOString().slice(0, 10);
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function createEmptyState(): LearnQuestState {
  return {
    subjects: [],
    modules: [],
    topics: [],
    mcqs: [],
    flashcards: [],
    flashcardReviews: [],
    activeAttempt: null,
    completedAttempts: [],
    xp: 0,
    streakDays: 0,
    dailyGoalMinutes: 60,
    dailyCompletedMinutes: 0,
    xpTransactions: [],
    unlockedBadges: [],
    soundSettings: defaultSoundSettings,
    aiGenerations: [],
    aiGlobalUsedNeuronsToday: 0,
    aiUtcDay: todayUtc(),
    studyLog: [
      { day: 'Mon', minutes: 0 },
      { day: 'Tue', minutes: 0 },
      { day: 'Wed', minutes: 0 },
      { day: 'Thu', minutes: 0 },
      { day: 'Fri', minutes: 0 },
      { day: 'Sat', minutes: 0 },
      { day: 'Sun', minutes: 0 },
    ],
  };
}

function getStorageKeyForUser(userId: string | null): string | null {
  if (!userId) return null;
  return `${STORAGE_PREFIX}${userId}`;
}

function loadUserState(userId: string | null): LearnQuestState {
  const key = getStorageKeyForUser(userId);
  if (!key) return createEmptyState();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw) as Partial<LearnQuestState>;
    const empty = createEmptyState();
    return {
      ...empty,
      ...parsed,
      soundSettings: { ...empty.soundSettings, ...(parsed.soundSettings ?? {}) },
    };
  } catch {
    return createEmptyState();
  }
}

interface StoreContextValue {
  state: LearnQuestState;
  dbError: string | null;
  clearDbError: () => void;
  refreshFromDatabase: () => Promise<void>;
  aiUserUsedToday: number;
  aiUserRemainingToday: number;
  aiGlobalRemainingNeurons: number;
  aiUserDailyLimit: number;
  aiGlobalDailyBudget: number;
  playUiSound: (effect: 'click' | 'correct' | 'wrong' | 'flip' | 'xp' | 'achievement' | 'levelup') => void;
  updateSoundSettings: (patch: Partial<SoundSettings>) => void;
  awardXp: (key: string, source: string, amount: number, description: string) => boolean;
  // Subject / Module / Topic CRUD
  addSubject: (subject: Omit<LqSubject, 'id'>) => LqSubject;
  updateSubject: (id: string, patch: Partial<LqSubject>) => void;
  deleteSubject: (id: string) => void;
  addModule: (subjectId: string, title: string, estimatedMinutes?: number) => LqModule;
  renameModule: (id: string, title: string) => void;
  moveModule: (id: string, direction: 'up' | 'down') => void;
  deleteModule: (id: string) => void;
  addTopic: (subjectId: string, moduleId: string, title: string, summary?: string) => LqTopic;
  updateTopic: (id: string, patch: Partial<LqTopic>) => void;
  moveTopic: (id: string, direction: 'up' | 'down') => void;
  deleteTopic: (id: string) => void;
  toggleTopicComplete: (id: string) => void;
  importSyllabusHierarchy: (parsed: ParsedSubject[]) => { subjects: number; modules: number; topics: number };
  // Content management
  addTopicImage: (topicId: string, image: Omit<LqTopicImage, 'id'>) => void;
  removeTopicImage: (topicId: string, imageId: string) => void;
  addTopicYoutubeUrl: (topicId: string, url: string) => void;
  removeTopicYoutubeUrl: (topicId: string, url: string) => void;
  // MCQs
  addMcqs: (items: Omit<LqMcq, 'id'>[]) => { added: number; skippedDuplicates: number };
  deleteMcq: (id: string) => void;
  // Flashcards
  addFlashcards: (items: { subjectId: string; topicId?: string; front: string; back: string }[]) => number;
  reviewFlashcard: (cardId: string, typedAnswer: string, rating: 'again' | 'hard' | 'good' | 'easy') => number;
  deleteFlashcard: (id: string) => void;
  // Test Engine
  startTest: (config: LqTestConfig, overrideQuestions?: LqSnapshotQuestion[]) => LqActiveAttempt | null;
  updateAttemptState: (patch: Partial<Pick<LqActiveAttempt, 'answers' | 'marked' | 'remainingSeconds' | 'currentIndex'>>) => void;
  submitActiveAttempt: () => LqCompletedAttempt | null;
  abandonActiveAttempt: () => void;
  // AI Handwritten Notes (mock-only in dev, strict quota tracking)
  generateMockAiNote: (topicId: string | undefined, prompt: string, stylePreset: string) => { ok: boolean; error?: string; generation?: LqAiGeneration };
  deleteAiGeneration: (id: string) => void;
}

const LearnQuestStoreContext = createContext<StoreContextValue | undefined>(undefined);

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function LearnQuestStoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<LearnQuestState>(() => loadUserState(userId));
  const [dbError, setDbError] = useState<string | null>(null);

  const syncFromSupabase = useCallback(async () => {
    if (!supabaseDb.isActive() || !userId) return;
    try {
      setDbError(null);
      const remote = await supabaseDb.fetchAllUserData();
      if (!remote) return;
      setState((prev) => ({
        ...prev,
        subjects: remote.subjects,
        modules: remote.modules,
        topics: remote.topics,
        mcqs: remote.mcqs,
        flashcards: remote.flashcards,
        xpTransactions: remote.xpTransactions,
        xp: remote.xp,
        streakDays: remote.streakDays,
        dailyGoalMinutes: remote.dailyGoalMinutes,
      }));
    } catch (err) {
      setDbError(err instanceof Error ? err.message : 'Failed to sync data from Supabase.');
    }
  }, [userId]);

  // Load isolated state on auth change; when Supabase is live, DB overrides browser cache.
  useEffect(() => {
    if (!userId) {
      setState(createEmptyState());
      setDbError(null);
      return;
    }
    if (supabaseDb.isActive()) {
      void syncFromSupabase();
    } else {
      setState(loadUserState(userId));
    }
  }, [syncFromSupabase, userId]);

  const commit = useCallback(
    (updater: (prev: LearnQuestState) => LearnQuestState) => {
      setState((prev) => {
        const next = updater(prev);
        if (!supabaseDb.isActive()) {
          const key = getStorageKeyForUser(userId);
          if (key) {
            try {
              window.localStorage.setItem(key, JSON.stringify(next));
            } catch {
              // Ignore quota errors gracefully
            }
          }
        }
        return next;
      });
    },
    [userId],
  );

  const playUiSound = useCallback(
    (effect: 'click' | 'correct' | 'wrong' | 'flip' | 'xp' | 'achievement' | 'levelup') => {
      playSound(effect, state.soundSettings);
    },
    [state.soundSettings],
  );

  const updateSoundSettings = useCallback(
    (patch: Partial<SoundSettings>) => {
      commit((prev) => ({
        ...prev,
        soundSettings: { ...prev.soundSettings, ...patch },
      }));
    },
    [commit],
  );

  const awardXp = useCallback(
    (key: string, source: string, amount: number, description: string): boolean => {
      if (amount <= 0) return false;
      let awarded = false;
      commit((prev) => {
        if (prev.xpTransactions.some((tx) => tx.key === key)) {
          return prev;
        }
        awarded = true;
        const tx: LqXpTx = {
          id: uid('xp'),
          key,
          source,
          amount,
          description,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          xp: prev.xp + amount,
          xpTransactions: [tx, ...prev.xpTransactions].slice(0, 100),
        };
      });
      if (awarded) {
        playSound('xp', state.soundSettings);
      }
      return awarded;
    },
    [commit, state.soundSettings],
  );

  const addSubject = useCallback(
    (subject: Omit<LqSubject, 'id'>) => {
      const tempId = uid('sub');
      const created: LqSubject = { ...subject, id: tempId };

      if (supabaseDb.isActive()) {
        setDbError(null);
        supabaseDb
          .createSubject(subject)
          .then((remote) => {
            commit((prev) => ({
              ...prev,
              subjects: [...prev.subjects.filter((s) => s.id !== tempId && s.id !== remote.id), remote],
            }));
          })
          .catch((err: unknown) => {
            setDbError(err instanceof Error ? err.message : 'Failed to save subject to Supabase.');
          });
        return created;
      }

      commit((prev) => ({ ...prev, subjects: [...prev.subjects, created] }));
      return created;
    },
    [commit],
  );

  const updateSubject = useCallback(
    (id: string, patch: Partial<LqSubject>) => {
      const prevSubjects = state.subjects;
      commit((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
      if (supabaseDb.isActive()) {
        setDbError(null);
        supabaseDb.updateSubject(id, patch).catch((err: unknown) => {
          commit((prev) => ({ ...prev, subjects: prevSubjects }));
          setDbError(err instanceof Error ? err.message : 'Failed to update subject.');
        });
      }
    },
    [commit, state.subjects],
  );

  const deleteSubject = useCallback(
    (id: string) => {
      const snapshot = state;
      commit((prev) => ({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
        modules: prev.modules.filter((m) => m.subjectId !== id),
        topics: prev.topics.filter((t) => t.subjectId !== id),
        mcqs: prev.mcqs.filter((q) => q.subjectId !== id),
        flashcards: prev.flashcards.filter((f) => f.subjectId !== id),
      }));
      if (supabaseDb.isActive()) {
        setDbError(null);
        supabaseDb.deleteSubject(id).catch((err: unknown) => {
          setState(snapshot);
          setDbError(err instanceof Error ? err.message : 'Failed to delete subject.');
        });
      }
    },
    [commit, state],
  );

  const addModule = useCallback(
    (subjectId: string, title: string, estimatedMinutes = 45) => {
      const order = state.modules.filter((m) => m.subjectId === subjectId).length;
      const created: LqModule = {
        id: uid('mod'),
        subjectId,
        title,
        estimatedMinutes,
        order,
      };

      if (supabaseDb.isActive()) {
        setDbError(null);
        supabaseDb
          .createModule(subjectId, title, estimatedMinutes, order)
          .then((remote) => {
            commit((prev) => ({
              ...prev,
              modules: [...prev.modules.filter((m) => m.id !== remote.id), remote],
            }));
          })
          .catch((err: unknown) => {
            setDbError(err instanceof Error ? err.message : 'Failed to save module to Supabase.');
          });
        return created;
      }

      commit((prev) => ({ ...prev, modules: [...prev.modules, created] }));
      return created;
    },
    [commit, state.modules],
  );

  const renameModule = useCallback(
    (id: string, title: string) => {
      const prevModules = state.modules;
      commit((prev) => ({
        ...prev,
        modules: prev.modules.map((m) => (m.id === id ? { ...m, title } : m)),
      }));
      if (supabaseDb.isActive()) {
        supabaseDb.updateModule(id, { title }).catch((err: unknown) => {
          commit((prev) => ({ ...prev, modules: prevModules }));
          setDbError(err instanceof Error ? err.message : 'Failed to rename module.');
        });
      }
    },
    [commit, state.modules],
  );

  const moveModule = useCallback(
    (id: string, direction: 'up' | 'down') => {
      let updates: { id: string; sort_order: number }[] = [];
      commit((prev) => {
        const target = prev.modules.find((m) => m.id === id);
        if (!target) return prev;
        const siblings = prev.modules
          .filter((m) => m.subjectId === target.subjectId)
          .sort((a, b) => a.order - b.order);
        const idx = siblings.findIndex((m) => m.id === id);
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= siblings.length) return prev;
        const reordered = [...siblings];
        [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
        updates = reordered.map((m, i) => ({ id: m.id, sort_order: i }));
        const orderMap = new Map(reordered.map((m, i) => [m.id, i]));
        return {
          ...prev,
          modules: prev.modules.map((m) => (orderMap.has(m.id) ? { ...m, order: orderMap.get(m.id)! } : m)),
        };
      });
      if (supabaseDb.isActive() && updates.length > 0) {
        Promise.all(updates.map((u) => supabaseDb.updateModule(u.id, { sort_order: u.sort_order }))).catch(
          (err: unknown) => {
            setDbError(err instanceof Error ? err.message : 'Failed to reorder modules.');
          },
        );
      }
    },
    [commit],
  );

  const deleteModule = useCallback(
    (id: string) => {
      const snapshot = state;
      commit((prev) => ({
        ...prev,
        modules: prev.modules.filter((m) => m.id !== id),
        topics: prev.topics.filter((t) => t.moduleId !== id),
      }));
      if (supabaseDb.isActive()) {
        supabaseDb.deleteModule(id).catch((err: unknown) => {
          setState(snapshot);
          setDbError(err instanceof Error ? err.message : 'Failed to delete module.');
        });
      }
    },
    [commit, state],
  );

  const addTopic = useCallback(
    (subjectId: string, moduleId: string, title: string, summary = '') => {
      const order = state.topics.filter((t) => t.moduleId === moduleId).length;
      const created: LqTopic = {
        id: uid('top'),
        subjectId,
        moduleId,
        title,
        summary,
        subtopics: [],
        notesText: '',
        practiceText: '',
        youtubeUrls: [],
        images: [],
        readTimeMinutes: 15,
        completed: false,
        order,
      };

      if (supabaseDb.isActive()) {
        setDbError(null);
        supabaseDb
          .createTopic(subjectId, moduleId, title, summary, order)
          .then((remote) => {
            commit((prev) => ({
              ...prev,
              topics: [...prev.topics.filter((t) => t.id !== remote.id), remote],
            }));
          })
          .catch((err: unknown) => {
            setDbError(err instanceof Error ? err.message : 'Failed to save topic to Supabase.');
          });
        return created;
      }

      commit((prev) => ({ ...prev, topics: [...prev.topics, created] }));
      return created;
    },
    [commit, state.topics],
  );

  const updateTopic = useCallback(
    (id: string, patch: Partial<LqTopic>) => {
      commit((prev) => ({
        ...prev,
        topics: prev.topics.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
      if (supabaseDb.isActive()) {
        supabaseDb.updateTopic(id, patch).catch((err: unknown) => {
          setDbError(err instanceof Error ? err.message : 'Failed to update topic.');
        });
      }
    },
    [commit],
  );

  const moveTopic = useCallback(
    (id: string, direction: 'up' | 'down') => {
      let updates: { id: string; order: number }[] = [];
      commit((prev) => {
        const target = prev.topics.find((t) => t.id === id);
        if (!target) return prev;
        const siblings = prev.topics
          .filter((t) => t.moduleId === target.moduleId)
          .sort((a, b) => a.order - b.order);
        const idx = siblings.findIndex((t) => t.id === id);
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= siblings.length) return prev;
        const reordered = [...siblings];
        [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
        updates = reordered.map((t, i) => ({ id: t.id, order: i }));
        const orderMap = new Map(reordered.map((t, i) => [t.id, i]));
        return {
          ...prev,
          topics: prev.topics.map((t) => (orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id)! } : t)),
        };
      });
      if (supabaseDb.isActive() && updates.length > 0) {
        Promise.all(updates.map((u) => supabaseDb.updateTopic(u.id, { order: u.order }))).catch(
          (err: unknown) => {
            setDbError(err instanceof Error ? err.message : 'Failed to reorder topics.');
          },
        );
      }
    },
    [commit],
  );

  const deleteTopic = useCallback(
    (id: string) => {
      const snapshot = state;
      commit((prev) => ({
        ...prev,
        topics: prev.topics.filter((t) => t.id !== id),
      }));
      if (supabaseDb.isActive()) {
        supabaseDb.deleteTopic(id).catch((err: unknown) => {
          setState(snapshot);
          setDbError(err instanceof Error ? err.message : 'Failed to delete topic.');
        });
      }
    },
    [commit, state],
  );

  const toggleTopicComplete = useCallback(
    (id: string) => {
      const target = state.topics.find((t) => t.id === id);
      if (!target) return;
      const nextCompleted = !target.completed;
      commit((prev) => ({
        ...prev,
        topics: prev.topics.map((t) => (t.id === id ? { ...t, completed: nextCompleted } : t)),
      }));
      if (supabaseDb.isActive()) {
        supabaseDb.setTopicCompleted(id, nextCompleted).catch((err: unknown) => {
          commit((prev) => ({
            ...prev,
            topics: prev.topics.map((t) => (t.id === id ? { ...t, completed: !nextCompleted } : t)),
          }));
          setDbError(err instanceof Error ? err.message : 'Failed to save topic completion.');
        });
      }
      if (nextCompleted) {
        awardXp(`topic-complete:${id}`, 'topic_complete', 30, `Completed topic: ${target.title}`);
      }
    },
    [awardXp, commit, state.topics],
  );

  const importSyllabusHierarchy = useCallback(
    (parsed: ParsedSubject[]) => {
      let subjectCount = 0;
      let moduleCount = 0;
      let topicCount = 0;

      for (const pSub of parsed) {
        subjectCount++;
        for (const pMod of pSub.modules) {
          moduleCount++;
          topicCount += pMod.topics.length;
        }
      }

      if (supabaseDb.isActive()) {
        setDbError(null);
        (async () => {
          for (const pSub of parsed) {
            const remoteSub = await supabaseDb.createSubject({
              title: pSub.title,
              description: `Imported syllabus subject with ${pSub.modules.length} module(s).`,
              category: 'Imported',
              accentColor: '#005C55',
            });
            for (let mIdx = 0; mIdx < pSub.modules.length; mIdx++) {
              const pMod = pSub.modules[mIdx];
              const remoteMod = await supabaseDb.createModule(
                remoteSub.id,
                pMod.title,
                Math.max(30, pMod.topics.length * 15),
                mIdx,
              );
              for (let tIdx = 0; tIdx < pMod.topics.length; tIdx++) {
                const pTop = pMod.topics[tIdx];
                await supabaseDb.createTopic(
                  remoteSub.id,
                  remoteMod.id,
                  pTop.title,
                  pTop.subtopics.length ? pTop.subtopics.join(' · ') : '',
                  tIdx,
                );
              }
            }
          }
          await syncFromSupabase();
        })().catch((err: unknown) => {
          setDbError(err instanceof Error ? err.message : 'Failed to import syllabus into Supabase.');
        });
        return { subjects: subjectCount, modules: moduleCount, topics: topicCount };
      }

      commit((prev) => {
        const nextSubjects = [...prev.subjects];
        const nextModules = [...prev.modules];
        const nextTopics = [...prev.topics];

        for (const pSub of parsed) {
          const sId = uid('sub');
          nextSubjects.push({
            id: sId,
            title: pSub.title,
            description: `Imported syllabus subject with ${pSub.modules.length} module(s).`,
            category: 'Imported',
            accentColor: '#005C55',
          });

          pSub.modules.forEach((pMod, mIdx) => {
            const mId = uid('mod');
            nextModules.push({
              id: mId,
              subjectId: sId,
              title: pMod.title,
              estimatedMinutes: Math.max(30, pMod.topics.length * 15),
              order: mIdx,
            });

            pMod.topics.forEach((pTop, tIdx) => {
              nextTopics.push({
                id: uid('top'),
                subjectId: sId,
                moduleId: mId,
                title: pTop.title,
                summary: pTop.subtopics.length ? pTop.subtopics.join(' · ') : '',
                subtopics: pTop.subtopics,
                notesText: '',
                practiceText: '',
                youtubeUrls: [],
                images: [],
                readTimeMinutes: 15,
                completed: false,
                order: tIdx,
              });
            });
          });
        }

        return { ...prev, subjects: nextSubjects, modules: nextModules, topics: nextTopics };
      });

      return { subjects: subjectCount, modules: moduleCount, topics: topicCount };
    },
    [commit, syncFromSupabase],
  );

  const addTopicImage = useCallback(
    (topicId: string, image: Omit<LqTopicImage, 'id'>) => {
      commit((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topicId ? { ...t, images: [...t.images, { ...image, id: uid('img') }] } : t,
        ),
      }));
    },
    [commit],
  );

  const removeTopicImage = useCallback(
    (topicId: string, imageId: string) => {
      commit((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topicId ? { ...t, images: t.images.filter((i) => i.id !== imageId) } : t,
        ),
      }));
    },
    [commit],
  );

  const addTopicYoutubeUrl = useCallback(
    (topicId: string, url: string) => {
      const target = state.topics.find((t) => t.id === topicId);
      if (!target || target.youtubeUrls.includes(url)) return;
      const nextUrls = [...target.youtubeUrls, url];
      commit((prev) => ({
        ...prev,
        topics: prev.topics.map((t) => (t.id === topicId ? { ...t, youtubeUrls: nextUrls } : t)),
      }));
      if (supabaseDb.isActive()) {
        supabaseDb.updateTopic(topicId, { youtubeUrls: nextUrls }).catch((err: unknown) => {
          setDbError(err instanceof Error ? err.message : 'Failed to save video URL.');
        });
      }
    },
    [commit, state.topics],
  );

  const removeTopicYoutubeUrl = useCallback(
    (topicId: string, url: string) => {
      const target = state.topics.find((t) => t.id === topicId);
      if (!target) return;
      const nextUrls = target.youtubeUrls.filter((u) => u !== url);
      commit((prev) => ({
        ...prev,
        topics: prev.topics.map((t) => (t.id === topicId ? { ...t, youtubeUrls: nextUrls } : t)),
      }));
      if (supabaseDb.isActive()) {
        supabaseDb.updateTopic(topicId, { youtubeUrls: nextUrls }).catch((err: unknown) => {
          setDbError(err instanceof Error ? err.message : 'Failed to remove video URL.');
        });
      }
    },
    [commit, state.topics],
  );

  const addMcqs = useCallback(
    (items: Omit<LqMcq, 'id'>[]) => {
      const existingHashes = new Set(state.mcqs.map((m) => normalizeQuestionHash(m.question)));
      const uniqueItems: Omit<LqMcq, 'id'>[] = [];
      let skippedDuplicates = 0;

      for (const item of items) {
        const hash = normalizeQuestionHash(item.question);
        if (!hash || existingHashes.has(hash)) {
          skippedDuplicates++;
          continue;
        }
        existingHashes.add(hash);
        uniqueItems.push(item);
      }

      if (supabaseDb.isActive()) {
        setDbError(null);
        Promise.all(uniqueItems.map((item) => supabaseDb.insertMcq(item)))
          .then((inserted) => {
            commit((prev) => ({ ...prev, mcqs: [...prev.mcqs, ...inserted] }));
          })
          .catch((err: unknown) => {
            setDbError(err instanceof Error ? err.message : 'Failed to save MCQs to Supabase.');
          });
        return { added: uniqueItems.length, skippedDuplicates };
      }

      commit((prev) => ({
        ...prev,
        mcqs: [...prev.mcqs, ...uniqueItems.map((item) => ({ ...item, id: uid('mcq') }))],
      }));
      return { added: uniqueItems.length, skippedDuplicates };
    },
    [commit, state.mcqs],
  );

  const deleteMcq = useCallback(
    (id: string) => {
      const prevMcqs = state.mcqs;
      commit((prev) => ({ ...prev, mcqs: prev.mcqs.filter((q) => q.id !== id) }));
      if (supabaseDb.isActive()) {
        supabaseDb.deleteMcq(id).catch((err: unknown) => {
          commit((prev) => ({ ...prev, mcqs: prevMcqs }));
          setDbError(err instanceof Error ? err.message : 'Failed to delete MCQ.');
        });
      }
    },
    [commit, state.mcqs],
  );

  const addFlashcards = useCallback(
    (items: { subjectId: string; topicId?: string; front: string; back: string }[]) => {
      if (supabaseDb.isActive()) {
        setDbError(null);
        Promise.all(items.map((item) => supabaseDb.createFlashcard(item)))
          .then((inserted) => {
            commit((prev) => ({ ...prev, flashcards: [...inserted, ...prev.flashcards] }));
          })
          .catch((err: unknown) => {
            setDbError(err instanceof Error ? err.message : 'Failed to save flashcards to Supabase.');
          });
        return items.length;
      }

      const now = new Date().toISOString();
      const created: LqFlashcard[] = items.map((item) => ({
        id: uid('fc'),
        subjectId: item.subjectId,
        topicId: item.topicId,
        front: item.front,
        back: item.back,
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        dueAt: now,
      }));
      commit((prev) => ({ ...prev, flashcards: [...created, ...prev.flashcards] }));
      return created.length;
    },
    [commit],
  );

  const reviewFlashcard = useCallback(
    (cardId: string, typedAnswer: string, rating: 'again' | 'hard' | 'good' | 'easy') => {
      let scheduledDays = 0;
      commit((prev) => {
        const nextCards = prev.flashcards.map((card) => {
          if (card.id !== cardId) return card;
          let ease = card.easeFactor;
          let reps = card.repetitions;
          let interval = card.intervalDays;

          if (rating === 'again') {
            reps = 0;
            interval = 0;
            ease = Math.max(1.3, ease - 0.2);
          } else if (rating === 'hard') {
            reps = Math.max(1, reps + 1);
            interval = Math.max(1, Math.round((interval || 1) * 1.2));
            ease = Math.max(1.3, ease - 0.15);
          } else if (rating === 'good') {
            reps += 1;
            interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round((interval || 1) * ease);
          } else {
            reps += 1;
            interval = Math.max(4, Math.round((interval || 2) * ease * 1.3));
            ease = Math.min(3.0, ease + 0.15);
          }

          scheduledDays = interval;
          const dueAt = new Date(Date.now() + interval * 86400000).toISOString();
          return { ...card, easeFactor: ease, repetitions: reps, intervalDays: interval, dueAt };
        });

        const review: LqFlashcardReview = {
          id: uid('fcr'),
          cardId,
          typedAnswer,
          rating,
          scheduledDays,
          reviewedAt: new Date().toISOString(),
        };

        return {
          ...prev,
          flashcards: nextCards,
          flashcardReviews: [review, ...prev.flashcardReviews].slice(0, 200),
        };
      });
      awardXp(`fc-review:${cardId}:${todayUtc()}`, 'flashcard_review', 10, 'Flashcard recall review');
      return scheduledDays;
    },
    [awardXp, commit],
  );

  const deleteFlashcard = useCallback(
    (id: string) => {
      const prevCards = state.flashcards;
      commit((prev) => ({ ...prev, flashcards: prev.flashcards.filter((c) => c.id !== id) }));
      if (supabaseDb.isActive()) {
        supabaseDb.deleteFlashcard(id).catch((err: unknown) => {
          commit((prev) => ({ ...prev, flashcards: prevCards }));
          setDbError(err instanceof Error ? err.message : 'Failed to delete flashcard.');
        });
      }
    },
    [commit, state.flashcards],
  );

  const startTest = useCallback(
    (config: LqTestConfig, overrideQuestions?: LqSnapshotQuestion[]): LqActiveAttempt | null => {
      let pool: LqSnapshotQuestion[];

      if (overrideQuestions && overrideQuestions.length > 0) {
        pool = [...overrideQuestions];
      } else {
        const filtered = state.mcqs.filter((q) => {
          if (config.scopeType === 'topic' && config.topicId) return q.topicId === config.topicId;
          if (config.scopeType === 'module' && config.moduleId) return q.moduleId === config.moduleId;
          if (config.scopeType === 'custom' && config.subjectId) return q.subjectId === config.subjectId;
          return true;
        });

        const ordered = config.shuffleQuestions ? shuffle(filtered) : filtered;
        const labels: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
        pool = ordered.slice(0, Math.min(config.questionCount, ordered.length)).map((q) => {
          if (!config.shuffleOptions) {
            return {
              id: uid('snap'),
              mcqId: q.id,
              subjectId: q.subjectId,
              moduleId: q.moduleId,
              topicId: q.topicId,
              question: q.question,
              options: q.options,
              correctLabel: q.correctLabel,
              explanation: q.explanation,
            };
          }
          const tagged = q.options.map((opt) => ({
            text: opt.text,
            isCorrect: opt.label === q.correctLabel,
          }));
          const shuffledTagged = shuffle(tagged);
          const remappedOptions = shuffledTagged.map((item, idx) => ({
            label: labels[idx] ?? 'A',
            text: item.text,
          }));
          const correctIndex = shuffledTagged.findIndex((item) => item.isCorrect);
          return {
            id: uid('snap'),
            mcqId: q.id,
            subjectId: q.subjectId,
            moduleId: q.moduleId,
            topicId: q.topicId,
            question: q.question,
            options: remappedOptions,
            correctLabel: labels[correctIndex >= 0 ? correctIndex : 0] ?? 'A',
            explanation: q.explanation,
          };
        });
      }

      if (pool.length === 0) return null;

      const attempt: LqActiveAttempt = {
        attemptId: uid('att'),
        config: { ...config, questionCount: pool.length },
        questions: pool,
        answers: {},
        marked: {},
        remainingSeconds: config.durationMinutes * 60,
        currentIndex: 0,
        startedAt: new Date().toISOString(),
      };

      commit((prev) => ({ ...prev, activeAttempt: attempt }));
      return attempt;
    },
    [commit, state.mcqs],
  );

  const updateAttemptState = useCallback(
    (patch: Partial<Pick<LqActiveAttempt, 'answers' | 'marked' | 'remainingSeconds' | 'currentIndex'>>) => {
      commit((prev) => {
        if (!prev.activeAttempt) return prev;
        return {
          ...prev,
          activeAttempt: { ...prev.activeAttempt, ...patch },
        };
      });
    },
    [commit],
  );

  const submitActiveAttempt = useCallback((): LqCompletedAttempt | null => {
    const active = state.activeAttempt;
    if (!active) return null;

    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;

    for (const q of active.questions) {
      const selected = active.answers[q.id];
      if (!selected) {
        skippedCount++;
      } else if (selected === q.correctLabel) {
        correctCount++;
      } else {
        wrongCount++;
      }
    }

    const totalMarks = active.questions.length * active.config.positiveMarks;
    const negativeDeducted = wrongCount * active.config.negativeMarks;
    const score = Math.round((correctCount * active.config.positiveMarks - negativeDeducted) * 100) / 100;
    const attemptedCount = correctCount + wrongCount;
    const accuracyPercent = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;
    const coveragePercent = active.questions.length > 0 ? (attemptedCount / active.questions.length) * 100 : 0;
    const confidenceEstimatePercent = Math.round(accuracyPercent * 0.7 + coveragePercent * 0.3);
    const timeSpentSeconds = Math.max(0, active.config.durationMinutes * 60 - active.remainingSeconds);

    const completed: LqCompletedAttempt = {
      attemptId: active.attemptId,
      config: active.config,
      questions: active.questions,
      answers: active.answers,
      marked: active.marked,
      totalMarks,
      score,
      correctCount,
      wrongCount,
      skippedCount,
      negativeDeducted,
      accuracyPercent,
      confidenceEstimatePercent,
      timeSpentSeconds,
      submittedAt: new Date().toISOString(),
    };

    commit((prev) => ({
      ...prev,
      activeAttempt: null,
      completedAttempts: [completed, ...prev.completedAttempts].slice(0, 50),
    }));

    const xpEarned = Math.max(15, correctCount * 10);
    awardXp(`test-submit:${completed.attemptId}`, 'test_submit', xpEarned, `Completed: ${completed.config.title}`);
    return completed;
  }, [awardXp, commit, state.activeAttempt]);

  const abandonActiveAttempt = useCallback(() => {
    commit((prev) => ({ ...prev, activeAttempt: null }));
  }, [commit]);

  const aiUserUsedToday = useMemo(() => {
    const day = todayUtc();
    return state.aiGenerations.filter((g) => g.utcDay === day && g.status === 'succeeded-mock').length;
  }, [state.aiGenerations]);

  const aiUserRemainingToday = Math.max(0, AI_USER_DAILY_LIMIT - aiUserUsedToday);
  const aiGlobalRemainingNeurons = Math.max(0, AI_GLOBAL_DAILY_BUDGET_NEURONS - state.aiGlobalUsedNeuronsToday);

  const generateMockAiNote = useCallback(
    (topicId: string | undefined, prompt: string, stylePreset: string) => {
      const day = todayUtc();
      if (aiUserUsedToday >= AI_USER_DAILY_LIMIT) {
        return { ok: false, error: 'Daily per-user limit reached (10 images / UTC day).' };
      }
      if (state.aiGlobalUsedNeuronsToday + AI_ESTIMATED_NEURONS_PER_IMAGE > AI_GLOBAL_DAILY_BUDGET_NEURONS) {
        return { ok: false, error: 'Daily global application budget reached (8,000 neurons). Generation halted.' };
      }

      const generation: LqAiGeneration = {
        id: uid('aigen'),
        topicId,
        model: '@cf/black-forest-labs/flux-2-klein-4b',
        prompt: prompt.trim(),
        stylePreset,
        status: 'succeeded-mock',
        estimatedNeurons: AI_ESTIMATED_NEURONS_PER_IMAGE,
        utcDay: day,
        createdAt: new Date().toISOString(),
        note: 'Development mock entry only — no real AI image was generated.',
      };

      commit((prev) => ({
        ...prev,
        aiUtcDay: day,
        aiGlobalUsedNeuronsToday: prev.aiGlobalUsedNeuronsToday + AI_ESTIMATED_NEURONS_PER_IMAGE,
        aiGenerations: [generation, ...prev.aiGenerations],
      }));

      return { ok: true, generation };
    },
    [aiUserUsedToday, commit, state.aiGlobalUsedNeuronsToday],
  );

  const deleteAiGeneration = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        aiGenerations: prev.aiGenerations.filter((g) => g.id !== id),
      }));
    },
    [commit],
  );

  return (
    <LearnQuestStoreContext.Provider
      value={{
        state,
        dbError,
        clearDbError: () => setDbError(null),
        refreshFromDatabase: syncFromSupabase,
        aiUserUsedToday,
        aiUserRemainingToday,
        aiGlobalRemainingNeurons,
        aiUserDailyLimit: AI_USER_DAILY_LIMIT,
        aiGlobalDailyBudget: AI_GLOBAL_DAILY_BUDGET_NEURONS,
        playUiSound,
        updateSoundSettings,
        awardXp,
        addSubject,
        updateSubject,
        deleteSubject,
        addModule,
        renameModule,
        moveModule,
        deleteModule,
        addTopic,
        updateTopic,
        moveTopic,
        deleteTopic,
        toggleTopicComplete,
        importSyllabusHierarchy,
        addTopicImage,
        removeTopicImage,
        addTopicYoutubeUrl,
        removeTopicYoutubeUrl,
        addMcqs,
        deleteMcq,
        addFlashcards,
        reviewFlashcard,
        deleteFlashcard,
        startTest,
        updateAttemptState,
        submitActiveAttempt,
        abandonActiveAttempt,
        generateMockAiNote,
        deleteAiGeneration,
      }}
    >
      {children}
    </LearnQuestStoreContext.Provider>
  );
}

export function useLearnQuestStore() {
  const ctx = useContext(LearnQuestStoreContext);
  if (!ctx) throw new Error('useLearnQuestStore must be used inside LearnQuestStoreProvider');
  return ctx;
}
