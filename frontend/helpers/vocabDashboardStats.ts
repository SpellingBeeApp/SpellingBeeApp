import { VOCABULARY_WORDS } from "@/data/vocabularyWords";
import { ESL_WORDS } from "@/data/eslWords";
import { MAX_BOX } from "@/helpers/practiceProgress";
import { AttemptRecord, PracticeProgress } from "@/types/PracticeWord";

const VOCAB_WORD_SET = new Set(
  [...VOCABULARY_WORDS, ...ESL_WORDS].map((w) => w.word),
);

const VOCAB_MODES = new Set(["vocab-produce", "vocab-recognize", "vocab-recall"]);

export type VocabWordStat = {
  word: string;
  box: number;
  dueAt: number;
  count: number;
};

export type VocabDashboardStats = {
  totalAttempts: number;
  overallAccuracy: number | null;
  wordsPracticed: number;
  averageQualityRating: number | null;
  daysPracticed: number;
  wordsNeedingWork: VocabWordStat[];
  recentProduceHistory: AttemptRecord[];
};

const toLocalDayKey = (timestamp: number): string => {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};

export const computeVocabDashboardStats = (
  progress: PracticeProgress,
): VocabDashboardStats => {
  const history = progress.history.filter((attempt) => VOCAB_MODES.has(attempt.mode));

  const totalAttempts = history.length;
  const totalCorrect = history.filter((attempt) => attempt.correct).length;
  const overallAccuracy =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;

  const wordsPracticed = new Set(history.map((attempt) => attempt.word)).size;

  const produceHistory = history.filter((attempt) => attempt.mode === "vocab-produce");
  const ratings = produceHistory
    .map((attempt) => attempt.qualityRating)
    .filter((r): r is number => typeof r === "number");
  const averageQualityRating =
    ratings.length > 0
      ? Math.round((ratings.reduce((sum, r) => sum + r, 0) / ratings.length) * 10) / 10
      : null;

  const daysPracticed = new Set(history.map((attempt) => toLocalDayKey(attempt.timestamp))).size;

  const wordsNeedingWork: VocabWordStat[] = Object.entries(progress.wordBoxes)
    .filter(
      ([word, entry]) => VOCAB_WORD_SET.has(word) && entry.count > 0 && entry.box < MAX_BOX,
    )
    .map(([word, entry]) => ({
      word,
      box: entry.box,
      dueAt: entry.dueAt,
      count: entry.count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const recentProduceHistory = [...produceHistory]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 30);

  return {
    totalAttempts,
    overallAccuracy,
    wordsPracticed,
    averageQualityRating,
    daysPracticed,
    wordsNeedingWork,
    recentProduceHistory,
  };
};
