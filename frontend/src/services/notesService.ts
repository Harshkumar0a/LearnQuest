import { mockNotesDrafts } from '@/data/mockData';
import type { NoteDraft } from '@/types';

const delay = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Notes service placeholder.
 * Intentionally does NOT generate real AI images during development.
 */
export const notesService = {
  async listNotes(): Promise<NoteDraft[]> {
    await delay(80);
    return mockNotesDrafts;
  },

  async createMockNoteOutline(title: string, subjectTitle: string): Promise<NoteDraft> {
    await delay(140);
    return {
      id: `note-mock-${Date.now()}`,
      title: title.trim() || 'Untitled Study Note',
      subjectTitle: subjectTitle.trim() || 'General',
      updatedAtLabel: 'Just now',
      pageCount: 1,
      status: 'draft',
      previewLines: [
        'Development mock outline only — no real AI image generated.',
        'Connect Cloudflare Worker + AI provider later to render handwritten sheets.',
      ],
    };
  },
};
