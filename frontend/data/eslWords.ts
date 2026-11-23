import { PracticeWord } from "@/types/PracticeWord";

/**
 * 60 words selected from the Oxford 3000 — the core word list Oxford
 * publishes for English learners and that ESL/EFL teachers and dictionaries
 * widely reference (https://www.oxfordlearnersdictionaries.com/wordlists/oxford3000-5000).
 * Every word below was cross-checked against the real published list.
 * Definitions and example sentences are original, written for this app,
 * not copied from Oxford's own materials. Deliberately different in kind
 * from VOCABULARY_WORDS: those are rare, spelling-bee-difficulty words;
 * these are common, everyday words ESL learners frequently misuse or
 * confuse (connectors, frequently-confused descriptive words, and
 * collocational verbs).
 */
export const ESL_WORDS: PracticeWord[] = [
  { word: "however", partOfSpeech: "adverb", definition: "Used to introduce a statement that contrasts with something just said.", sentence: "I wanted to go for a walk; however, it started raining." },
  { word: "eventually", partOfSpeech: "adverb", definition: "After a long time or a lot of effort; in the end.", sentence: "We got lost, but we eventually found the hotel." },
  { word: "although", partOfSpeech: "conjunction", definition: "Despite the fact that; even though.", sentence: "Although it was late, she kept studying." },
  { word: "despite", partOfSpeech: "preposition", definition: "Without being affected by something; even though something is true.", sentence: "Despite the rain, the game continued." },
  { word: "nevertheless", partOfSpeech: "adverb", definition: "In spite of that; even so.", sentence: "The test was hard. Nevertheless, she passed." },
  { word: "furthermore", partOfSpeech: "adverb", definition: "In addition; used to add a new point to what was just said.", sentence: "The plan saves money. Furthermore, it saves time." },
  { word: "meanwhile", partOfSpeech: "adverb", definition: "At the same time as something else is happening.", sentence: "She cooked dinner; meanwhile, he set the table." },
  { word: "therefore", partOfSpeech: "adverb", definition: "For that reason; as a result.", sentence: "The shop was closed; therefore, we went home." },
  { word: "otherwise", partOfSpeech: "adverb", definition: "If not; under different circumstances.", sentence: "Wear a coat, otherwise you'll get cold." },
  { word: "thus", partOfSpeech: "adverb", definition: "In this way; as a result (a bit more formal than 'so').", sentence: "She studied every night, thus improving her grades quickly." },
  { word: "apart", partOfSpeech: "adverb", definition: "Used with 'from' to mean 'except for' or 'not including.'", sentence: "Apart from one small typo, the essay was perfect." },
  { word: "instead", partOfSpeech: "adverb", definition: "In place of something else.", sentence: "I don't want coffee; I'll have tea instead." },
  { word: "though", partOfSpeech: "conjunction", definition: "Despite the fact that (like 'although'); also used informally at the end of a sentence to mean 'however.'", sentence: "I like the city — it's expensive, though." },
  { word: "convenient", partOfSpeech: "adjective", definition: "Easy to use or suited to someone's needs, without causing trouble.", sentence: "The new schedule is more convenient for working parents." },
  { word: "particular", partOfSpeech: "adjective", definition: "Specific; relating to one single thing, not general.", sentence: "I'm looking for a particular shade of blue." },
  { word: "actually", partOfSpeech: "adverb", definition: "Used to say what is really true, especially when it's surprising.", sentence: "I thought the movie was boring, but I actually enjoyed it." },
  { word: "sensible", partOfSpeech: "adjective", definition: "Showing good judgment; practical and reasonable.", sentence: "It was sensible to bring an umbrella." },
  { word: "anxious", partOfSpeech: "adjective", definition: "Feeling worried or nervous about something that might happen.", sentence: "She felt anxious before her driving test." },
  { word: "embarrassed", partOfSpeech: "adjective", definition: "Feeling awkward, ashamed, or self-conscious.", sentence: "He felt embarrassed when he tripped in front of the class." },
  { word: "confident", partOfSpeech: "adjective", definition: "Feeling sure about your own abilities or qualities.", sentence: "She felt confident walking into the interview." },
  { word: "comfortable", partOfSpeech: "adjective", definition: "Physically relaxed, or free from worry.", sentence: "The chair was soft and comfortable." },
  { word: "available", partOfSpeech: "adjective", definition: "Able to be used or obtained; free to do something.", sentence: "The manager isn't available until next week." },
  { word: "essential", partOfSpeech: "adjective", definition: "Completely necessary; extremely important.", sentence: "Water is essential for life." },
  { word: "significant", partOfSpeech: "adjective", definition: "Important enough to notice or have an effect.", sentence: "There was a significant improvement in her grades." },
  { word: "obvious", partOfSpeech: "adjective", definition: "Easy to see or understand; clear.", sentence: "It was obvious he hadn't slept well." },
  { word: "aware", partOfSpeech: "adjective", definition: "Knowing that something exists or is happening.", sentence: "She wasn't aware that the store had closed early." },
  { word: "reliable", partOfSpeech: "adjective", definition: "Able to be trusted to do what is expected.", sentence: "He's a reliable friend who always shows up on time." },
  { word: "efficient", partOfSpeech: "adjective", definition: "Doing something well without wasting time or energy.", sentence: "The new process is much more efficient than the old one." },
  { word: "accurate", partOfSpeech: "adjective", definition: "Correct and exact, with no mistakes.", sentence: "Please give me accurate directions to your house." },
  { word: "appropriate", partOfSpeech: "adjective", definition: "Suitable or correct for a particular situation.", sentence: "Jeans aren't appropriate for a job interview." },
  { word: "enough", partOfSpeech: "adjective", definition: "As much as is needed; sufficient.", sentence: "We don't have enough chairs for everyone." },
  { word: "capable", partOfSpeech: "adjective", definition: "Having the ability or skill to do something.", sentence: "She is capable of solving the problem on her own." },
  { word: "flexible", partOfSpeech: "adjective", definition: "Able to change or adapt easily.", sentence: "My work schedule is flexible, so I can start late." },
  { word: "consistent", partOfSpeech: "adjective", definition: "Always behaving or happening in the same way.", sentence: "He's very consistent — he practices every single day." },
  { word: "reasonable", partOfSpeech: "adjective", definition: "Fair and sensible; within acceptable limits.", sentence: "The price seemed reasonable for such a nice hotel." },
  { word: "achieve", partOfSpeech: "verb", definition: "To successfully complete or reach a goal through effort.", sentence: "She worked hard to achieve her dream of becoming a doctor." },
  { word: "ensure", partOfSpeech: "verb", definition: "To make certain that something happens or is true.", sentence: "Please ensure the door is locked before you leave." },
  { word: "require", partOfSpeech: "verb", definition: "To need something, or to officially demand it.", sentence: "This job requires excellent communication skills." },
  { word: "consider", partOfSpeech: "verb", definition: "To think carefully about something before making a decision.", sentence: "Please consider my offer before you decide." },
  { word: "assume", partOfSpeech: "verb", definition: "To believe something is true without checking or proof.", sentence: "I assumed you already knew about the meeting." },
  { word: "avoid", partOfSpeech: "verb", definition: "To stay away from something, or prevent it from happening.", sentence: "She tried to avoid talking about the accident." },
  { word: "maintain", partOfSpeech: "verb", definition: "To keep something in good condition, or keep a state the same.", sentence: "It's important to maintain a healthy diet." },
  { word: "acquire", partOfSpeech: "verb", definition: "To get or obtain something, often over time.", sentence: "He acquired a lot of new skills during his internship." },
  { word: "obtain", partOfSpeech: "verb", definition: "To get something, usually through effort.", sentence: "You'll need to obtain a permit before building the fence." },
  { word: "recognize", partOfSpeech: "verb", definition: "To know someone or something because you've seen or experienced it before.", sentence: "I almost didn't recognize her with short hair." },
  { word: "manage", partOfSpeech: "verb", definition: "To succeed in doing something difficult, or to be in charge of something.", sentence: "She managed to finish the race despite the rain." },
  { word: "participate", partOfSpeech: "verb", definition: "To take part in an activity or event.", sentence: "All students are encouraged to participate in the discussion." },
  { word: "contribute", partOfSpeech: "verb", definition: "To give something, such as money, help, or ideas, as part of a larger effort.", sentence: "Everyone was asked to contribute an idea for the project." },
  { word: "hesitate", partOfSpeech: "verb", definition: "To pause before doing or saying something because you're unsure.", sentence: "Don't hesitate to ask if you need help." },
  { word: "rely", partOfSpeech: "verb", definition: "To depend on someone or something for help or support.", sentence: "You can rely on her to finish the job on time." },
  { word: "succeed", partOfSpeech: "verb", definition: "To achieve what you were trying to do.", sentence: "With enough practice, you will succeed." },
  { word: "opportunity", partOfSpeech: "noun", definition: "A chance to do something, especially something good.", sentence: "Studying abroad was a great opportunity for her." },
  { word: "experience", partOfSpeech: "noun", definition: "Knowledge or skill gained from doing something, or an event that happens to you.", sentence: "Working at the restaurant was a valuable experience." },
  { word: "environment", partOfSpeech: "noun", definition: "The surroundings or conditions someone lives or works in.", sentence: "A quiet environment helps her focus while studying." },
  { word: "advantage", partOfSpeech: "noun", definition: "A condition or circumstance that puts you in a better position.", sentence: "Speaking two languages gives her an advantage at work." },
  { word: "disadvantage", partOfSpeech: "noun", definition: "A condition that puts you in a worse position; a drawback.", sentence: "Being the youngest in the class was a disadvantage at first." },
  { word: "consequence", partOfSpeech: "noun", definition: "A result or effect of an action, often a negative one.", sentence: "Skipping class had serious consequences for his grades." },
  { word: "achievement", partOfSpeech: "noun", definition: "Something successfully done, especially through skill or effort.", sentence: "Graduating early was a huge achievement for her." },
  { word: "requirement", partOfSpeech: "noun", definition: "Something that is needed or demanded.", sentence: "A high school diploma is a requirement for this job." },
  { word: "circumstance", partOfSpeech: "noun", definition: "A fact or condition connected with an event or situation.", sentence: "Under normal circumstances, the trip takes two hours." },
];
