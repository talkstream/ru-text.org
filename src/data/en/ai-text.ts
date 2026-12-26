// The seventeen tells of /ai-text/ in English: the names and descriptions of src/data/ai-text.ts, the carve-outs of src/data/tells.ts, and what every
// Russian example means. The examples stay Russian. `called`, the name the skill gives a tell in its answer, is taken from tells.ts: it is Russian too.
export const HEADINGS_EN: Readonly<Record<string, string>> = {
  voice: 'The text talks to you',
  substance: 'Many words, little information',
  constructions: 'The same constructions again and again',
  marks: 'Punctuation and rhythm',
};

export interface TellEn {
  name: string;
  see: string;
  before: string;
  after: string;
  /** When the device is no tell; ends with a colon where the pair has an example, and `example` is its meaning. */
  keep: string;
  example?: string;
}

export const TELLS_EN: Readonly<Record<number, TellEn>> = {
  1: { name: 'A thicket of dashes', see: 'More than two dashes in a paragraph, and some of them stand where a colon or a comma would do.',
    before: '“This is — important. He came in — and fell silent. Everything is ready — we can begin.”', after: '“This is important. He came in and fell silent. Everything is ready; we can begin.”',
    keep: 'One or two dashes in a paragraph. A series built on one pattern counts as one:', example: '“There are two reasons. The first is the price. The second is the deadline.” Russian puts a dash in place of “is”.' },
  2: { name: 'Choppy sentences', see: 'One thought is cut into pieces by full stops, and every piece asks for a pause.',
    before: '“It was no accident. It was thought through. Every word.”', after: '“It was no accident: every word was thought through.”',
    keep: 'In fiction it is the author’s own device; in journalism it is fine once or twice in an article.' },
  3: { name: 'Explaining the obvious', see: 'A thought is immediately repeated in other words: “that is”, “to put it simply”. A number is restated in words.',
    before: '“We cut costs by 30%: that is almost a third of the budget.”', after: '“We cut costs by 30%.”',
    keep: 'What follows “that is” is new, and not the same thing in other words.' },
  4: { name: 'Arguing with nobody', see: '“But in fact”, “in practice, however”. There is an objection, but it is unclear to whom.',
    before: '“But in fact the algorithm handles 10,000 requests per second.”', after: '“The algorithm handles 10,000 requests per second.”',
    keep: 'You argue with something the text has already said: a quotation, your own paragraph above, an expectation of the reader that you have named.' },
  5: { name: 'A thing with a will', see: 'A program “does not want” to save a file, a model “has realised” its mistake. Something lifeless is given a will.',
    before: '“The model was forced to generate numbers.”', after: '“The model was given the task of generating numbers.”',
    keep: 'It is an established term:', example: '“The network learns from 10,000 examples.”' },
  6: { name: 'A false contrast', see: 'The author rejects what nobody has said, to make their own point look sharper: “it is not about this, it is about that”.',
    before: '“It is not about the model, it is about the prompt.”', after: '“The prompt decides everything.”',
    keep: 'Both halves carry information:', example: '“It grew not by 2% but by 40%.”' },
  7: { name: 'Self-praise', see: '“No fluff”, “in plain words”, “short and clear”. The virtue is declared, but the author has forgotten to show it.',
    before: '“It works, and without any magic.”', after: '“It works.”',
    keep: '“Without” names something that is really absent:', example: '“The service works without the internet.”' },
  8: { name: 'A line left over from the chat', see: 'The assistant’s own lines have been left in the text: “great question”, “happy to help”, “hope this helps”.',
    before: '“You are absolutely right, and here is why.”', after: '“Here is why.”',
    keep: 'You are answering a real person, and to the point:', example: '“You are right: there is indeed a mistake in the calculation.”' },
  9: { name: 'An empty opening', see: 'The author invites you to look into something or promises to tell you something important. Take the opening away and see whether the text has lost any meaning.',
    before: '“It is important to understand that speed depends on the hardware.”', after: '“Speed depends on the hardware.”',
    keep: 'Steps follow:', example: '“Let us take it step by step. Step 1: open the file.”' },
  10: { name: 'A promise of honesty', see: 'The text calls itself honest: “an honest review”, “the whole truth”, “no sugar-coating”. The text gives no way to check it.',
    before: '“An honest review: why projects fail”', after: '“Why projects fail”',
    keep: '“Honest” describes a thing and can be checked:', example: '“An honest price: 4,900 roubles, delivery included.”' },
  11: { name: 'The obligatory three', see: 'Three adjectives in a row, three items in every list. Take one away: if nothing has changed, it was there for the rhythm.',
    before: '“The process must be transparent, predictable and manageable.”', after: '“The process must be predictable: the deadline is known at the start.”',
    keep: 'There really are three:', example: '“Coffee machines come in three kinds: portafilter, capsule and automatic.”' },
  12: { name: 'A phrase about nothing', see: 'The result “depends on various factors”, the matter “has its own specifics”. Which factors and what specifics, the author does not say.',
    before: '“The result depends on various factors.”', after: '“The result depends on the protocol version and the channel load.”',
    keep: 'The factors are named right there or elsewhere in the text:', example: '“Three things set the delay: distance, channel load and protocol version.”' },
  13: { name: 'Studies without a name', see: '“Scientists have proved”, “experts note”, “it is generally accepted”. Who said it and when, nobody can find out.',
    before: '“Studies show that remote work lowers productivity.”', after: '“According to a survey by Institute X (2025, 1,200 respondents), productivity fell by 8%.”',
    keep: 'The source is named. Your own experience is a source too:', example: '“In my experience, migrations of this size take a week.”' },
  14: { name: 'A chat instead of an article', see: 'Headings ask questions, paragraphs answer them, and the author has no thought of their own. Look at the text as a whole: one sentence will not show it.',
    before: 'A section heading: “And what is an ETag?”', after: 'A section heading: “ETag: when the server answers 304”',
    keep: 'Dialogue is the genre:', example: '“An interview with a developer, question and answer.”' },
  15: { name: 'An article for a search engine', see: 'One and the same phrase stands in the heading, in the first paragraph and further on, where “it” would have done. This tell needs the whole text too.',
    before: '“Buy a coffee machine in Moscow: how to choose a coffee machine for the home”', after: '“How to choose a coffee machine for the home”',
    keep: 'The meaning calls for the repetition:', example: '“A glossary where the term is repeated in every entry”' },
  16: { name: 'An empty “not only… but also”', see: 'The second half promises something more and repeats the first in other words.',
    before: '“The update affects not only the interface but also the look.”', after: '“The update changes the interface.”',
    keep: 'The second half adds something new:', example: '“The discount is not only for individuals but also for sole traders.”' },
  17: { name: 'A comma right before a dash', see: 'Two marks in a row in the middle of a sentence. The rules of Russian allow it, but people rarely write like this.',
    before: '“The report, put together overnight, — on the client’s desk.”', after: '“The report put together overnight is lying on the client’s desk.”',
    keep: 'It is direct speech:', example: '“‘A good question,’ the engineer answered.” Russian sets both marks there.' },
};
