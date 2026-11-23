"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { BarChart3, Sparkles, Brain } from "lucide-react";
import { loadPracticeProgress, MAX_BOX } from "@/helpers/practiceProgress";
import { computeVocabDashboardStats, VocabDashboardStats } from "@/helpers/vocabDashboardStats";

const MIN_PRODUCE_FOR_INSIGHT = 5;

const formatDueLabel = (dueAt: number): string => {
  const daysUntilDue = Math.ceil((dueAt - Date.now()) / (24 * 60 * 60 * 1000));
  return daysUntilDue <= 0 ? "due now" : `due in ${daysUntilDue}d`;
};

type Insight = { summary: string; recommendation: string };

export default function VocabularyDashboard() {
  const [stats, setStats] = React.useState<VocabDashboardStats | null>(null);
  const [insight, setInsight] = React.useState<Insight | null>(null);
  const [loadingInsight, setLoadingInsight] = React.useState(false);
  const [insightError, setInsightError] = React.useState(false);

  React.useEffect(() => {
    setStats(computeVocabDashboardStats(loadPracticeProgress()));
  }, []);

  const getInsight = async () => {
    if (!stats) return;
    setLoadingInsight(true);
    setInsightError(false);
    try {
      const res = await fetch("/api/vocab-insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          history: stats.recentProduceHistory.map((h) => ({
            word: h.word,
            correct: h.correct,
            qualityRating: h.qualityRating,
            aiFeedback: h.aiFeedback,
            aiTip: h.aiTip,
          })),
        }),
      });
      if (!res.ok) throw new Error("insight failed");
      setInsight(await res.json());
    } catch {
      setInsightError(true);
    } finally {
      setLoadingInsight(false);
    }
  };

  if (!stats) {
    return (
      <div className="min-h-screen honeycomb-bg flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen honeycomb-bg pt-safe pb-safe p-4 md:p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <Link href="/" className="btn btn-ghost btn-sm rounded-full">
            ← Home
          </Link>
          <Link href="/vocabulary" className="btn btn-primary btn-sm rounded-full">
            Vocabulary Builder
          </Link>
        </div>

        <div className="flex flex-col items-center text-center gap-2">
          <Image
            alt="Scripps Spelling Bee Logo"
            src="/sb003.png"
            width={200}
            height={140}
            className="w-32 h-auto"
          />
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-primary" />
            Your Vocabulary Dashboard
          </h1>
          <p className="text-base-content/70 max-w-md">
            Your progress and weak spots across Produce, Recognize, and Recall —
            all based on your own practice history.
          </p>
        </div>

        {stats.totalAttempts === 0 ? (
          <div className="card card-modern rounded-3xl bg-base-100 shadow-xl">
            <div className="card-body items-center text-center p-8 space-y-4">
              <Sparkles className="h-10 w-10 text-secondary" />
              <p className="text-lg font-medium">
                No stats yet — practice a few words first!
              </p>
              <p className="text-base-content/60">
                Your dashboard fills in automatically as you complete Vocabulary
                Builder sessions.
              </p>
              <Link href="/vocabulary" className="btn btn-primary rounded-full">
                Start Practicing
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="stats stats-vertical sm:stats-horizontal w-full shadow bg-primary/10 rounded-2xl">
              <div className="stat">
                <div className="stat-title text-center">Words Practiced</div>
                <div className="stat-value text-center text-primary">
                  {stats.wordsPracticed}
                </div>
              </div>
              <div className="stat">
                <div className="stat-title text-center">Accuracy</div>
                <div className="stat-value text-center text-primary">
                  {stats.overallAccuracy}%
                </div>
              </div>
              <div className="stat">
                <div className="stat-title text-center">Avg. Sentence Quality</div>
                <div className="stat-value text-center text-primary">
                  {stats.averageQualityRating ?? "—"}
                  <span className="text-lg">/5</span>
                </div>
              </div>
              <div className="stat">
                <div className="stat-title text-center">Days Practiced</div>
                <div className="stat-value text-center text-primary">
                  {stats.daysPracticed}
                </div>
              </div>
            </div>

            <div className="card card-modern rounded-3xl bg-base-100 shadow-xl">
              <div className="card-body p-5 sm:p-6 space-y-4">
                <h2 className="card-title flex items-center gap-2">
                  <Brain className="h-5 w-5 text-secondary" />
                  AI Insight
                </h2>

                {stats.recentProduceHistory.length < MIN_PRODUCE_FOR_INSIGHT ? (
                  <p className="text-base-content/60 text-sm">
                    Write a few more Produce sentences (
                    {stats.recentProduceHistory.length}/{MIN_PRODUCE_FOR_INSIGHT} so
                    far) to unlock a personalized AI insight into your patterns.
                  </p>
                ) : !insight ? (
                  <>
                    <p className="text-base-content/70 text-sm">
                      Have Claude look at your last {stats.recentProduceHistory.length}{" "}
                      Produce sentences and find patterns in how you use new words —
                      not just whether you got each one right.
                    </p>
                    <button
                      className="btn btn-secondary rounded-full"
                      onClick={getInsight}
                      disabled={loadingInsight}
                    >
                      {loadingInsight ? (
                        <span className="loading loading-dots loading-sm" />
                      ) : (
                        "🧠 Get My AI Insight"
                      )}
                    </button>
                    {insightError && (
                      <div className="alert alert-warning rounded-xl">
                        <span>Couldn&apos;t reach the insight service — try again.</span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-xl p-4 bg-secondary/10 border border-secondary/30">
                      <p className="text-sm">{insight.summary}</p>
                    </div>
                    <div className="rounded-xl p-4 bg-accent/10 border border-accent/30">
                      <p className="text-xs font-bold uppercase tracking-wide text-accent mb-1">
                        Recommendation
                      </p>
                      <p className="text-sm">{insight.recommendation}</p>
                    </div>
                    <button
                      className="btn btn-ghost btn-sm rounded-full"
                      onClick={() => setInsight(null)}
                    >
                      Ask again
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="card card-modern rounded-3xl bg-base-100 shadow-xl">
              <div className="card-body p-5 sm:p-6 space-y-4">
                <h2 className="card-title">Words to Keep Practicing</h2>
                {stats.wordsNeedingWork.length === 0 ? (
                  <p className="text-base-content/60 text-sm">
                    You&apos;re all caught up — no words currently need review! 🎉
                  </p>
                ) : (
                  <div className="space-y-2">
                    {stats.wordsNeedingWork.map(({ word, count, box, dueAt }) => (
                      <div
                        key={word}
                        className="flex justify-between items-center p-3 bg-base-200 rounded-xl gap-2"
                      >
                        <span className="font-medium">{word}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-base-content/60 whitespace-nowrap">
                            missed {count}x · {formatDueLabel(dueAt)}
                          </span>
                          <div className="flex gap-1">
                            {Array.from({ length: MAX_BOX }).map((_, i) => (
                              <span
                                key={i}
                                className={`w-2 h-2 rounded-full ${
                                  i < box ? "bg-success" : "bg-base-300"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
