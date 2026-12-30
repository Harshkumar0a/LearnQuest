import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { defaultSoundSettings, playSound, type SoundSettings } from '@/lib/sound';
import { normalizeQuestionHash, type ParsedSubject } from '@/lib/parsers';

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

const STORAGE_KEY = 'learnquest_state_v1';
const AI_USER_DAILY_LIMIT = 10;
const AI_GLOBAL_DAILY_BUDGET_NEURONS = 8000;
const AI_ESTIMATED_NEURONS_PER_IMAGE = 160;

const todayUtc = () => new Date().toISOString().slice(0, 10);
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function createSeedState(): LearnQuestState {
  const now = new Date().toISOString();
  return {
    subjects: [
      {
        id: 'sub-dist-db',
        title: 'Distributed Databases',
        description: 'Consensus protocols, sharding, replication topologies, and transaction isolation.',
        category: 'Systems',
        accentColor: '#005C55',
      },
      {
        id: 'sub-os',
        title: 'Operating Systems & Concurrency',
        description: 'Scheduling, virtual memory, mutexes, deadlocks, and lock-free algorithms.',
        category: 'Core CS',
        accentColor: '#0F766E',
      },
      {
        id: 'sub-dsa',
        title: 'Data Structures & Algorithms',
        description: 'Balanced trees, graphs, dynamic programming, and amortized analysis.',
        category: 'Foundations',
        accentColor: '#904D00',
      },
    ],
    modules: [
      { id: 'mod-dd-1', subjectId: 'sub-dist-db', title: 'Replication & Partitioning', estimatedMinutes: 75, order: 0 },
      { id: 'mod-dd-2', subjectId: 'sub-dist-db', title: 'Raft Consensus & Leader Election', estimatedMinutes: 60, order: 1 },
      { id: 'mod-os-1', subjectId: 'sub-os', title: 'Locks, Mutexes & Deadlocks', estimatedMinutes: 55, order: 0 },
      { id: 'mod-dsa-1', subjectId: 'sub-dsa', title: 'B-Trees & Balanced Trees', estimatedMinutes: 65, order: 0 },
    ],
    topics: [
      {
        id: 'top-raft-leader',
        subjectId: 'sub-dist-db',
        moduleId: 'mod-dd-2',
        title: 'Raft Consensus & Leader Election',
        summary: 'How Raft guarantees election safety using terms, randomized timeouts, and majority quorums.',
        subtopics: ['Server states (Follower/Candidate/Leader)', 'Randomized election timeouts', 'RequestVote RPC'],
        notesText:
          'Raft decomposes consensus into leader election, log replication, and safety.\n\n• Every server starts as a Follower.\n• If a Follower receives no heartbeat before its election timeout (typically 150ms–300ms), it increments its current term, transitions to Candidate, votes for itself, and broadcasts RequestVote RPCs.\n• A strict majority quorum (> N/2) guarantees at most one leader can be elected per term.',
        practiceText:
          '1. Calculate the minimum quorum size for clusters of size N = 3, 5, 7, and 9.\n2. Trace a split vote scenario when two candidates start an election in term 4 simultaneously.\n3. Explain why a candidate with a stale log cannot win an election.',
        youtubeUrls: ['https://www.youtube.com/watch?v=vYp4LYbnnW8'],
        images: [],
        readTimeMinutes: 14,
        completed: false,
        order: 0,
      },
      {
        id: 'top-raft-log',
        subjectId: 'sub-dist-db',
        moduleId: 'mod-dd-2',
        title: 'Log Replication & Commit Index',
        summary: 'How AppendEntries RPCs keep follower logs consistent with the elected leader.',
        subtopics: ['AppendEntries heartbeat', 'Log Matching Property', 'Commit safety rule'],
        notesText:
          'Once a leader is elected, it accepts client commands and appends them to its local log.\n\n• The leader sends AppendEntries RPCs to followers.\n• Once a majority of nodes replicate an entry from the current term, the entry is committed.\n• Committed entries are applied to each state machine in log order.',
        practiceText:
          'Trace what happens when a follower falls behind by 4 log entries and reconnects after a network partition.',
        youtubeUrls: [],
        images: [],
        readTimeMinutes: 16,
        completed: true,
        order: 1,
      },
      {
        id: 'top-os-locks',
        subjectId: 'sub-os',
        moduleId: 'mod-os-1',
        title: 'Mutexes, Semaphores & Priority Inversion',
        summary: 'Core synchronization primitives and common concurrency hazards.',
        subtopics: ['Binary vs counting semaphores', 'Ownership semantics', 'Priority inheritance'],
        notesText:
          'A mutex enforces strict ownership: only the thread that locked it may unlock it. A semaphore is a signaling mechanism that maintains a count of available resources.',
        practiceText:
          'Implement a bounded producer-consumer buffer using two counting semaphores and one mutex.',
        youtubeUrls: [],
        images: [],
        readTimeMinutes: 18,
        completed: true,
        order: 0,
      },
      {
        id: 'top-dsa-btrees',
        subjectId: 'sub-dsa',
        moduleId: 'mod-dsa-1',
        title: 'B-Trees & Disk-Friendly Indexing',
        summary: 'Why databases use high-fanout B-Trees and B+Trees instead of binary search trees.',
        subtopics: ['Node branching factor', 'Page splits on insert', 'Range scans in B+Trees'],
        notesText:
          'B-Trees minimize disk I/O by packing hundreds of keys into a single page-sized node, reducing tree height to O(log_B N). B+Trees link leaf nodes together for fast sequential range scans.',
        practiceText:
          'Insert keys [10, 20, 5, 6, 12, 30, 7, 17] into a B-Tree of minimum degree t = 2.',
        youtubeUrls: [],
        images: [],
        readTimeMinutes: 20,
        completed: false,
        order: 0,
      },
    ],
    mcqs: [
      {
        id: 'mcq-1',
        subjectId: 'sub-dist-db',
        moduleId: 'mod-dd-2',
        topicId: 'top-raft-leader',
        question:
          'In the Raft consensus algorithm, what happens if a Follower receives no heartbeat from the Leader before its election timeout expires?',
        options: [
          { label: 'A', text: 'It immediately promotes itself to Leader without requesting votes from peers.' },
          { label: 'B', text: 'It increments its current term, transitions to Candidate, votes for itself, and sends RequestVote RPCs.' },
          { label: 'C', text: 'It discards its uncommitted log entries and enters a passive read-only state.' },
          { label: 'D', text: 'It broadcasts an AppendEntries RPC with an empty payload to discover the active Leader.' },
        ],
        correctLabel: 'B',
        explanation:
          'When an election timeout elapses without hearing from a valid Leader, the Follower starts a new election by incrementing its term, voting for itself, and issuing RequestVote RPCs.',
        difficulty: 'medium',
      },
      {
        id: 'mcq-2',
        subjectId: 'sub-dist-db',
        moduleId: 'mod-dd-2',
        topicId: 'top-raft-leader',
        question: 'In a Raft cluster with 5 nodes, what is the minimum number of votes required to elect a leader?',
        options: [
          { label: 'A', text: '2 votes' },
          { label: 'B', text: '3 votes' },
          { label: 'C', text: '4 votes' },
          { label: 'D', text: '5 votes' },
        ],
        correctLabel: 'B',
        explanation: 'A strict majority of N = 5 nodes is floor(5/2) + 1 = 3 votes.',
        difficulty: 'easy',
      },
      {
        id: 'mcq-3',
        subjectId: 'sub-dist-db',
        moduleId: 'mod-dd-2',
        topicId: 'top-raft-log',
        question: 'Which RPC does a Raft leader use to replicate log entries and send heartbeats?',
        options: [
          { label: 'A', text: 'RequestVote' },
          { label: 'B', text: 'AppendEntries' },
          { label: 'C', text: 'PrepareCommit' },
          { label: 'D', text: 'SyncTerm' },
        ],
        correctLabel: 'B',
        explanation: 'AppendEntries serves both as heartbeat (when entries are empty) and as log replication.',
        difficulty: 'easy',
      },
      {
        id: 'mcq-4',
        subjectId: 'sub-os',
        moduleId: 'mod-os-1',
        topicId: 'top-os-locks',
        question: 'What is the key semantic difference between a mutex and a binary semaphore?',
        options: [
          { label: 'A', text: 'A mutex enforces strict thread ownership; only the locking thread should unlock it.' },
          { label: 'B', text: 'A mutex allows multiple threads inside the critical section simultaneously.' },
          { label: 'C', text: 'A semaphore cannot be used for producer-consumer coordination.' },
          { label: 'D', text: 'A binary semaphore automatically prevents priority inversion.' },
        ],
        correctLabel: 'A',
        explanation: 'Mutexes have ownership semantics, whereas semaphores are signaling primitives.',
        difficulty: 'medium',
      },
      {
        id: 'mcq-5',
        subjectId: 'sub-dsa',
        moduleId: 'mod-dsa-1',
        topicId: 'top-dsa-btrees',
        question: 'Why do relational database indexes commonly prefer B+Trees over classic B-Trees?',
        options: [
          { label: 'A', text: 'B+Trees store values only in leaf nodes linked together, making range scans faster.' },
          { label: 'B', text: 'B+Trees require zero balancing on insertions.' },
          { label: 'C', text: 'B+Trees always have height 1 regardless of row count.' },
          { label: 'D', text: 'B+Trees eliminate the need for disk pages.' },
        ],
        correctLabel: 'A',
        explanation: 'Higher internal fanout and doubly-linked leaves make B+Trees optimal for range queries.',
        difficulty: 'medium',
      },
    ],
    flashcards: [
      {
        id: 'fc-1',
        subjectId: 'sub-dist-db',
        topicId: 'top-raft-leader',
        front: 'Why does Raft require a strict majority quorum before electing a leader?',
        back: 'Any two quorums of size > N/2 overlap by at least one server, which grants at most one vote per term—preventing split-brain leaders.',
        easeFactor: 2.5,
        intervalDays: 1,
        repetitions: 2,
        dueAt: now,
      },
      {
        id: 'fc-2',
        subjectId: 'sub-dist-db',
        topicId: 'top-raft-leader',
        front: 'What role do randomized election timeouts play in Raft?',
        back: 'They reduce split votes by preventing followers from becoming candidates at the exact same instant.',
        easeFactor: 2.5,
        intervalDays: 2,
        repetitions: 1,
        dueAt: now,
      },
      {
        id: 'fc-3',
        subjectId: 'sub-os',
        topicId: 'top-os-locks',
        front: 'Define priority inversion in real-time scheduling.',
        back: 'A high-priority task waits for a lock held by a low-priority task while a medium-priority task preempts the low-priority task.',
        easeFactor: 2.4,
        intervalDays: 3,
        repetitions: 2,
        dueAt: now,
      },
    ],
    flashcardReviews: [],
    activeAttempt: null,
    completedAttempts: [],
    xp: 4820,
    streakDays: 18,
    dailyGoalMinutes: 60,
    dailyCompletedMinutes: 45,
    xpTransactions: [
      {
        id: 'xp-seed-1',
        key: 'seed-btree-sprint',
        source: 'test_submit',
        amount: 85,
        description: 'B-Trees MCQ Sprint (92% accuracy)',
        createdAt: now,
      },
      {
        id: 'xp-seed-2',
        key: 'seed-flashcards-locks',
        source: 'flashcard_review',
        amount: 40,
        description: 'Flashcard Deck: Locks (18 cards)',
        createdAt: now,
      },
    ],
    unlockedBadges: ['streak-14', 'quiz-90', 'note-crafter'],
    soundSettings: defaultSoundSettings,
    aiGenerations: [],
    aiGlobalUsedNeuronsToday: 0,
    aiUtcDay: todayUtc(),
    studyLog: [
      { day: 'Mon', minutes: 48 },
      { day: 'Tue', minutes: 62 },
      { day: 'Wed', minutes: 35 },
      { day: 'Thu', minutes: 74 },
      { day: 'Fri', minutes: 55 },
      { day: 'Sat', minutes: 45 },
      { day: 'Sun', minutes: 0 },
    ],
  };
}

function loadInitialState(): LearnQuestState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as LearnQuestState;
    if (parsed.aiUtcDay !== todayUtc()) {
      parsed.aiUtcDay = todayUtc();
      parsed.aiGlobalUsedNeuronsToday = 0;
    }
    return { ...createSeedState(), ...parsed };
  } catch {
    return createSeedState();
  }
}

interface StoreContextValue {
  state: LearnQuestState;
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
  const [state, setState] = useState<LearnQuestState>(() => loadInitialState());

  const commit = useCallback((updater: (prev: LearnQuestState) => LearnQuestState) => {
    setState((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors gracefully
      }
      return next;
    });
  }, []);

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
      const created: LqSubject = { ...subject, id: uid('sub') };
      commit((prev) => ({ ...prev, subjects: [...prev.subjects, created] }));
      return created;
    },
    [commit],
  );

  const updateSubject = useCallback(
    (id: string, patch: Partial<LqSubject>) => {
      commit((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
    },
    [commit],
  );

  const deleteSubject = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
        modules: prev.modules.filter((m) => m.subjectId !== id),
        topics: prev.topics.filter((t) => t.subjectId !== id),
        mcqs: prev.mcqs.filter((q) => q.subjectId !== id),
        flashcards: prev.flashcards.filter((f) => f.subjectId !== id),
      }));
    },
    [commit],
  );

  const addModule = useCallback(
    (subjectId: string, title: string, estimatedMinutes = 45) => {
      const created: LqModule = {
        id: uid('mod'),
        subjectId,
        title,
        estimatedMinutes,
        order: state.modules.filter((m) => m.subjectId === subjectId).length,
      };
      commit((prev) => ({ ...prev, modules: [...prev.modules, created] }));
      return created;
    },
    [commit, state.modules],
  );

  const renameModule = useCallback(
    (id: string, title: string) => {
      commit((prev) => ({
        ...prev,
        modules: prev.modules.map((m) => (m.id === id ? { ...m, title } : m)),
      }));
    },
    [commit],
  );

  const moveModule = useCallback(
    (id: string, direction: 'up' | 'down') => {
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
        const orderMap = new Map(reordered.map((m, i) => [m.id, i]));
        return {
          ...prev,
          modules: prev.modules.map((m) => (orderMap.has(m.id) ? { ...m, order: orderMap.get(m.id)! } : m)),
        };
      });
    },
    [commit],
  );

  const deleteModule = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        modules: prev.modules.filter((m) => m.id !== id),
        topics: prev.topics.filter((t) => t.moduleId !== id),
      }));
    },
    [commit],
  );

  const addTopic = useCallback(
    (subjectId: string, moduleId: string, title: string, summary = '') => {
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
        order: state.topics.filter((t) => t.moduleId === moduleId).length,
      };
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
    },
    [commit],
  );

  const moveTopic = useCallback(
    (id: string, direction: 'up' | 'down') => {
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
        const orderMap = new Map(reordered.map((t, i) => [t.id, i]));
        return {
          ...prev,
          topics: prev.topics.map((t) => (orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id)! } : t)),
        };
      });
    },
    [commit],
  );

  const deleteTopic = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        topics: prev.topics.filter((t) => t.id !== id),
      }));
    },
    [commit],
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
          subjectCount++;

          pSub.modules.forEach((pMod, mIdx) => {
            const mId = uid('mod');
            nextModules.push({
              id: mId,
              subjectId: sId,
              title: pMod.title,
              estimatedMinutes: Math.max(30, pMod.topics.length * 15),
              order: mIdx,
            });
            moduleCount++;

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
              topicCount++;
            });
          });
        }

        return { ...prev, subjects: nextSubjects, modules: nextModules, topics: nextTopics };
      });

      return { subjects: subjectCount, modules: moduleCount, topics: topicCount };
    },
    [commit],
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
      commit((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topicId && !t.youtubeUrls.includes(url)
            ? { ...t, youtubeUrls: [...t.youtubeUrls, url] }
            : t,
        ),
      }));
    },
    [commit],
  );

  const removeTopicYoutubeUrl = useCallback(
    (topicId: string, url: string) => {
      commit((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topicId ? { ...t, youtubeUrls: t.youtubeUrls.filter((u) => u !== url) } : t,
        ),
      }));
    },
    [commit],
  );

  const addMcqs = useCallback(
    (items: Omit<LqMcq, 'id'>[]) => {
      let added = 0;
      let skippedDuplicates = 0;
      commit((prev) => {
        const existingHashes = new Set(prev.mcqs.map((m) => normalizeQuestionHash(m.question)));
        const nextMcqs = [...prev.mcqs];
        for (const item of items) {
          const hash = normalizeQuestionHash(item.question);
          if (!hash || existingHashes.has(hash)) {
            skippedDuplicates++;
            continue;
          }
          existingHashes.add(hash);
          nextMcqs.push({ ...item, id: uid('mcq') });
          added++;
        }
        return { ...prev, mcqs: nextMcqs };
      });
      return { added, skippedDuplicates };
    },
    [commit],
  );

  const deleteMcq = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, mcqs: prev.mcqs.filter((q) => q.id !== id) }));
    },
    [commit],
  );

  const addFlashcards = useCallback(
    (items: { subjectId: string; topicId?: string; front: string; back: string }[]) => {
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
      commit((prev) => ({ ...prev, flashcards: prev.flashcards.filter((c) => c.id !== id) }));
    },
    [commit],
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
        pool = ordered.slice(0, Math.min(config.questionCount, ordered.length)).map((q) => ({
          id: uid('snap'),
          mcqId: q.id,
          subjectId: q.subjectId,
          moduleId: q.moduleId,
          topicId: q.topicId,
          question: q.question,
          options: config.shuffleOptions ? shuffle(q.options) : q.options,
          correctLabel: q.correctLabel,
          explanation: q.explanation,
        }));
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
