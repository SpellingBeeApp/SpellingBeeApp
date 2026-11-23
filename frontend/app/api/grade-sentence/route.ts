import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { NextResponse } from "next/server";

const client = new Anthropic();

const SentenceGradeSchema = z.object({
  usesWordCorrectly: z.boolean(),
  feedback: z.string(),
});

const SYSTEM_PROMPT =
  "You grade a middle-school student's practice sentence for a vocabulary word. " +
  "Check: does the sentence actually use the target word (any normal inflected form is fine), " +
  "and does it use it in a way that fits its real meaning? " +
  "Write feedback as one short, encouraging sentence aimed at a student that age — " +
  "if correct, say what's good about it; if not, explain the mistake without giving away a corrected sentence.";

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
      max_tokens: 300,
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
