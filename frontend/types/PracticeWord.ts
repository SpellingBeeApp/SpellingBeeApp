export type SpellingPattern =
  | "schwa-vowel"
  | "double-letters"
  | "silent-letters"
  | "tricky-suffix"
  | "foreign-spelling"
  | "vowel-team";

export type PracticeWord = {
  word: string;
  definition: string;
  partOfSpeech?: string;
  sentence?: string;
  origin?: string;
  patterns?: SpellingPattern[];
};

export type Difficulty = "easy" | "medium" | "hard";

export type QuizResult = {
  word: string;
  guess: string;
  correct: boolean;
  timeTaken: number;
};

export type WordBoxEntry = {
  /** 1-5 Leitner box. Higher box = longer gap before this word is due again. */
  box: number;
  /** Epoch ms; the word is due for review once Date.now() >= dueAt. */
  dueAt: number;
  /** Total times this word has ever been answered incorrectly. */
  count: number;
  /** Epoch ms of the most recent attempt (right or wrong). */
  lastSeen: number;
};

export type MistakeType =
  | "dropped-letter"
  | "extra-letter"
  | "swapped-letters"
  | "wrong-letter"
  | "other";

/**
 * Which feature/stage produced an attempt. Required on every new record so
 * cross-feature stats (e.g. a dashboard) can split spelling from vocabulary
 * without guessing — retrofitting this after the fact is much harder than
 * tagging it from day one.
 */
export type AttemptMode = "spelling" | "vocab-produce" | "vocab-recognize" | "vocab-recall";

export type AttemptRecord = {
  word: string;
  mode: AttemptMode;
  /** Spelling-only: which grade/difficulty bucket the word came from. */
  grade?: number;
  difficulty?: Difficulty;
  correct: boolean;
  /** Spelling-only: classified from how the typed guess differed from the word. */
  mistakeType?: MistakeType;
  /** vocab-produce only: 1-5 AI rating of how well the sentence used the word. */
  qualityRating?: number;
  /** vocab-produce only: the AI's feedback and usage tip, kept for later pattern analysis. */
  aiFeedback?: string;
  aiTip?: string;
  timestamp: number;
};

export type PracticeProgress = {
  wordBoxes: Record<string, WordBoxEntry>;
  sessionsCompleted: number;
  history: AttemptRecord[];
  wordsMastered: number;
  /** Curriculum unit id -> epoch ms when every word in it first reached box 2+. */
  completedUnitIds: Record<string, number>;
};
