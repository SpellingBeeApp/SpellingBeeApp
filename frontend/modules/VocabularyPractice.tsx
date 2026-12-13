"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Volume2, Check, Star, BookOpen, PenSquare, Target, Search, Lightbulb } from "lucide-react";
import { VOCABULARY_WORDS } from "@/data/vocabularyWords";
import { ESL_WORDS } from "@/data/eslWords";
import { PracticeWord } from "@/types/PracticeWord";
import { shuffleArray } from "@/helpers/shuffleArray";
import useWordPronunciation from "@/hooks/useWordPronunciation";
import Confetti from "./PlayerRoom/Confetti";
import VocabCurriculumPicker from "./VocabCurriculumPicker";
import {
  recordAttempt,
  recordCompletedSession,
  recordCorrectAttempt,
  recordMissedWord,
  loadPracticeProgress,
  getDueWords,
  markUnitComplete,
} from "@/helpers/practiceProgress";
import {
  VocabCurriculumUnit,
  canClearVocabUnit,
  getNextVocabUnit,
  isVocabUnitComplete,
} from "@/helpers/vocabCurriculum";

type Stage = "learn" | "produce" | "recognize" | "recall";
type Phase = "setup" | "session" | "summary";
type Track = "middleSchool" | "esl";
type SessionKind = "curriculum" | "review";

const TRACKS: Record<
  Track,
  { label: string; words: PracticeWord[]; description: string; source: string }
> = {
  middleSchool: {
    label: "🐝 Middle School Words",
    words: VOCABULARY_WORDS,
    description: "Spelling-bee-level words for building a stronger vocabulary",
    source:
      "Word list from “100 Words Every Middle Schooler Should Know” (American Heritage Dictionaries). Definitions and example sentences were written for this app, not copied from the book.",
  },
  esl: {
    label: "🌍 ESL Everyday Words",
    words: ESL_WORDS,
    description: "Common everyday words and connectors English learners often mix up",
    source:
      "Words selected from the Oxford 3000 — the core word list used by Oxford's own learner dictionaries and widely referenced by ESL teachers. Definitions and example sentences were written for this app.",
  },
};

type GradeResult = {
  usesWordCorrectly: boolean;
  qualityRating: number;
  feedback: string;
  grammarNote: string | null;
  spellingNote: string | null;
  thinkingNote: string | null;
  tip: string;
};

type UnitResult = {
  unit: VocabCurriculumUnit;
  justCompleted: boolean;
  nextUnit: VocabCurriculumUnit | null;
};

const STAGE_META: Record<Stage, { label: string; icon: typeof BookOpen }> = {
  learn: { label: "Learn", icon: BookOpen },
  produce: { label: "Produce", icon: PenSquare },
  recognize: { label: "Recognize", icon: Target },
  recall: { label: "Recall", icon: Search },
};

const CURRICULUM_STAGE_ORDER: Stage[] = ["learn", "produce", "recognize"];
const REVIEW_STAGE_ORDER: Stage[] = ["recall"];

/** Below this quality rating, offer a rewrite instead of just moving on. */
const RETRY_QUALITY_THRESHOLD = 4;

const cardTransition = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.25, ease: "easeOut" as const },
};

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${n <= rating ? "fill-primary text-primary" : "text-base-300"}`}
        />
      ))}
    </div>
  );
}

export default function VocabularyPractice() {
  const [phase, setPhase] = React.useState<Phase>("setup");
  const [track, setTrack] = React.useState<Track>("middleSchool");
  const [words, setWords] = React.useState<PracticeWord[]>([]);
  const [stage, setStage] = React.useState<Stage>("learn");
  const [kind, setKind] = React.useState<SessionKind>("curriculum");
  const [activeUnit, setActiveUnit] = React.useState<VocabCurriculumUnit | null>(null);
  const [unitResult, setUnitResult] = React.useState<UnitResult | null>(null);
  const [dueCount, setDueCount] = React.useState(0);

  const { speak } = useWordPronunciation({ rate: 0.9 });

  const stageOrder = kind === "review" ? REVIEW_STAGE_ORDER : CURRICULUM_STAGE_ORDER;

  // Due-word count only exists in localStorage — load after mount so the
  // server render and first client render match (same hydration-safe
  // pattern used by PracticeQuiz's progressSummary).
  React.useEffect(() => {
    if (phase !== "setup") return;
    const progress = loadPracticeProgress();
    const trackWords = new Set(TRACKS[track].words.map((w) => w.word));
    setDueCount(getDueWords(progress).filter((word) => trackWords.has(word)).length);
  }, [phase, track]);

  const trackWordMap = React.useMemo(
    () => Object.fromEntries(TRACKS[track].words.map((w) => [w.word, w])),
    [track],
  );

  const beginSession = (sessionWords: PracticeWord[], sessionKind: SessionKind, startStage: Stage) => {
    setWords(sessionWords);
    setKind(sessionKind);
    setStage(startStage);
    setLearnIdx(0);
    setProduceIdx(0);
    setSentence("");
    setGradeResult(null);
    setRecognizeIdx(0);
    setRecognizeCorrect(0);
    setRecognizeAnswered(null);
    setRecallIdx(0);
    setRecallScore(0);
    setUnitResult(null);
    setPhase("session");
  };

  const startUnit = (unit: VocabCurriculumUnit) => {
    const unitWords = unit.words.map((word) => trackWordMap[word]).filter(Boolean);
    if (unitWords.length === 0) return;
    setActiveUnit(unit);
    beginSession(unitWords, "curriculum", "learn");
  };

  const startReview = () => {
    const progress = loadPracticeProgress();
    const trackWords = new Set(TRACKS[track].words.map((w) => w.word));
    const dueWords = getDueWords(progress)
      .filter((word) => trackWords.has(word))
      .map((word) => trackWordMap[word])
      .filter((w): w is PracticeWord => Boolean(w));

    if (dueWords.length === 0) return;
    setActiveUnit(null);
    beginSession(dueWords, "review", "recall");
  };

  const finishCurriculumUnit = () => {
    recordCompletedSession();
    if (activeUnit) {
      const progress = loadPracticeProgress();
      const alreadyComplete = isVocabUnitComplete(progress, activeUnit);
      const justCompleted = !alreadyComplete && canClearVocabUnit(progress, activeUnit);
      if (justCompleted) markUnitComplete(activeUnit.id);

      setUnitResult({
        unit: activeUnit,
        justCompleted,
        nextUnit: justCompleted ? getNextVocabUnit(activeUnit) : null,
      });
    }
    setPhase("summary");
  };

  // ---------------- Learn ----------------
  const [learnIdx, setLearnIdx] = React.useState(0);
  const currentLearnWord = words[learnIdx];

  const goToProduce = () => {
    setStage("produce");
    setProduceIdx(0);
    setSentence("");
    setGradeResult(null);
  };

  // ---------------- Produce (AI-graded) ----------------
  const [produceIdx, setProduceIdx] = React.useState(0);
  const [sentence, setSentence] = React.useState("");
  const [grading, setGrading] = React.useState(false);
  const [gradeResult, setGradeResult] = React.useState<GradeResult | null>(null);
  const [gradeError, setGradeError] = React.useState(false);
  const currentProduceWord = words[produceIdx];

  const checkSentence = async () => {
    if (!currentProduceWord || !sentence.trim()) return;
    setGrading(true);
    setGradeError(false);
    try {
      const res = await fetch("/api/grade-sentence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word: currentProduceWord.word,
          definition: currentProduceWord.definition,
          sentence,
        }),
      });
      if (!res.ok) throw new Error("grading failed");
      const data: GradeResult = await res.json();
      setGradeResult(data);

      if (data.usesWordCorrectly) {
        recordCorrectAttempt(currentProduceWord.word);
      } else {
        recordMissedWord(currentProduceWord.word);
      }
      recordAttempt({
        word: currentProduceWord.word,
        mode: "vocab-produce",
        correct: data.usesWordCorrectly,
        qualityRating: data.qualityRating,
        aiFeedback: data.feedback,
        aiTip: data.tip,
      });
    } catch {
      setGradeError(true);
    } finally {
      setGrading(false);
    }
  };

  const retrySentence = () => {
    setSentence("");
    setGradeResult(null);
    setGradeError(false);
  };

  const nextProduceWord = () => {
    if (produceIdx < words.length - 1) {
      setProduceIdx((i) => i + 1);
      setSentence("");
      setGradeResult(null);
      setGradeError(false);
    } else {
      setStage("recognize");
      setRecognizeIdx(0);
      setRecognizeCorrect(0);
    }
  };

  // ---------------- Recognize (multiple choice) ----------------
  const [recognizeIdx, setRecognizeIdx] = React.useState(0);
  const [recognizeCorrect, setRecognizeCorrect] = React.useState(0);
  const [recognizeAnswered, setRecognizeAnswered] = React.useState<{
    selected: string;
    correct: string;
  } | null>(null);
  const currentRecognizeWord = words[recognizeIdx];

  const recognizeOptions = React.useMemo(() => {
    if (!currentRecognizeWord) return [];
    const distractors = shuffleArray(
      words.filter((w) => w.word !== currentRecognizeWord.word),
    )
      .slice(0, 3)
      .map((w) => w.word);
    return shuffleArray([currentRecognizeWord.word, ...distractors]);
  }, [currentRecognizeWord, words]);

  const answerRecognize = (selected: string) => {
    if (recognizeAnswered || !currentRecognizeWord) return;
    const correct = currentRecognizeWord.word;
    const isCorrect = selected === correct;
    if (isCorrect) setRecognizeCorrect((c) => c + 1);
    setRecognizeAnswered({ selected, correct });

    if (isCorrect) {
      recordCorrectAttempt(correct);
    } else {
      recordMissedWord(correct);
    }
    recordAttempt({ word: correct, mode: "vocab-recognize", correct: isCorrect });
    window.setTimeout(() => {
      if (recognizeIdx < words.length - 1) {
        setRecognizeIdx((i) => i + 1);
        setRecognizeAnswered(null);
      } else {
        finishCurriculumUnit();
      }
    }, 900);
  };

  // ---------------- Recall (reverse-clue, hint-costs-points) ----------------
  const [recallIdx, setRecallIdx] = React.useState(0);
  const [recallRevealed, setRecallRevealed] = React.useState(1);
  const [recallGuess, setRecallGuess] = React.useState("");
  const [recallFeedback, setRecallFeedback] = React.useState<"correct" | "incorrect" | null>(null);
  const [recallScore, setRecallScore] = React.useState(0);
  const [recallWordScore, setRecallWordScore] = React.useState(100);
  const currentRecallWord = words[recallIdx];

  React.useEffect(() => {
    if (stage === "recall") {
      setRecallRevealed(1);
      setRecallGuess("");
      setRecallFeedback(null);
      setRecallWordScore(100);
    }
  }, [stage, recallIdx]);

  const revealRecallHint = () => {
    if (!currentRecallWord) return;
    if (recallRevealed >= currentRecallWord.word.length) return;
    setRecallRevealed((r) => r + 1);
    setRecallWordScore((s) => Math.max(10, s - 20));
  };

  const submitRecall = () => {
    if (!currentRecallWord || recallFeedback) return;
    const isCorrect = recallGuess.trim().toLowerCase() === currentRecallWord.word.toLowerCase();
    if (isCorrect) {
      setRecallScore((s) => s + recallWordScore);
      setRecallRevealed(currentRecallWord.word.length);
      setRecallFeedback("correct");
      recordCorrectAttempt(currentRecallWord.word);
    } else {
      setRecallWordScore((s) => Math.max(10, s - 10));
      setRecallFeedback("incorrect");
      window.setTimeout(() => setRecallFeedback(null), 1200);
      recordMissedWord(currentRecallWord.word);
    }
    recordAttempt({ word: currentRecallWord.word, mode: "vocab-recall", correct: isCorrect });
  };

  const nextRecallWord = () => {
    if (recallIdx < words.length - 1) {
      setRecallIdx((i) => i + 1);
    } else {
      recordCompletedSession();
      setPhase("summary");
    }
  };

  if (phase === "setup") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 pt-safe pb-safe honeycomb-bg">
        <div className="card card-modern rounded-3xl w-full max-w-lg bg-base-100 shadow-2xl animate-fade">
          <div className="card-body p-5 sm:p-8 items-center text-center space-y-4">
            <Link href="/" className="btn btn-ghost btn-sm rounded-full self-start -ml-2 -mb-2">
              ← Home
            </Link>
            <Image
              alt="Scripps Spelling Bee Logo"
              src="/sb003.png"
              width={200}
              height={140}
              className="w-32 h-auto"
            />
            <h1 className="text-2xl sm:text-3xl font-bold">📚 Vocabulary Builder</h1>
            <p className="text-base-content/70">
              Work through the curriculum in order — learn a word, write your own
              sentence with it (AI-checked), then a quick recognition check. Review
              due words later to lock them in for good.
            </p>

            <div className="tabs tabs-boxed grid grid-cols-2 bg-base-200 rounded-full p-1 w-full">
              {(Object.keys(TRACKS) as Track[]).map((t) => (
                <a
                  key={t}
                  className={`tab rounded-full font-semibold text-xs sm:text-sm ${
                    track === t ? "tab-active" : ""
                  }`}
                  onClick={() => setTrack(t)}
                >
                  {TRACKS[t].label}
                </a>
              ))}
            </div>
            <p className="text-xs text-base-content/50">
              {TRACKS[track].words.length} words — {TRACKS[track].description}
            </p>
            <div className="w-full rounded-xl bg-base-200/60 border border-base-300 px-3 py-2 text-left">
              <p className="text-[11px] font-bold uppercase tracking-wide text-base-content/50">
                Where these words come from
              </p>
              <p className="text-xs text-base-content/70 mt-0.5">{TRACKS[track].source}</p>
            </div>

            <div className="w-full">
              <VocabCurriculumPicker track={track} onSelectUnit={startUnit} />
            </div>

            {dueCount > 0 && (
              <button
                className="btn btn-outline btn-secondary rounded-full w-full"
                onClick={startReview}
              >
                📚 Words Due for Review ({dueCount})
              </button>
            )}

            <Link
              href="/vocabulary/dashboard"
              className="link link-hover text-sm text-base-content/60"
            >
              📊 View your vocabulary dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "summary") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 pt-safe pb-safe honeycomb-bg">
        <Confetti />
        <div className="card card-modern rounded-3xl w-full max-w-lg bg-base-100 shadow-2xl animate-fade">
          <div className="card-body p-5 sm:p-8 space-y-4 text-center">
            <h1 className="text-2xl sm:text-3xl font-bold">
              {kind === "review" ? "🎉 Review Complete!" : "🎉 Unit Complete!"}
            </h1>
            <div className="stats stats-vertical sm:stats-horizontal w-full shadow bg-primary/10 rounded-2xl">
              {kind === "curriculum" ? (
                <div className="stat">
                  <div className="stat-title">Recognize score</div>
                  <div className="stat-value text-primary">
                    {recognizeCorrect}/{words.length}
                  </div>
                </div>
              ) : (
                <div className="stat">
                  <div className="stat-title">Recall score</div>
                  <div className="stat-value text-primary">{recallScore} pts</div>
                </div>
              )}
            </div>

            {kind === "curriculum" && activeUnit && (
              <div
                className={`alert rounded-xl ${unitResult?.justCompleted ? "alert-success" : "alert-info"}`}
              >
                <span>
                  {unitResult?.justCompleted
                    ? unitResult.nextUnit
                      ? `📘 Unit ${activeUnit.unitNumber} complete! The next unit is unlocked.`
                      : `📘 Unit ${activeUnit.unitNumber} complete! You've finished this track's curriculum 🎉`
                    : "📘 Use every word correctly at least once to clear this unit and unlock the next one."}
                </span>
              </div>
            )}

            <div className="flex gap-2">
              {kind === "curriculum" && unitResult?.justCompleted && unitResult.nextUnit ? (
                <button
                  className="btn btn-primary rounded-full flex-1"
                  onClick={() => startUnit(unitResult.nextUnit!)}
                >
                  Next Unit →
                </button>
              ) : kind === "curriculum" && !unitResult?.justCompleted ? (
                <button
                  className="btn btn-primary rounded-full flex-1"
                  onClick={() => activeUnit && startUnit(activeUnit)}
                >
                  Try Again
                </button>
              ) : (
                <button
                  className="btn btn-primary rounded-full flex-1"
                  onClick={() => setPhase("setup")}
                >
                  Back to Practice
                </button>
              )}
              <Link href="/" className="btn btn-outline rounded-full flex-1">
                Home
              </Link>
            </div>
            <Link
              href="/vocabulary/dashboard"
              className="link link-hover text-sm text-center text-base-content/60 block"
            >
              📊 View your vocabulary dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen honeycomb-bg flex flex-col">
      <div className="flex-1 overflow-y-auto p-4 pt-safe md:p-6">
        <div className="max-w-xl mx-auto space-y-5 pb-10">
          <div className="flex justify-between items-center">
            <Link href="/" className="btn btn-ghost btn-sm rounded-full">
              ← Home
            </Link>

            {stageOrder.length > 1 && (
              <div className="flex items-center gap-1 bg-base-100/70 rounded-full p-1 shadow-sm">
                {stageOrder.map((s, i) => {
                  const isDone = stageOrder.indexOf(stage) > i;
                  const isActive = stage === s;
                  const Icon = STAGE_META[s].icon;
                  return (
                    <div
                      key={s}
                      className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 transition-colors ${
                        isActive
                          ? "bg-primary text-primary-content"
                          : isDone
                            ? "text-accent"
                            : "text-base-content/30"
                      }`}
                      title={STAGE_META[s].label}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                      <span className="text-[11px] font-bold hidden sm:inline">
                        {STAGE_META[s].label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {kind === "review" ? (
            <div className="badge badge-accent rounded-full gap-1">
              📚 Reviewing words due today
            </div>
          ) : (
            activeUnit && (
              <div className="badge badge-primary rounded-full gap-1">
                📘 Unit {activeUnit.unitNumber}
              </div>
            )
          )}

          <AnimatePresence mode="wait">
            {stage === "learn" && currentLearnWord && (
              <motion.div key={`learn-${learnIdx}`} {...cardTransition}>
                <div className="card card-modern rounded-3xl bg-base-100 shadow-xl">
                  <div className="card-body items-center text-center space-y-3 p-5 sm:p-8">
                    <span className="text-sm text-base-content/50 font-medium">
                      📖 Learn — Card {learnIdx + 1} of {words.length}
                    </span>
                    <div className="flex items-center gap-2 word-reveal">
                      <h2 className="text-3xl font-bold text-primary">{currentLearnWord.word}</h2>
                      <button
                        className="btn btn-circle btn-sm btn-primary shadow-md"
                        onClick={() => speak(currentLearnWord.word)}
                        aria-label="Hear word"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-sm italic text-secondary font-semibold">
                      {currentLearnWord.partOfSpeech}
                    </p>
                    <p className="max-w-sm text-base-content/90">{currentLearnWord.definition}</p>
                    {currentLearnWord.sentence && (
                      <p className="text-sm italic text-base-content/60 max-w-sm bg-base-200/60 rounded-xl px-4 py-2">
                        &ldquo;{currentLearnWord.sentence}&rdquo;
                      </p>
                    )}
                    <div className="flex gap-2 w-full mt-2">
                      <button
                        className="btn rounded-full flex-1"
                        disabled={learnIdx === 0}
                        onClick={() => setLearnIdx((i) => i - 1)}
                      >
                        ← Back
                      </button>
                      <button
                        className="btn btn-primary rounded-full flex-1"
                        onClick={() => {
                          if (learnIdx < words.length - 1) setLearnIdx((i) => i + 1);
                          else goToProduce();
                        }}
                      >
                        {learnIdx === words.length - 1 ? "Start writing →" : "Next →"}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {stage === "produce" && currentProduceWord && (
              <motion.div key={`produce-${produceIdx}`} {...cardTransition}>
                <div className="card card-modern rounded-3xl bg-base-100 shadow-xl">
                  <div className="card-body space-y-3 p-5 sm:p-8">
                    <span className="text-sm text-base-content/50 font-medium">
                      ✍️ Produce — Word {produceIdx + 1} of {words.length}
                    </span>
                    <p className="text-center">
                      Write your own sentence using{" "}
                      <b className="text-primary-content bg-primary/20 px-1.5 py-0.5 rounded-md">
                        {currentProduceWord.word}
                      </b>
                    </p>
                    <p className="text-xs text-center text-base-content/50">
                      Reminder: {currentProduceWord.definition}
                    </p>
                    <textarea
                      className="textarea textarea-bordered w-full rounded-xl focus:textarea-secondary"
                      rows={3}
                      placeholder="Type your sentence..."
                      value={sentence}
                      onChange={(e) => setSentence(e.target.value)}
                      disabled={grading || !!gradeResult}
                    />
                    {!gradeResult && (
                      <button
                        className="btn btn-primary rounded-full w-full"
                        onClick={checkSentence}
                        disabled={!sentence.trim() || grading}
                      >
                        {grading ? (
                          <span className="loading loading-dots loading-sm" />
                        ) : (
                          "Check with AI"
                        )}
                      </button>
                    )}
                    {gradeError && (
                      <div className="alert alert-warning rounded-xl">
                        <span>Couldn&apos;t reach the grading service — try again.</span>
                      </div>
                    )}
                    {gradeResult && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-3"
                      >
                        <div
                          className={`rounded-xl p-4 space-y-2 ${
                            gradeResult.usesWordCorrectly
                              ? "bg-accent/10 border border-accent/30"
                              : "bg-error/10 border border-error/30"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-xs font-bold uppercase tracking-wide ${
                                gradeResult.usesWordCorrectly ? "text-accent" : "text-error"
                              }`}
                            >
                              {gradeResult.usesWordCorrectly ? "Nice work" : "Not quite"}
                            </span>
                            <StarRating rating={gradeResult.qualityRating} />
                          </div>
                          <p className="text-sm">{gradeResult.feedback}</p>
                        </div>
                        {(gradeResult.grammarNote ||
                          gradeResult.spellingNote ||
                          gradeResult.thinkingNote) && (
                          <div className="space-y-1.5">
                            {gradeResult.grammarNote && (
                              <div className="rounded-lg px-3 py-2 bg-info/10 border border-info/30 flex gap-2 text-xs">
                                <span className="font-bold text-info shrink-0">Grammar</span>
                                <span className="text-base-content/80">
                                  {gradeResult.grammarNote}
                                </span>
                              </div>
                            )}
                            {gradeResult.spellingNote && (
                              <div className="rounded-lg px-3 py-2 bg-warning/10 border border-warning/30 flex gap-2 text-xs">
                                <span className="font-bold text-warning shrink-0">Spelling</span>
                                <span className="text-base-content/80">
                                  {gradeResult.spellingNote}
                                </span>
                              </div>
                            )}
                            {gradeResult.thinkingNote && (
                              <div className="rounded-lg px-3 py-2 bg-purple-500/10 border border-purple-500/30 flex gap-2 text-xs">
                                <span className="font-bold text-purple-500 shrink-0">
                                  Think Deeper
                                </span>
                                <span className="text-base-content/80">
                                  {gradeResult.thinkingNote}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                        <div className="rounded-xl p-3 bg-secondary/10 border border-dashed border-secondary/40 flex gap-2">
                          <Lightbulb className="h-4 w-4 shrink-0 text-secondary mt-0.5" />
                          <p className="text-xs text-base-content/80">{gradeResult.tip}</p>
                        </div>
                        {gradeResult.qualityRating < RETRY_QUALITY_THRESHOLD ? (
                          <div className="space-y-2">
                            <button
                              className="btn btn-secondary rounded-full w-full"
                              onClick={retrySentence}
                            >
                              ✏️ Try a New Sentence
                            </button>
                            <button
                              className="btn btn-ghost btn-sm rounded-full w-full"
                              onClick={nextProduceWord}
                            >
                              {produceIdx === words.length - 1
                                ? "Skip to recognition check →"
                                : "Skip to next word →"}
                            </button>
                          </div>
                        ) : (
                          <button className="btn btn-primary rounded-full w-full" onClick={nextProduceWord}>
                            {produceIdx === words.length - 1
                              ? "Start recognition check →"
                              : "Next word →"}
                          </button>
                        )}
                      </motion.div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {stage === "recognize" && currentRecognizeWord && (
              <motion.div key={`recognize-${recognizeIdx}`} {...cardTransition}>
                <div className="card card-modern rounded-3xl bg-base-100 shadow-xl">
                  <div className="card-body space-y-3 p-5 sm:p-8">
                    <span className="text-sm text-base-content/50 font-medium">
                      🎯 Recognize — Question {recognizeIdx + 1} of {words.length}
                    </span>
                    <p className="text-center">
                      Which word means: <b>&ldquo;{currentRecognizeWord.definition}&rdquo;</b>?
                    </p>
                    <div className="flex flex-col gap-2">
                      {recognizeOptions.map((option) => {
                        const answered = recognizeAnswered;
                        const isCorrectOption = answered && option === answered.correct;
                        const isWrongSelected =
                          answered && option === answered.selected && option !== answered.correct;
                        return (
                          <button
                            key={option}
                            className={`btn rounded-xl justify-start font-normal transition-all ${
                              isCorrectOption
                                ? "btn-success"
                                : isWrongSelected
                                  ? "btn-error"
                                  : "btn-outline hover:btn-secondary"
                            }`}
                            disabled={!!answered}
                            onClick={() => answerRecognize(option)}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {stage === "recall" && currentRecallWord && (
              <motion.div key={`recall-${recallIdx}`} {...cardTransition}>
                <div className="card card-modern rounded-3xl bg-base-100 shadow-xl">
                  <div className="card-body items-center text-center space-y-3 p-5 sm:p-8">
                    <span className="text-sm text-base-content/50 font-medium">
                      🔍 Recall — Word {recallIdx + 1} of {words.length} ·{" "}
                      <span className="text-primary font-bold">{recallScore} pts</span>
                    </span>
                    <p className="italic text-secondary font-semibold">
                      {currentRecallWord.partOfSpeech}
                    </p>
                    <p className="max-w-sm">{currentRecallWord.definition}</p>
                    <div className="flex gap-1.5 flex-wrap justify-center">
                      {currentRecallWord.word.split("").map((letter, i) => (
                        <motion.span
                          key={i}
                          animate={i < recallRevealed ? { scale: [1.15, 1] } : {}}
                          transition={{ duration: 0.2 }}
                          className={`w-8 h-9 rounded-md grid place-items-center font-bold uppercase shadow-sm ${
                            i < recallRevealed
                              ? i === 0
                                ? "bg-primary/25 text-primary-content"
                                : "bg-secondary/20"
                              : "bg-base-200 text-transparent"
                          }`}
                        >
                          {i < recallRevealed ? letter : "•"}
                        </motion.span>
                      ))}
                    </div>
                    <button
                      className="btn btn-ghost btn-xs rounded-full"
                      onClick={revealRecallHint}
                      disabled={recallRevealed >= currentRecallWord.word.length || !!recallFeedback}
                    >
                      💡 Reveal next letter (−20 pts)
                    </button>
                    {recallFeedback !== "correct" ? (
                      <div className="join w-full">
                        <input
                          type="text"
                          className="input input-bordered join-item rounded-l-full w-full"
                          placeholder="Type the word"
                          value={recallGuess}
                          onChange={(e) => setRecallGuess(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && submitRecall()}
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="off"
                          spellCheck={false}
                        />
                        <button
                          className="btn btn-primary join-item rounded-r-full"
                          onClick={submitRecall}
                          disabled={!recallGuess.trim()}
                        >
                          Check
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="alert alert-success rounded-xl correct-answer">
                          <Check className="h-4 w-4" />
                          <span>
                            {currentRecallWord.word} — +{recallWordScore} points
                          </span>
                        </div>
                        <button className="btn btn-primary rounded-full w-full" onClick={nextRecallWord}>
                          {recallIdx === words.length - 1 ? "Finish session →" : "Next word →"}
                        </button>
                      </>
                    )}
                    {recallFeedback === "incorrect" && (
                      <p className="text-sm text-error font-medium incorrect-answer rounded-lg px-2">
                        Not quite — try again or use a hint.
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
