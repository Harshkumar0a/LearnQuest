// ============================================================================
// LearnQuest — Deterministic Parsers (Zero AI Required)
// Supports Bulk Syllabus Import, MCQ Import (TXT/CSV/JSON), Flashcard Import
// ============================================================================

export interface ParsedTopic {
  id: string;
  title: string;
  subtopics: string[];
}

export interface ParsedModule {
  id: string;
  title: string;
  topics: ParsedTopic[];
}

export interface ParsedSubject {
  id: string;
  title: string;
  modules: ParsedModule[];
}

const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

/**
 * Parses pasted syllabus text into Subject -> Module -> Topic -> Subtopic.
 * Recognizes headings like:
 *   Subject: ... / # ...
 *   Module 1: ... / Unit 1: ... / ## ...
 *   - Topic / 1. Topic / Topic: ...
 *     - Subtopic (indented or prefixed with *)
 */
export function parseSyllabusText(raw: string): ParsedSubject[] {
  const lines = raw.split(/\r?\n/);
  const subjects: ParsedSubject[] = [];
  let currentSubject: ParsedSubject | null = null;
  let currentModule: ParsedModule | null = null;
  let currentTopic: ParsedTopic | null = null;

  const ensureSubject = () => {
    if (!currentSubject) {
      currentSubject = { id: uid('sub'), title: 'Imported Subject', modules: [] };
      subjects.push(currentSubject);
    }
    return currentSubject;
  };

  const ensureModule = () => {
    const subject = ensureSubject();
    if (!currentModule) {
      currentModule = { id: uid('mod'), title: 'Module 1', topics: [] };
      subject.modules.push(currentModule);
    }
    return currentModule;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const leadingSpaces = rawLine.length - rawLine.trimStart().length;

    // Subject header
    if (/^(subject\s*:|#\s+)/i.test(trimmed)) {
      const title = trimmed.replace(/^(subject\s*:|#\s+)/i, '').trim();
      if (!title) continue;
      currentSubject = { id: uid('sub'), title, modules: [] };
      subjects.push(currentSubject);
      currentModule = null;
      currentTopic = null;
      continue;
    }

    // Module / Unit / Chapter header
    if (/^(module\s*\d*\s*[:.-]?|unit\s*\d*\s*[:.-]?|chapter\s*\d*\s*[:.-]?|##\s+)/i.test(trimmed)) {
      const subject = ensureSubject();
      const title = trimmed.replace(/^(##\s+|(?:module|unit|chapter)\s*\d*\s*[:.-]?\s*)/i, '').trim();
      if (!title) continue;
      currentModule = { id: uid('mod'), title, topics: [] };
      subject.modules.push(currentModule);
      currentTopic = null;
      continue;
    }

    // Subtopic (indented bullet or starts with *)
    if ((leadingSpaces >= 4 || /^\*/.test(trimmed)) && currentTopic) {
      const subTitle = trimmed.replace(/^[-*•\d.)]+\s*/, '').trim();
      if (subTitle) currentTopic.subtopics.push(subTitle);
      continue;
    }

    // Topic
    const topicTitle = trimmed.replace(/^[-*•]\s*/, '').replace(/^\d+[.)]\s*/, '').replace(/^topic\s*:\s*/i, '').trim();
    if (!topicTitle) continue;
    const mod = ensureModule();
    currentTopic = { id: uid('top'), title: topicTitle, subtopics: [] };
    mod.topics.push(currentTopic);
  }

  return subjects;
}

export interface ParsedMcqDraft {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctLabel: 'A' | 'B' | 'C' | 'D' | '';
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  topicHint: string;
  issues: string[];
  isDuplicate: boolean;
}

export function normalizeQuestionHash(question: string): string {
  return question
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function validateMcq(
  draft: Omit<ParsedMcqDraft, 'issues' | 'isDuplicate'>,
  existingHashes: Set<string>,
  seenInBatch: Set<string>,
): ParsedMcqDraft {
  const issues: string[] = [];
  if (!draft.question.trim()) issues.push('Missing question text');
  if (!draft.optionA.trim() || !draft.optionB.trim() || !draft.optionC.trim() || !draft.optionD.trim()) {
    issues.push('All 4 options (A–D) are required');
  }
  if (!draft.correctLabel) {
    issues.push('Missing or uncertain correct answer (will not be auto-invented)');
  }

  const hash = normalizeQuestionHash(draft.question);
  const isDuplicate = Boolean(hash && (existingHashes.has(hash) || seenInBatch.has(hash)));
  if (hash) seenInBatch.add(hash);
  if (isDuplicate) issues.push('Duplicate question detected');

  return { ...draft, issues, isDuplicate };
}

function parseCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseMcqInput(
  raw: string,
  format: 'auto' | 'txt' | 'csv' | 'json',
  existingQuestions: string[],
): ParsedMcqDraft[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const existingHashes = new Set(existingQuestions.map(normalizeQuestionHash).filter(Boolean));
  const seenInBatch = new Set<string>();

  const detectedFormat =
    format !== 'auto'
      ? format
      : trimmed.startsWith('[') || trimmed.startsWith('{')
        ? 'json'
        : trimmed.split(/\r?\n/)[0]?.includes(',') && /^(question|prompt)/i.test(trimmed)
          ? 'csv'
          : 'txt';

  if (detectedFormat === 'json') {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      return arr.map((item) => {
        const rawAnswer = String(item.correctAnswer ?? item.answer ?? item.correct ?? '')
          .trim()
          .toUpperCase();
        const correctLabel: 'A' | 'B' | 'C' | 'D' | '' =
          rawAnswer === 'A' || rawAnswer === 'B' || rawAnswer === 'C' || rawAnswer === 'D'
            ? rawAnswer
            : '';
        const diff = String(item.difficulty ?? 'medium').toLowerCase();
        return validateMcq(
          {
            id: uid('mcq'),
            question: String(item.question ?? item.prompt ?? '').trim(),
            optionA: String(item.optionA ?? item.a ?? item.A ?? item.options?.[0] ?? '').trim(),
            optionB: String(item.optionB ?? item.b ?? item.B ?? item.options?.[1] ?? '').trim(),
            optionC: String(item.optionC ?? item.c ?? item.C ?? item.options?.[2] ?? '').trim(),
            optionD: String(item.optionD ?? item.d ?? item.D ?? item.options?.[3] ?? '').trim(),
            correctLabel,
            explanation: String(item.explanation ?? '').trim(),
            difficulty: diff === 'easy' || diff === 'hard' ? diff : 'medium',
            topicHint: String(item.topic ?? '').trim(),
          },
          existingHashes,
          seenInBatch,
        );
      });
    } catch {
      return [
        {
          id: uid('mcq'),
          question: '',
          optionA: '',
          optionB: '',
          optionC: '',
          optionD: '',
          correctLabel: '',
          explanation: '',
          difficulty: 'medium',
          topicHint: '',
          issues: ['Invalid JSON syntax. Please verify the pasted JSON.'],
          isDuplicate: false,
        },
      ];
    }
  }

  if (detectedFormat === 'csv') {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim());
    const startIdx = /^(question|prompt)/i.test(lines[0] ?? '') ? 1 : 0;
    return lines.slice(startIdx).map((line) => {
      const cols = parseCsvRow(line);
      const ans = (cols[5] ?? '').trim().toUpperCase();
      const correctLabel: 'A' | 'B' | 'C' | 'D' | '' =
        ans === 'A' || ans === 'B' || ans === 'C' || ans === 'D' ? ans : '';
      const diff = (cols[8] ?? 'medium').toLowerCase();
      return validateMcq(
        {
          id: uid('mcq'),
          question: cols[0] ?? '',
          optionA: cols[1] ?? '',
          optionB: cols[2] ?? '',
          optionC: cols[3] ?? '',
          optionD: cols[4] ?? '',
          correctLabel,
          explanation: cols[6] ?? '',
          topicHint: cols[7] ?? '',
          difficulty: diff === 'easy' || diff === 'hard' ? diff : 'medium',
        },
        existingHashes,
        seenInBatch,
      );
    });
  }

  // TXT block parser (blocks separated by blank lines)
  const blocks = trimmed.split(/\n\s*\n+/);
  return blocks
    .map((block) => {
      const lines = block
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      let question = '';
      let optionA = '';
      let optionB = '';
      let optionC = '';
      let optionD = '';
      let correctLabel: 'A' | 'B' | 'C' | 'D' | '' = '';
      let explanation = '';
      let difficulty: 'easy' | 'medium' | 'hard' = 'medium';
      let topicHint = '';

      for (const line of lines) {
        if (/^(q|question|\d+[.)])\s*[:.-]?\s*/i.test(line) && !/^[A-D][.)]\s/i.test(line)) {
          question = question
            ? `${question} ${line}`
            : line.replace(/^(q\d*|question|\d+)[.):\-\s]+/i, '').trim();
        } else if (/^A[.):\s]/i.test(line)) {
          optionA = line.replace(/^A[.):\s]+/i, '').trim();
        } else if (/^B[.):\s]/i.test(line)) {
          optionB = line.replace(/^B[.):\s]+/i, '').trim();
        } else if (/^C[.):\s]/i.test(line)) {
          optionC = line.replace(/^C[.):\s]+/i, '').trim();
        } else if (/^D[.):\s]/i.test(line)) {
          optionD = line.replace(/^D[.):\s]+/i, '').trim();
        } else if (/^(ans|answer|correct)\s*[:=-]/i.test(line)) {
          const val = line.replace(/^(ans|answer|correct)\s*[:=-]\s*/i, '').trim().toUpperCase();
          if (val === 'A' || val === 'B' || val === 'C' || val === 'D') {
            correctLabel = val;
          }
        } else if (/^(exp|explanation)\s*[:=-]/i.test(line)) {
          explanation = line.replace(/^(exp|explanation)\s*[:=-]\s*/i, '').trim();
        } else if (/^difficulty\s*[:=-]/i.test(line)) {
          const d = line.replace(/^difficulty\s*[:=-]\s*/i, '').trim().toLowerCase();
          if (d === 'easy' || d === 'hard') difficulty = d;
        } else if (/^topic\s*[:=-]/i.test(line)) {
          topicHint = line.replace(/^topic\s*[:=-]\s*/i, '').trim();
        } else if (!question) {
          question = line;
        }
      }

      return validateMcq(
        {
          id: uid('mcq'),
          question,
          optionA,
          optionB,
          optionC,
          optionD,
          correctLabel,
          explanation,
          difficulty,
          topicHint,
        },
        existingHashes,
        seenInBatch,
      );
    })
    .filter((item) => item.question || item.optionA || item.optionB);
}

export interface ParsedFlashcardDraft {
  id: string;
  front: string;
  back: string;
  issues: string[];
}

export function parseFlashcardInput(
  raw: string,
  format: 'auto' | 'txt' | 'csv' | 'json',
): ParsedFlashcardDraft[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const detected =
    format !== 'auto'
      ? format
      : trimmed.startsWith('[') || trimmed.startsWith('{')
        ? 'json'
        : trimmed.split(/\r?\n/)[0]?.includes(',') && /^(front|question)/i.test(trimmed)
          ? 'csv'
          : 'txt';

  if (detected === 'json') {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      return arr.map((item) => {
        const front = String(item.front ?? item.question ?? '').trim();
        const back = String(item.back ?? item.answer ?? '').trim();
        const issues: string[] = [];
        if (!front) issues.push('Missing front/question');
        if (!back) issues.push('Missing back/answer');
        return { id: uid('fc'), front, back, issues };
      });
    } catch {
      return [{ id: uid('fc'), front: '', back: '', issues: ['Invalid JSON syntax'] }];
    }
  }

  if (detected === 'csv') {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim());
    const startIdx = /^(front|question)/i.test(lines[0] ?? '') ? 1 : 0;
    return lines.slice(startIdx).map((line) => {
      const cols = parseCsvRow(line);
      const front = cols[0] ?? '';
      const back = cols[1] ?? '';
      const issues: string[] = [];
      if (!front) issues.push('Missing front/question');
      if (!back) issues.push('Missing back/answer');
      return { id: uid('fc'), front, back, issues };
    });
  }

  // TXT: supports "Q: ...\nA: ...", "Front::Back", or "Question | Answer"
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const cards: ParsedFlashcardDraft[] = [];
  let pendingQ = '';

  for (const line of lines) {
    if (line.includes('::') || line.includes('|')) {
      const sep = line.includes('::') ? '::' : '|';
      const [front, ...rest] = line.split(sep);
      const back = rest.join(sep).trim();
      const issues: string[] = [];
      if (!front?.trim()) issues.push('Missing front/question');
      if (!back) issues.push('Missing back/answer');
      cards.push({ id: uid('fc'), front: front?.trim() ?? '', back, issues });
    } else if (/^(q|front|question)\s*[:=-]/i.test(line)) {
      pendingQ = line.replace(/^(q|front|question)\s*[:=-]\s*/i, '').trim();
    } else if (/^(a|back|answer)\s*[:=-]/i.test(line) && pendingQ) {
      const back = line.replace(/^(a|back|answer)\s*[:=-]\s*/i, '').trim();
      cards.push({ id: uid('fc'), front: pendingQ, back, issues: back ? [] : ['Missing back/answer'] });
      pendingQ = '';
    }
  }

  return cards;
}
