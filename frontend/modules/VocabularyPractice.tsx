"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Volume2, Check, Lock } from "lucide-react";
import { VOCABULARY_WORDS } from "@/data/vocabularyWords";
import { PracticeWord } from "@/types/PracticeWord";
import { shuffleArray } from "@/helpers/shuffleArray";
import useWordPronunciation from "@/hooks/useWordPronunciation";

const SESSION_SIZE = 8;

type Stage = "learn" | "produce" | "recognize" | "recall";
type Phase = "setup" | "session" | "summary";

type GradeResult = { usesWordCorrectly: boolean; feedback: string };

export default function VocabularyPractice() {
  const [phase, setPhase] = React.useState<Phase>("setup");
  const [words, setWords] = React.useState<PracticeWord[]>([]);
  const [stage, setStage] = React.useState<Stage>("learn");

  const { speak } = useWordPronunciation({ rate: 0.9 });

  const startSession = () => {
    setWords(shuffleArray(VOCABULARY_WORDS).slice(0, SESSION_SIZE));
    setStage("learn");
    setLearnIdx(0);
    setProduceIdx(0);
    setRecallIdx(0);
    setRecallScore(0);
    setRecognizeCorrect(0);
    setPhase("session");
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
    } catch {
      setGradeError(true);
    } finally {
      setGrading(false);
    }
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
      setRecognizeAnswered(null);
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
    if (selected === correct) setRecognizeCorrect((c) => c + 1);
    setRecognizeAnswered({ selected, correct });
    window.setTimeout(() => {
      if (recognizeIdx < words.length - 1) {
        setRecognizeIdx((i) => i + 1);
        setRecognizeAnswered(null);
      } else {
        setStage("recall");
        setRecallIdx(0);
        setRecallScore(0);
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
    } else {
      setRecallWordScore((s) => Math.max(10, s - 10));
      setRecallFeedback("incorrect");
      window.setTimeout(() => setRecallFeedback(null), 1200);
    }
  };

  const nextRecallWord = () => {
    if (recallIdx < words.length - 1) {
      setRecallIdx((i) => i + 1);
    } else {
      setPhase("summary");
    }
  };

  if (phase === "setup") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 pt-safe pb-safe honeycomb-bg">
        <div className="card card-modern rounded-3xl w-full max-w-lg bg-base-100 shadow-2xl">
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
              Learn a word, write your own sentence with it (AI-checked), then a quick
              recognition and recall check make sure it stuck.
            </p>
            <p className="text-xs text-base-content/50">
              {VOCABULARY_WORDS.length} words from &ldquo;100 Words Every Middle Schooler
              Should Know&rdquo;
            </p>
            <button className="btn btn-primary btn-lg rounded-full w-full mt-2" onClick={startSession}>
              Start a Session ({SESSION_SIZE} words) 📖
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "summary") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 pt-safe pb-safe honeycomb-bg">
        <div className="card card-modern rounded-3xl w-full max-w-lg bg-base-100 shadow-2xl">
          <div className="card-body p-5 sm:p-8 space-y-4 text-center">
            <h1 className="text-2xl sm:text-3xl font-bold">🎉 Session Complete!</h1>
            <div className="stats stats-vertical sm:stats-horizontal w-full shadow bg-primary/10 rounded-2xl">
              <div className="stat">
                <div className="stat-title">Recognize score</div>
                <div className="stat-value text-primary">
                  {recognizeCorrect}/{words.length}
                </div>
              </div>
              <div className="stat">
                <div className="stat-title">Recall score</div>
                <div className="stat-value text-primary">{recallScore} pts</div>
              </div>
            </div>
            <div className="flex gap-2">
              <button className="btn btn-primary rounded-full flex-1" onClick={startSession}>
                New Session
              </button>
              <Link href="/" className="btn btn-outline rounded-full flex-1">
                Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen honeycomb-bg flex flex-col">
      <div className="flex-1 overflow-y-auto p-4 pt-safe md:p-6">
        <div className="max-w-xl mx-auto space-y-4 pb-10">
          <div className="flex justify-between items-center">
            <Link href="/" className="btn btn-ghost btn-sm rounded-full">
              ← Home
            </Link>
            <div className="flex gap-1.5">
              {(["learn", "produce", "recognize", "recall"] as Stage[]).map((s, i) => {
                const order: Stage[] = ["learn", "produce", "recognize", "recall"];
                const isDone = order.indexOf(stage) > i;
                const isActive = stage === s;
                return (
                  <span
                    key={s}
                    className={`badge rounded-full ${
                      isDone ? "badge-success" : isActive ? "badge-primary" : "badge-outline"
                    }`}
                  >
                    {i + 1}
                  </span>
                );
              })}
            </div>
          </div>

          {stage === "learn" && currentLearnWord && (
            <div className="card card-modern rounded-3xl bg-base-100 shadow-xl">
              <div className="card-body items-center text-center space-y-3 p-5 sm:p-8">
                <span className="text-sm text-base-content/50">
                  📖 Learn — Card {learnIdx + 1} of {words.length}
                </span>
                <div className="flex items-center gap-2">
                  <h2 className="text-3xl font-bold">{currentLearnWord.word}</h2>
                  <button
                    className="btn btn-circle btn-sm btn-primary"
                    onClick={() => speak(currentLearnWord.word)}
                    aria-label="Hear word"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-sm italic text-secondary font-medium">
                  {currentLearnWord.partOfSpeech}
                </p>
                <p className="max-w-sm">{currentLearnWord.definition}</p>
                {currentLearnWord.sentence && (
                  <p className="text-sm italic text-base-content/60 max-w-sm">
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
          )}

          {stage === "produce" && currentProduceWord && (
            <div className="card card-modern rounded-3xl bg-base-100 shadow-xl">
              <div className="card-body space-y-3 p-5 sm:p-8">
                <span className="text-sm text-base-content/50">
                  ✍️ Produce — Word {produceIdx + 1} of {words.length}
                </span>
                <p className="text-center">
                  Write your own sentence using <b>{currentProduceWord.word}</b>
                </p>
                <p className="text-xs text-center text-base-content/50">
                  Reminder: {currentProduceWord.definition}
                </p>
                <textarea
                  className="textarea textarea-bordered w-full rounded-xl"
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
                    {grading ? "Checking with AI..." : "Check with AI"}
                  </button>
                )}
                {gradeError && (
                  <div className="alert alert-warning rounded-xl">
                    <span>Couldn&apos;t reach the grading service — try again.</span>
                  </div>
                )}
                {gradeResult && (
                  <>
                    <div
                      className={`alert rounded-xl ${
                        gradeResult.usesWordCorrectly ? "alert-success" : "alert-error"
                      }`}
                    >
                      <span>{gradeResult.feedback}</span>
                    </div>
                    <button className="btn btn-primary rounded-full w-full" onClick={nextProduceWord}>
                      {produceIdx === words.length - 1 ? "Start recognition check →" : "Next word →"}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {stage === "recognize" && currentRecognizeWord && (
            <div className="card card-modern rounded-3xl bg-base-100 shadow-xl">
              <div className="card-body space-y-3 p-5 sm:p-8">
                <span className="text-sm text-base-content/50">
                  🎯 Recognize — Question {recognizeIdx + 1} of {words.length}
                </span>
                <p className="text-center">
                  Which word means: <b>&ldquo;{currentRecognizeWord.definition}&rdquo;</b>?
                </p>
                <div className="flex flex-col gap-2">
                  {recognizeOptions.map((option) => {
                    const answered = recognizeAnswered;
                    const isCorrectOption = answered && option === answered.correct;
                    const isWrongSelected = answered && option === answered.selected && option !== answered.correct;
                    return (
                      <button
                        key={option}
                        className={`btn rounded-xl justify-start font-normal ${
                          isCorrectOption
                            ? "btn-success"
                            : isWrongSelected
                              ? "btn-error"
                              : "btn-outline"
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
          )}

          {stage === "recall" && currentRecallWord && (
            <div className="card card-modern rounded-3xl bg-base-100 shadow-xl">
              <div className="card-body items-center text-center space-y-3 p-5 sm:p-8">
                <span className="text-sm text-base-content/50">
                  🔍 Recall — Word {recallIdx + 1} of {words.length} · {recallScore} pts
                </span>
                <p className="italic">{currentRecallWord.partOfSpeech}</p>
                <p className="max-w-sm">{currentRecallWord.definition}</p>
                <div className="flex gap-1.5 flex-wrap justify-center">
                  {currentRecallWord.word.split("").map((letter, i) => (
                    <span
                      key={i}
                      className={`w-8 h-9 rounded-md grid place-items-center font-bold uppercase ${
                        i < recallRevealed
                          ? i === 0
                            ? "bg-primary/20 text-primary-content"
                            : "bg-secondary/20"
                          : "bg-base-200 text-transparent"
                      }`}
                    >
                      {i < recallRevealed ? letter : "•"}
                    </span>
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
                    <div className="alert alert-success rounded-xl">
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
                  <p className="text-sm text-error flex items-center gap-1">
                    <Lock className="h-3 w-3" /> Not quite — try again or use a hint.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
