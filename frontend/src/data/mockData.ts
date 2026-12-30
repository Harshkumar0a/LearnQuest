import type {
  AchievementBadge,
  ActivityItem,
  FlashcardItem,
  McqQuestion,
  ModuleItem,
  NoteDraft,
  Subject,
  TopicItem,
  UserProfile,
} from '@/types';

export const mockUserProfile: UserProfile = {
  id: 'mock-user-01',
  fullName: 'Arjun Mehta',
  firstName: 'Arjun',
  email: 'arjun.mehta@example.edu',
  title: 'Systems Architect',
  initials: 'AM',
  level: 16,
  xp: 4820,
  nextLevelXp: 5000,
  streakDays: 18,
  dailyGoalMinutes: 60,
  dailyCompletedMinutes: 45,
  weeklyActivity: [true, true, true, true, true, true, false],
};

export const mockSubjects: Subject[] = [
  {
    id: 'distributed-databases',
    title: 'Distributed Databases',
    description: 'Consensus protocols, sharding, replication topologies, and transaction isolation.',
    category: 'Systems',
    completedModules: 4,
    totalModules: 6,
    progressPercent: 68,
    xpEarned: 1420,
    accentColor: '#005C55',
    lastStudiedLabel: '2 hours ago',
  },
  {
    id: 'operating-systems',
    title: 'Operating Systems & Concurrency',
    description: 'Scheduling, virtual memory, mutexes, deadlocks, and lock-free data structures.',
    category: 'Core CS',
    completedModules: 5,
    totalModules: 6,
    progressPercent: 84,
    xpEarned: 1980,
    accentColor: '#0F766E',
    lastStudiedLabel: 'Yesterday',
  },
  {
    id: 'dsa',
    title: 'Data Structures & Algorithms',
    description: 'Balanced trees, graph traversals, dynamic programming, and amortized analysis.',
    category: 'Foundations',
    completedModules: 3,
    totalModules: 6,
    progressPercent: 52,
    xpEarned: 1420,
    accentColor: '#904D00',
    lastStudiedLabel: '3 days ago',
  },
];

export const mockModules: ModuleItem[] = [
  {
    id: 'dd-mod-1',
    subjectId: 'distributed-databases',
    title: 'Replication & Partitioning',
    order: 1,
    topicCount: 5,
    completedTopics: 5,
    estimatedMinutes: 75,
  },
  {
    id: 'dd-mod-2',
    subjectId: 'distributed-databases',
    title: 'Raft Consensus & Leader Election',
    order: 2,
    topicCount: 4,
    completedTopics: 3,
    estimatedMinutes: 60,
  },
  {
    id: 'dd-mod-3',
    subjectId: 'distributed-databases',
    title: 'Distributed Transactions & 2PC',
    order: 3,
    topicCount: 4,
    completedTopics: 1,
    estimatedMinutes: 55,
  },
];

export const mockTopics: TopicItem[] = [
  {
    id: 'raft-leader-election',
    moduleId: 'dd-mod-2',
    subjectId: 'distributed-databases',
    title: 'Raft Consensus & Leader Election',
    summary: 'How Raft guarantees election safety using terms, randomized timeouts, and quorum votes.',
    readTimeMinutes: 14,
    masteryPercent: 68,
    completed: false,
  },
  {
    id: 'raft-log-replication',
    moduleId: 'dd-mod-2',
    subjectId: 'distributed-databases',
    title: 'Log Replication & Commit Index',
    summary: 'How AppendEntries RPCs keep follower logs consistent with the elected leader.',
    readTimeMinutes: 16,
    masteryPercent: 45,
    completed: false,
  },
];

export const mockAchievements: AchievementBadge[] = [
  {
    id: 'ach-streak-14',
    label: '14d Streak',
    description: 'Studied for 14 consecutive days.',
    iconName: 'award',
    unlocked: true,
  },
  {
    id: 'ach-quiz-90',
    label: '90% Quiz',
    description: 'Scored 90% or above in a timed sprint.',
    iconName: 'badge-check',
    unlocked: true,
  },
  {
    id: 'ach-note-crafter',
    label: 'Note Crafter',
    description: 'Structured 10 study notes cleanly.',
    iconName: 'sparkles',
    unlocked: true,
  },
];

export const mockRecentActivity: ActivityItem[] = [
  {
    id: 'act-1',
    title: 'B-Trees MCQ Sprint',
    meta: '92% accuracy · 2 hours ago',
    xpGain: 85,
  },
  {
    id: 'act-2',
    title: 'Flashcard Deck: Locks',
    meta: '18 cards reviewed · Yesterday',
    xpGain: 40,
  },
  {
    id: 'act-3',
    title: 'Structured Study Notes',
    meta: 'Raft State Machine · Yesterday',
    xpGain: 20,
  },
];

export const mockMcqQuestions: McqQuestion[] = [
  {
    id: 'mcq-1',
    subjectId: 'distributed-databases',
    topicTitle: 'Raft Consensus',
    prompt:
      'In the Raft consensus algorithm, what happens if a Follower receives no heartbeat from the Leader before its election timeout expires?',
    options: [
      {
        id: 'a',
        label: 'A',
        text: 'It immediately promotes itself to Leader without requesting votes from peers.',
      },
      {
        id: 'b',
        label: 'B',
        text: 'It increments its current term, transitions to Candidate, votes for itself, and sends RequestVote RPCs.',
      },
      {
        id: 'c',
        label: 'C',
        text: 'It discards its uncommitted log entries and enters a passive read-only state.',
      },
      {
        id: 'd',
        label: 'D',
        text: 'It broadcasts an AppendEntries RPC with an empty payload to discover the active Leader.',
      },
    ],
    correctOptionId: 'b',
    explanation:
      'When an election timeout elapses without hearing from a valid Leader, the Follower starts a new election by incrementing its term, voting for itself, and sending RequestVote RPCs to all other servers.',
    difficulty: 'medium',
  },
  {
    id: 'mcq-2',
    subjectId: 'distributed-databases',
    topicTitle: 'Quorums',
    prompt: 'In a Raft cluster with 5 nodes, what is the minimum number of votes required to elect a leader?',
    options: [
      { id: 'a', label: 'A', text: '2 votes' },
      { id: 'b', label: 'B', text: '3 votes' },
      { id: 'c', label: 'C', text: '4 votes' },
      { id: 'd', label: 'D', text: '5 votes' },
    ],
    correctOptionId: 'b',
    explanation: 'A strict majority of N=5 nodes is floor(5/2) + 1 = 3 votes.',
    difficulty: 'easy',
  },
];

export const mockFlashcards: FlashcardItem[] = [
  {
    id: 'fc-1',
    deckId: 'deck-raft',
    deckTitle: 'Distributed Consensus Cards',
    topicRef: 'Topic 2.3',
    prompt:
      'Why does Raft require a Candidate to obtain votes from a strict majority (quorum) of servers before becoming Leader?',
    answer:
      'The Election Safety Property: any two quorums of size > N/2 share at least one overlapping server, which can grant at most one vote per term—preventing split-brain leaders.',
    masteryScore: 88,
    nextReviewLabel: '1 day',
  },
  {
    id: 'fc-2',
    deckId: 'deck-raft',
    deckTitle: 'Distributed Consensus Cards',
    topicRef: 'Topic 2.4',
    prompt: 'What role do randomized election timeouts play in Raft?',
    answer:
      'They reduce the likelihood of split votes by ensuring servers rarely transition to Candidate simultaneously.',
    masteryScore: 76,
    nextReviewLabel: '2 days',
  },
];

export const mockNotesDrafts: NoteDraft[] = [
  {
    id: 'note-1',
    title: 'Raft State Machine Summary',
    subjectTitle: 'Distributed Databases',
    updatedAtLabel: 'Yesterday',
    pageCount: 3,
    status: 'mock-ready',
    previewLines: [
      'States: Follower -> Candidate -> Leader',
      'Election timeout: randomized 150ms–300ms',
      'Safety: at most one leader per term via majority quorum',
    ],
  },
  {
    id: 'note-2',
    title: 'Mutexes vs Semaphores',
    subjectTitle: 'Operating Systems & Concurrency',
    updatedAtLabel: '3 days ago',
    pageCount: 2,
    status: 'draft',
    previewLines: [
      'Mutex enforces strict ownership by locking thread',
      'Counting semaphore coordinates access to N resources',
      'Watch out for priority inversion in real-time schedulers',
    ],
  },
];
