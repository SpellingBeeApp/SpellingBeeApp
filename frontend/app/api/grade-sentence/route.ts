import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { NextResponse } from "next/server";

const client = new Anthropic();

const SentenceGradeSchema = z.object({
  feedback: z.string(),
  usesWordCorrectly: z.boolean(),
  qualityRating: z.number().int().min(1).max(5),
  tip: z.string(),
});

const SYSTEM_PROMPT =
  "You grade a middle-school student's practice sentence for a vocabulary word. " +
  "Check whether the sentence actually uses the target word (any normal inflected " +
  "form is fine) in a way that fits its real meaning. " +
  "Rate the sentence 1-5 on how well it demonstrates understanding and natural use " +
  "of the word (1 = doesn't show understanding at all, 5 = clear, natural, well-used). " +
  "Write feedback as one short, encouraging sentence aimed at a student that age — " +
  "if correct, say what's good about it; if not, explain the mistake without giving " +
  "away a corrected sentence. " +
  "Also give one short, concrete tip for using this word well in a sentence — a typical " +
  "context it's used in, a word it often pairs with, or its part of speech — useful " +
  "whether or not they got it right this time.";

export async function POST(request: Request) {
  const { word, definition, sentence } = await request.json();

  if (
    typeof word !== "string" ||
    typeof definition !== "string" ||
    typeof sentence !== "string" ||
    !sentence.trim()
  ) {
    return NextResponse.json(
      { error: "word, definition, and a non-empty sentence are required" },
      { status: 400 },
    );
  }

  try {
    const response = await client.messages.parse({
      model: "claude-haiku-5-5",
      max_tokens: 700,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Word: ${word}\nDefinition: ${definition}\nStudent's sentence: ${sentence}`,
        },
      ],
      output_config: { format: zodOutputFormat(SentenceGradeSchema) },
    });

    if (!response.parsed_output) {
      return NextResponse.json(
        { error: "Could not grade this sentence, please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json(response.parsed_output);
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      return NextResponse.json(
        { error: "Grading service unavailable, please try again." },
        { status: 502 },
      );
    }
    throw error;
  }
}
