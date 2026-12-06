import { VOCABULARY_WORDS } from "@/data/vocabularyWords";
import { ESL_WORDS } from "@/data/eslWords";
import { PracticeProgress } from "@/types/PracticeWord";

export type VocabTrack = "middleSchool" | "esl";

const TRACK_WORDS: Record<VocabTrack, string[]> = {
  middleSchool: VOCABULARY_WORDS.map((w) => w.word),
  esl: ESL_WORDS.map((w) => w.word),
};

export type VocabCurriculumUnit = {
  id: string;
  track: VocabTrack;
  /** 1-based position of this unit within its track. */
  unitNumber: number;
  words: string[];
};

const UNIT_SIZE = 10;

/**
 * A word counts as "learned" for unit-clearing purposes once it's been used
 * correctly at least once (box 2+), same threshold the spelling curriculum
 * uses — long-term retention is the Leitner box's job, not the unit gate's.
 */
export const MIN_BOX_TO_CLEAR_VOCAB_UNIT = 2;

const buildUnits = (track: VocabTrack): VocabCurriculumUnit[] => {
  const words = TRACK_WORDS[track];
  const units: VocabCurriculumUnit[] = [];

  for (let i = 0; i < words.length; i += UNIT_SIZE) {
    units.push({
      id: `vocab-${track}-${units.length + 1}`,
      track,
      unitNumber: units.length + 1,
      words: words.slice(i, i + UNIT_SIZE),
    });
  }

  return units;
};

/** The full per-track curriculum, built once from the static word lists. */
export const VOCAB_CURRICULUM_UNITS: Record<VocabTrack, VocabCurriculumUnit[]> = {
  middleSchool: buildUnits("middleSchool"),
  esl: buildUnits("esl"),
};

export const isVocabUnitComplete = (
  progress: PracticeProgress,
  unit: VocabCurriculumUnit,
): boolean => unit.id in progress.completedUnitIds;

/**
 * Units unlock strictly in order within a track: the first is always open,
 * every other one opens only once the unit directly before it is complete.
 */
export const isVocabUnitUnlocked = (
  progress: PracticeProgress,
  track: VocabTrack,
  unitIndex: number,
): boolean => {
  if (unitIndex === 0) return true;
  const units = VOCAB_CURRICULUM_UNITS[track];
  return isVocabUnitComplete(progress, units[unitIndex - 1]);
};

export const canClearVocabUnit = (
  progress: PracticeProgress,
  unit: VocabCurriculumUnit,
): boolean =>
  unit.words.every(
    (word) => (progress.wordBoxes[word]?.box ?? 0) >= MIN_BOX_TO_CLEAR_VOCAB_UNIT,
  );

export const getNextVocabUnit = (unit: VocabCurriculumUnit): VocabCurriculumUnit | null => {
  const units = VOCAB_CURRICULUM_UNITS[unit.track];
  const index = units.findIndex((u) => u.id === unit.id);
  return units[index + 1] ?? null;
};

export type VocabCurriculumProgressSummary = {
  completedUnits: number;
  totalUnits: number;
  currentUnit: VocabCurriculumUnit | null;
};

/** The first not-yet-complete unit in a track is where the student should pick up. */
export const getVocabCurriculumProgressSummary = (
  progress: PracticeProgress,
  track: VocabTrack,
): VocabCurriculumProgressSummary => {
  const units = VOCAB_CURRICULUM_UNITS[track];
  const completedUnits = units.filter((unit) => isVocabUnitComplete(progress, unit)).length;

  return {
    completedUnits,
    totalUnits: units.length,
    currentUnit: units[completedUnits] ?? null,
  };
};
