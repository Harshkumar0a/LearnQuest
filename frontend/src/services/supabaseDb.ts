import { supabase } from '@/lib/supabase';
import { normalizeQuestionHash } from '@/lib/parsers';
import type { LqFlashcard, LqMcq, LqModule, LqSubject, LqTopic } from '@/context/LearnQuestStore';

/**
 * Supabase PostgreSQL repository.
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

export const supabaseDb = {
  isActive(): boolean {
    return supabase !== null;
  },

  // --- SUBJECTS ---
  async fetchSubjects(): Promise<LqSubject[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('subjects')
      .select('id, title, description, category, accent_color')
      .order('sort_order', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      accentColor: row.accent_color,
    }));
  },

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
      id: data.id,
      title: data.title,
      description: data.description,
      category: data.category,
      accentColor: data.accent_color,
    };
  },

  async updateSubject(id: string, patch: Partial<LqSubject>): Promise<void> {
    if (!supabase) return;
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
    if (!supabase) return;
    const { error } = await supabase.from('subjects').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --- MODULES ---
  async fetchModules(): Promise<LqModule[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('modules')
      .select('id, subject_id, title, estimated_minutes, sort_order')
      .order('sort_order', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      subjectId: row.subject_id,
      title: row.title,
      estimatedMinutes: row.estimated_minutes,
      order: row.sort_order,
    }));
  },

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
      id: data.id,
      subjectId: data.subject_id,
      title: data.title,
      estimatedMinutes: data.estimated_minutes,
      order: data.sort_order,
    };
  },

  async deleteModule(id: string): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.from('modules').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --- TOPICS ---
  async fetchTopics(): Promise<LqTopic[]> {
    if (!supabase) return [];
    const [topicsRes, progressRes] = await Promise.all([
      supabase
        .from('topics')
        .select('id, subject_id, module_id, title, summary, subtopics, read_time_minutes, sort_order')
        .order('sort_order', { ascending: true }),
      supabase.from('topic_progress').select('topic_id, completed'),
    ]);

    if (topicsRes.error) throw new Error(topicsRes.error.message);
    const completedSet = new Set(
      (progressRes.data ?? []).filter((p) => p.completed).map((p) => p.topic_id as string),
    );

    return (topicsRes.data ?? []).map((row) => ({
      id: row.id,
      subjectId: row.subject_id,
      moduleId: row.module_id,
      title: row.title,
      summary: row.summary,
      subtopics: row.subtopics ?? [],
      notesText: '',
      practiceText: '',
      youtubeUrls: [],
      images: [],
      readTimeMinutes: row.read_time_minutes,
      completed: completedSet.has(row.id),
      order: row.sort_order,
    }));
  },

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
      id: data.id,
      subjectId: data.subject_id,
      moduleId: data.module_id,
      title: data.title,
      summary: data.summary,
      subtopics: data.subtopics ?? [],
      notesText: '',
      practiceText: '',
      youtubeUrls: [],
      images: [],
      readTimeMinutes: data.read_time_minutes,
      completed: false,
      order: data.sort_order,
    };
  },

  async setTopicCompleted(topicId: string, completed: boolean): Promise<void> {
    if (!supabase) return;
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
    if (!supabase) return;
    const { error } = await supabase.from('topics').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --- MCQs ---
  async fetchMcqs(): Promise<LqMcq[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('mcqs')
      .select(
        'id, subject_id, module_id, topic_id, question_text, correct_label, explanation, difficulty, mcq_options(label, option_text)',
      );
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      subjectId: row.subject_id,
      moduleId: row.module_id ?? undefined,
      topicId: row.topic_id ?? undefined,
      question: row.question_text,
      correctLabel: row.correct_label as 'A' | 'B' | 'C' | 'D',
      explanation: row.explanation,
      difficulty: row.difficulty as 'easy' | 'medium' | 'hard',
      options: ((row.mcq_options as { label: 'A' | 'B' | 'C' | 'D'; option_text: string }[]) ?? [])
        .sort((a, b) => a.label.localeCompare(b.label))
        .map((opt) => ({ label: opt.label, text: opt.option_text })),
    }));
  },

  async insertMcq(input: Omit<LqMcq, 'id'>): Promise<string> {
    if (!supabase) throw new Error('Supabase not active');
    const userId = await requireUserId();
    const { data: mcqRow, error: mcqErr } = await supabase
      .from('mcqs')
      .insert({
        user_id: userId,
        subject_id: input.subjectId,
        module_id: input.moduleId ?? null,
        topic_id: input.topicId ?? null,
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
    return mcqRow.id;
  },

  // --- FLASHCARDS ---
  async fetchFlashcards(): Promise<LqFlashcard[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('flashcards')
      .select('id, subject_id, topic_id, front_text, back_text, ease_factor, interval_days, repetitions, due_at');
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      id: row.id,
      subjectId: row.subject_id,
      topicId: row.topic_id ?? undefined,
      front: row.front_text,
      back: row.back_text,
      easeFactor: Number(row.ease_factor),
      intervalDays: row.interval_days,
      repetitions: row.repetitions,
      dueAt: row.due_at,
    }));
  },

  async createFlashcard(input: { subjectId: string; topicId?: string; front: string; back: string }): Promise<string> {
    if (!supabase) throw new Error('Supabase not active');
    const userId = await requireUserId();
    const { data, error } = await supabase
      .from('flashcards')
      .insert({
        user_id: userId,
        subject_id: input.subjectId,
        topic_id: input.topicId ?? null,
        front_text: input.front,
        back_text: input.back,
      })
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    return data.id;
  },
};
