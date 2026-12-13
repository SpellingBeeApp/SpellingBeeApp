import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { NextResponse } from "next/server";

const client = new Anthropic();

const InsightSchema = z.object({
  summary: z.string(),
  recommendation: z.string(),
});

const SYSTEM_PROMPT =
  "You are looking at a student's recent vocabulary practice history — each entry has the " +
  "word they were given, whether they used it correctly in their own sentence, a 1-5 quality " +
  "rating, the feedback they received, and a usage tip. Find a real recurring pattern across " +
  "these entries (e.g. using a word as the wrong part of speech, writing vague sentences that " +
  "don't show real understanding, confusing words with similar meanings, or doing consistently " +
  "well) — don't just restate one entry. " +
  "Write a short, encouraging 2-3 sentence summary of the pattern you notice, aimed at the " +
  "student directly ('you tend to...'). If there's no clear weakness, say so positively. " +
  "Then give one short, concrete, actionable recommendation for what to focus on next.";

type HistoryEntry = {
  word: string;
  correct: boolean;
  qualityRating?: number;
  aiFeedback?: string;
  aiTip?: string;
};

export async function POST(request: Request) {
  const { history } = await request.json();

  if (!Array.isArray(history) || history.length === 0) {
    return NextResponse.json(
      { error: "history must be a non-empty array" },
      { status: 400 },
    );
  }

  const entries: HistoryEntry[] = history.slice(0, 30);
  const formatted = entries
    .map(
      (e, i) =>
        `${i + 1}. Word: "${e.word}" — ${e.correct ? "used correctly" : "used incorrectly"} ` +
        `(${e.qualityRating ?? "?"}/5). Feedback: ${e.aiFeedback ?? "none"}. Tip given: ${e.aiTip ?? "none"}.`,
    )
    .join("\n");

  try {
    const response = await client.messages.parse({
      model: "claude-haiku-5-5",
      max_tokens: 500,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: formatted }],
      output_config: { format: zodOutputFormat(InsightSchema) },
    });

    if (!response.parsed_output) {
      return NextResponse.json(
        { error: "Could not generate an insight, please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json(response.parsed_output);
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      return NextResponse.json(
        { error: "Insight service unavailable, please try again." },
        { status: 502 },
      );
    }
    // Structured-output parse failures (e.g. a truncated response) land here
    // as a plain Error, not an Anthropic.APIError — handle them the same way
    // instead of letting them surface as an uncaught route exception.
    console.error("vocab-insight failed:", error);
    return NextResponse.json(
      { error: "Could not generate an insight, please try again." },
      { status: 502 },
    );
  }
}
