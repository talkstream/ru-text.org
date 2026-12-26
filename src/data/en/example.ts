// The paragraph of the home page (src/data/example.ts) for an English reader: the name and the reason of each edit, in the order of the places, and
// what the finished text says. The paragraph itself stays Russian.
export const EXAMPLE_EN: { spots: readonly { name: string; why: string }[]; after: string } = {
  spots: [
    { name: 'an empty opening', why: '“It is important to understand that” tells the reader nothing. Without it the sentence begins with its subject.' },
    { name: 'a hyphen in place of a dash', why: 'Russian uses an em dash between spaces; a hyphen goes only inside a word.' },
    { name: 'a false contrast', why: '“Not just a courier, but two hours”: nobody was arguing about a courier. What matters to the buyer stays.' },
    { name: 'officialese', why: 'Officialese (kantselyarit) is the heavy style of Russian paperwork. “We carry out delivery” hides the action in a noun; the verb says it in one word: “we deliver”.' },
    { name: 'a range', why: 'A range of numbers takes an en dash without spaces.' },
    { name: 'quotation marks', why: 'The main quotation marks in Russian text are guillemets, «\u00A0».' },
  ],
  after: '“Delivery from our bakery is two hours from order to door. We deliver every day; when it rains, add 10 to 15 minutes. On Fridays we bake a loaf called ‘Warm’. Ring us: if it’s hot, we’ll recommend it.”',
};
