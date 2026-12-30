import { mockFlashcards } from '@/data/mockData';
import type { FlashcardItem } from '@/types';

const delay = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));

export const flashcardService = {
  async getDeckCards(deckId?: string): Promise<FlashcardItem[]> {
    await delay(80);
    if (!deckId) {
      return mockFlashcards;
    }
    return mockFlashcards.filter((card) => card.deckId === deckId);
  },
};
