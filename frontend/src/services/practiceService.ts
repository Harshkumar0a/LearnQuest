import { mockMcqQuestions } from '@/data/mockData';
import type { McqQuestion } from '@/types';

const delay = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));

export const practiceService = {
  async getPracticeQuestions(subjectId?: string): Promise<McqQuestion[]> {
    await delay(80);
    if (!subjectId) {
      return mockMcqQuestions;
    }
    return mockMcqQuestions.filter((q) => q.subjectId === subjectId);
  },
};
