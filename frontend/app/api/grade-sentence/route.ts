import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { NextResponse } from "next/server";

const client = new Anthropic();

const SentenceGradeSchema = z.object({
  feedback: z.string(),
  grammarNote: z.string().nullable(),
  spellingNote: z.string().nullable(),
  thinkingNote: z.string().nullable(),
  usesWordCorrectly: z.boolean(),
  qualityRating: z.number().int().min(1).max(5),
  tip: z.string(),
});

const SYSTEM_PROMPT =
  "You grade a student's practice sentence for a vocabulary word. The student may be a " +
  "native-English middle schooler or an English-language learner — use the same evaluation " +
  "approach either way, there's no need to tailor tone or strictness by learner type. " +
  "Reason through these fields in order, writing out your reasoning before any verdict: " +
  "feedback: one short, encouraging sentence aimed at a student that age, explaining what's " +
  "good about their use of the target word or what's wrong with it — if wrong, explain the " +
  "mistake without giving away a corrected sentence. " +
  "grammarNote: if the sentence has a grammar mistake (verb tense, subject-verb agreement, " +
  "articles like a/an/the, sentence fragments, run-ons), briefly name and explain it in one " +
  "short sentence; otherwise return null. Ignore the target word's own correctness here — " +
  "that's covered separately. " +
  "spellingNote: if any word in the sentence other than the target word is misspelled, name " +
  "the misspelled word(s) and the likely correct spelling in one short sentence; otherwise " +
  "return null. " +
  "thinkingNote: if the sentence is rote or formulaic and doesn't show real understanding " +
  "(e.g. it just restates the definition, or is extremely generic/vague), suggest one " +
  "concrete way to add detail, context, or a specific scenario; otherwise return null. " +
  "usesWordCorrectly: whether the sentence actually uses the target word (any normal " +
  "inflected form is fine) in a way that fits its real meaning. " +
  "qualityRating: rate 1-5 on how well it demonstrates understanding and natural use of the " +
  "word (1 = doesn't show understanding at all, 5 = clear, natural, well-used). " +
  "tip: one short, concrete tip for using this word well in a sentence — a typical context " +
  "it's used in, a word it often pairs with, or its part of speech — useful whether or not " +
  "they got it right this time.";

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
      max_tokens: 1300,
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
    // Structured-output parse failures (e.g. a truncated response) land here
    // as a plain Error, not an Anthropic.APIError — handle them the same way
    // instead of letting them surface as an uncaught route exception.
    console.error("grade-sentence failed:", error);
    return NextResponse.json(
      { error: "Could not grade this sentence, please try again." },
      { status: 502 },
    );
  }
}
