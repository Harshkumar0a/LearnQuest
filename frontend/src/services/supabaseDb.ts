import { supabase } from '@/lib/supabase';
import { normalizeQuestionHash } from '@/lib/parsers';
import type {
  LqFlashcard,
  LqMcq,
  LqModule,
  LqSubject,
  LqTopic,
  LqXpTx,
} from '@/context/LearnQuestStore';

/**
 * Supabase PostgreSQL Repository — Permanent Source of Truth.
 * Every query relies on Supabase Auth JWT + PostgreSQL Row Level Security (RLS).
 * Never uses a service_role key in the browser.
 */
async function requireUserId(): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase client is not active.');
  }
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error('You must be signed in to access your study data.');
  }
  return data.user.id;
}

export function isUuid(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export const supabaseDb = {
  isActive(): boolean {
    return supabase !== null;
  },

  async fetchAllUserData() {
    if (!supabase) return null;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return null;

    const [
      subjectsRes,
      modulesRes,
      topicsRes,
      progressRes,
      mcqsRes,
      flashcardsRes,
      xpTxRes,
      profileRes,
    ] = await Promise.all([
      supabase
        .from('subjects')
        .select('id, title, description, category, accent_color')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('modules')
        .select('id, subject_id, title, estimated_minutes, sort_order')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('topics')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase.from('topic_progress').select('topic_id, completed'),
      supabase
        .from('mcqs')
        .select(
          'id, subject_id, module_id, topic_id, question_text, correct_label, explanation, difficulty, mcq_options(label, option_text)',
        ),
      supabase
        .from('flashcards')
        .select('id, subject_id, topic_id, front_text, back_text, ease_factor, interval_days, repetitions, due_at'),
      supabase
        .from('xp_transactions')
        .select('id, idempotency_key, source_type, amount, description, created_at')
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('profiles')
        .select('xp, streak_days, daily_goal_minutes')
        .eq('id', userData.user.id)
        .maybeSingle(),
    ]);

    if (subjectsRes.error) throw new Error(subjectsRes.error.message);
    if (modulesRes.error) throw new Error(modulesRes.error.message);
    if (topicsRes.error) throw new Error(topicsRes.error.message);

    const completedSet = new Set(
      (progressRes.data ?? []).filter((p) => p.completed).map((p) => String(p.topic_id)),
    );

    const subjects: LqSubject[] = (subjectsRes.data ?? []).map((row) => ({
      id: String(row.id),
      title: String(row.title),
      description: String(row.description ?? ''),
      category: String(row.category ?? 'General'),
      accentColor: String(row.accent_color ?? '#005C55'),
    }));

    const modules: LqModule[] = (modulesRes.data ?? []).map((row) => ({
      id: String(row.id),
      subjectId: String(row.subject_id),
      title: String(row.title),
      estimatedMinutes: Number(row.estimated_minutes ?? 45),
      order: Number(row.sort_order ?? 0),
    }));

    const topics: LqTopic[] = (topicsRes.data ?? []).map((row: Record<string, unknown>) => ({
      id: String(row.id),
      subjectId: String(row.subject_id),
      moduleId: String(row.module_id),
      title: String(row.title),
      summary: String(row.summary ?? ''),
      subtopics: Array.isArray(row.subtopics) ? (row.subtopics as string[]) : [],
      notesText: String(row.notes_text ?? ''),
      practiceText: String(row.practice_text ?? ''),
      youtubeUrls: Array.isArray(row.youtube_urls) ? (row.youtube_urls as string[]) : [],
      images: [],
      readTimeMinutes: Number(row.read_time_minutes ?? 15),
      completed: completedSet.has(String(row.id)),
      order: Number(row.sort_order ?? 0),
    }));

    const mcqs: LqMcq[] = (mcqsRes.data ?? []).map((row) => ({
      id: String(row.id),
      subjectId: String(row.subject_id),
      moduleId: row.module_id ? String(row.module_id) : undefined,
      topicId: row.topic_id ? String(row.topic_id) : undefined,
      question: String(row.question_text),
      correctLabel: row.correct_label as 'A' | 'B' | 'C' | 'D',
      explanation: String(row.explanation ?? ''),
      difficulty: (row.difficulty as 'easy' | 'medium' | 'hard') ?? 'medium',
      options: ((row.mcq_options as { label: 'A' | 'B' | 'C' | 'D'; option_text: string }[]) ?? [])
        .sort((a, b) => a.label.localeCompare(b.label))
        .map((opt) => ({ label: opt.label, text: opt.option_text })),
    }));

    const flashcards: LqFlashcard[] = (flashcardsRes.data ?? []).map((row) => ({
      id: String(row.id),
      subjectId: String(row.subject_id),
      topicId: row.topic_id ? String(row.topic_id) : undefined,
      front: String(row.front_text),
      back: String(row.back_text),
      easeFactor: Number(row.ease_factor ?? 2.5),
      intervalDays: Number(row.interval_days ?? 0),
      repetitions: Number(row.repetitions ?? 0),
      dueAt: String(row.due_at),
    }));

    const xpTransactions: LqXpTx[] = (xpTxRes.data ?? []).map((row) => ({
      id: String(row.id),
      key: String(row.idempotency_key),
      source: String(row.source_type),
      amount: Number(row.amount ?? 0),
      description: String(row.description ?? ''),
      createdAt: String(row.created_at),
    }));

    return {
      subjects,
      modules,
      topics,
      mcqs,
      flashcards,
      xpTransactions,
      xp: Number(profileRes.data?.xp ?? 0),
      streakDays: Number(profileRes.data?.streak_days ?? 0),
      dailyGoalMinutes: Number(profileRes.data?.daily_goal_minutes ?? 60),
    };
  },

  // --- SUBJECTS ---
  async createSubject(input: Omit<LqSubject, 'id'>): Promise<LqSubject> {
    if (!supabase) throw new Error('Supabase not active');
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('subjects')
      .insert({
        user_id: userId,
        title: input.title,
        description: input.description,
        category: input.category,
        accent_color: input.accentColor,
      })
      .select('id, title, description, category, accent_color')
      .single();
    if (error) throw new Error(error.message);
    return {
      id: String(data.id),
      title: String(data.title),
      description: String(data.description ?? ''),
      category: String(data.category ?? 'General'),
      accentColor: String(data.accent_color ?? '#005C55'),
    };
  },

  async updateSubject(id: string, patch: Partial<LqSubject>): Promise<void> {
    if (!supabase || !isUuid(id)) return;
    const { error } = await supabase
      .from('subjects')
      .update({
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.description !== undefined ? { description: patch.description } : {}),
        ...(patch.category !== undefined ? { category: patch.category } : {}),
        ...(patch.accentColor !== undefined ? { accent_color: patch.accentColor } : {}),
      })
      .eq('id', id);
    if (error) throw new Error(error.message);
  },

  async deleteSubject(id: string): Promise<void> {
    if (!supabase || !isUuid(id)) return;
    const { error } = await supabase.from('subjects').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --- MODULES ---
  async createModule(subjectId: string, title: string, estimatedMinutes: number, order: number): Promise<LqModule> {
    if (!supabase) throw new Error('Supabase not active');
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('modules')
      .insert({
        user_id: userId,
        subject_id: subjectId,
        title,
        estimated_minutes: estimatedMinutes,
        sort_order: order,
      })
      .select('id, subject_id, title, estimated_minutes, sort_order')
      .single();
    if (error) throw new Error(error.message);
    return {
      id: String(data.id),
      subjectId: String(data.subject_id),
      title: String(data.title),
      estimatedMinutes: Number(data.estimated_minutes ?? 45),
      order: Number(data.sort_order ?? 0),
    };
  },

  async updateModule(id: string, patch: { title?: string; sort_order?: number }): Promise<void> {
    if (!supabase || !isUuid(id)) return;
    const { error } = await supabase.from('modules').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
  },

  async deleteModule(id: string): Promise<void> {
    if (!supabase || !isUuid(id)) return;
    const { error } = await supabase.from('modules').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --- TOPICS ---
  async createTopic(subjectId: string, moduleId: string, title: string, summary: string, order: number): Promise<LqTopic> {
    if (!supabase) throw new Error('Supabase not active');
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('topics')
      .insert({
        user_id: userId,
        subject_id: subjectId,
        module_id: moduleId,
        title,
        summary,
        sort_order: order,
      })
      .select('id, subject_id, module_id, title, summary, subtopics, read_time_minutes, sort_order')
      .single();
    if (error) throw new Error(error.message);
    return {
      id: String(data.id),
      subjectId: String(data.subject_id),
      moduleId: String(data.module_id),
      title: String(data.title),
      summary: String(data.summary ?? ''),
      subtopics: Array.isArray(data.subtopics) ? (data.subtopics as string[]) : [],
      notesText: '',
      practiceText: '',
      youtubeUrls: [],
      images: [],
      readTimeMinutes: Number(data.read_time_minutes ?? 15),
      completed: false,
      order: Number(data.sort_order ?? 0),
    };
  },

  async updateTopic(id: string, patch: Partial<LqTopic>): Promise<void> {
    if (!supabase || !isUuid(id)) return;
    const payload: Record<string, unknown> = {};
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.summary !== undefined) payload.summary = patch.summary;
    if (patch.readTimeMinutes !== undefined) payload.read_time_minutes = patch.readTimeMinutes;
    if (patch.order !== undefined) payload.sort_order = patch.order;
    if (patch.notesText !== undefined) payload.notes_text = patch.notesText;
    if (patch.practiceText !== undefined) payload.practice_text = patch.practiceText;
    if (patch.youtubeUrls !== undefined) payload.youtube_urls = patch.youtubeUrls;

    if (Object.keys(payload).length === 0) return;
    const { error } = await supabase.from('topics').update(payload).eq('id', id);
    if (error) throw new Error(error.message);
  },

  async setTopicCompleted(topicId: string, completed: boolean): Promise<void> {
    if (!supabase || !isUuid(topicId)) return;
    const userId = await requireUserId();
    const { error } = await supabase.from('topic_progress').upsert(
      {
        user_id: userId,
        topic_id: topicId,
        completed,
        mastery_percent: completed ? 100 : 0,
        last_studied_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,topic_id' },
    );
    if (error) throw new Error(error.message);
  },

  async deleteTopic(id: string): Promise<void> {
    if (!supabase || !isUuid(id)) return;
    const { error } = await supabase.from('topics').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --- MCQs ---
  async insertMcq(input: Omit<LqMcq, 'id'>): Promise<LqMcq> {
    if (!supabase) throw new Error('Supabase not active');
    const userId = await requireUserId();
    const { data: mcqRow, error: mcqErr } = await supabase
      .from('mcqs')
      .insert({
        user_id: userId,
        subject_id: input.subjectId,
        module_id: isUuid(input.moduleId) ? input.moduleId : null,
        topic_id: isUuid(input.topicId) ? input.topicId : null,
        question_text: input.question,
        question_hash: normalizeQuestionHash(input.question),
        correct_label: input.correctLabel,
        explanation: input.explanation,
        difficulty: input.difficulty,
      })
      .select('id')
      .single();
    if (mcqErr) throw new Error(mcqErr.message);

    const { error: optErr } = await supabase.from('mcq_options').insert(
      input.options.map((opt) => ({
        user_id: userId,
        mcq_id: mcqRow.id,
        label: opt.label,
        option_text: opt.text,
      })),
    );
    if (optErr) throw new Error(optErr.message);
    return { ...input, id: String(mcqRow.id) };
  },

  async deleteMcq(id: string): Promise<void> {
    if (!supabase || !isUuid(id)) return;
    const { error } = await supabase.from('mcqs').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --- FLASHCARDS ---
  async createFlashcard(input: {
    subjectId: string;
    topicId?: string;
    front: string;
    back: string;
  }): Promise<LqFlashcard> {
    if (!supabase) throw new Error('Supabase not active');
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('flashcards')
      .insert({
        user_id: userId,
        subject_id: input.subjectId,
        topic_id: isUuid(input.topicId) ? input.topicId : null,
        front_text: input.front,
        back_text: input.back,
      })
      .select('id, subject_id, topic_id, front_text, back_text, ease_factor, interval_days, repetitions, due_at')
      .single();
    if (error) throw new Error(error.message);
    return {
      id: String(data.id),
      subjectId: String(data.subject_id),
      topicId: data.topic_id ? String(data.topic_id) : undefined,
      front: String(data.front_text),
      back: String(data.back_text),
      easeFactor: Number(data.ease_factor ?? 2.5),
      intervalDays: Number(data.interval_days ?? 0),
      repetitions: Number(data.repetitions ?? 0),
      dueAt: String(data.due_at),
    };
  },

  async deleteFlashcard(id: string): Promise<void> {
    if (!supabase || !isUuid(id)) return;
    const { error } = await supabase.from('flashcards').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },
};
