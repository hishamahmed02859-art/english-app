import type { CefrLevel } from '../types/models';

export type PlacementSkill = 'grammar' | 'vocabulary' | 'reading' | 'listening' | 'speaking';

/** How an item is answered: pick an option, hear it and type it, or say it. */
export type PlacementKind = 'choice' | 'listening' | 'speaking';

export interface PlacementQuestion {
  id: string;
  level: CefrLevel;
  /** What the learner reads. For listening this is the instruction, not the sentence. */
  question: string;
  kind: PlacementKind;
  options: string[];
  correctIndex: number;
  skill: PlacementSkill;
  /** Listening only: the sentence the device reads out loud. Never sent to the learner. */
  speakText?: string;
  /** Listening and speaking: the reference answer, used for grading only. */
  expected?: string;
  /** Speaking only: groups of words a passing answer should contain, `a|b` meaning either. */
  keywords?: string[];
}

/**
 * Bumped whenever the bank's contents change. It is part of the per-user seed, so
 * a learner keeps the same paper across requests, and everyone gets a new one
 * together when the bank itself changes.
 */
export const PLACEMENT_BANK_VERSION = 3;

/** Level spread for the ten multiple-choice items. */
export const CHOICE_DRAW: Array<{ level: CefrLevel; count: number }> = [
  { level: 'A0', count: 2 },
  { level: 'A1', count: 2 },
  { level: 'A2', count: 2 },
  { level: 'B1', count: 2 },
  { level: 'B2', count: 1 },
  { level: 'C1', count: 1 },
];

/** One speaking item and one listening item from each of these levels. */
export const ORAL_DRAW: CefrLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2'];

/**
 * Offline question set. It is the safety net for the AI generator: the test has
 * to work even when the free AI tier is rate-limited or the key is missing.
 */
export const PLACEMENT_BANK: PlacementQuestion[] = [
  { id: 'a01', level: 'A0', skill: 'grammar', kind: 'choice', question: 'I ___ from Egypt.', options: ['am', 'is', 'are', 'be'], correctIndex: 0 },
  { id: 'a02', level: 'A0', skill: 'vocabulary', kind: 'choice', question: 'Which one is a colour?', options: ['blue', 'table', 'water', 'hand'], correctIndex: 0 },
  { id: 'a03', level: 'A0', skill: 'vocabulary', kind: 'choice', question: 'How many letters are there in the English alphabet?', options: ['24', '25', '26', '27'], correctIndex: 2 },
  { id: 'a04', level: 'A0', skill: 'grammar', kind: 'choice', question: 'This is ___ apple.', options: ['a', 'an', 'the', 'some'], correctIndex: 1 },
  { id: 'a05', level: 'A0', skill: 'vocabulary', kind: 'choice', question: 'Which word is a greeting?', options: ['Hello', 'Chair', 'Seven', 'Blue'], correctIndex: 0 },
  { id: 'a06', level: 'A0', skill: 'grammar', kind: 'choice', question: "___ are you? - I'm fine, thank you.", options: ['What', 'How', 'Who', 'Where'], correctIndex: 1 },
  { id: 'a07', level: 'A0', skill: 'grammar', kind: 'choice', question: "The plural of 'book' is ___.", options: ['book', 'books', 'bookes', 'bookies'], correctIndex: 1 },
  { id: 'a08', level: 'A0', skill: 'reading', kind: 'choice', question: 'Ali is ten years old. He is a student. How old is Ali?', options: ['nine', 'ten', 'eleven', 'twelve'], correctIndex: 1 },
  { id: 'f01', level: 'A1', skill: 'grammar', kind: 'choice', question: 'She ___ a teacher.', options: ['are', 'is', 'am', 'be'], correctIndex: 1 },
  { id: 'f02', level: 'A1', skill: 'grammar', kind: 'choice', question: 'This is my brother. ___ name is Omar.', options: ['His', 'Her', 'He', 'Him'], correctIndex: 0 },
  { id: 'f03', level: 'A1', skill: 'grammar', kind: 'choice', question: 'I ___ coffee every morning.', options: ['drinks', 'drink', 'drinking', 'drank'], correctIndex: 1 },
  { id: 'f04', level: 'A1', skill: 'vocabulary', kind: 'choice', question: "Which word means 'very good'?", options: ['terrible', 'slow', 'excellent', 'cheap'], correctIndex: 2 },
  { id: 'f05', level: 'A2', skill: 'grammar', kind: 'choice', question: 'They ___ to the cinema last night.', options: ['go', 'gone', 'went', 'going'], correctIndex: 2 },
  { id: 'f06', level: 'A2', skill: 'grammar', kind: 'choice', question: "There isn't ___ milk in the fridge.", options: ['many', 'some', 'any', 'a'], correctIndex: 2 },
  { id: 'f07', level: 'A2', skill: 'grammar', kind: 'choice', question: "I've lived here ___ 2019.", options: ['for', 'since', 'from', 'during'], correctIndex: 1 },
  { id: 'f08', level: 'A2', skill: 'vocabulary', kind: 'choice', question: 'A person who repairs cars is a ___.', options: ['baker', 'dentist', 'mechanic', 'pilot'], correctIndex: 2 },
  { id: 'f09', level: 'B1', skill: 'grammar', kind: 'choice', question: "If it ___ tomorrow, we'll stay at home.", options: ['will rain', 'rains', 'rained', 'is raining'], correctIndex: 1 },
  { id: 'f10', level: 'B1', skill: 'grammar', kind: 'choice', question: 'She asked me ___ I had finished the report.', options: ['that', 'what', 'if', 'which'], correctIndex: 2 },
  { id: 'f11', level: 'B1', skill: 'grammar', kind: 'choice', question: 'The project ___ by the end of the month.', options: ['will finish', 'finishes', 'is finishing', 'will be finished'], correctIndex: 3 },
  { id: 'f12', level: 'B1', skill: 'reading', kind: 'choice', question: 'Ahmed works in a bank. He starts at 8 a.m. and finishes at 4 p.m. What time does he finish work?', options: ['8 a.m.', '12 p.m.', '4 p.m.', '5 p.m.'], correctIndex: 2 },
  { id: 'f13', level: 'B2', skill: 'grammar', kind: 'choice', question: 'Had I known about the traffic, I ___ earlier.', options: ['would leave', 'had left', 'will leave', 'would have left'], correctIndex: 3 },
  { id: 'f14', level: 'B2', skill: 'grammar', kind: 'choice', question: "She's the kind of manager ___ decisions quickly.", options: ['who make', 'which make', 'who makes', 'that make'], correctIndex: 2 },
  { id: 'f15', level: 'B2', skill: 'vocabulary', kind: 'choice', question: "Choose the best synonym for 'reluctant'.", options: ['eager', 'unwilling', 'certain', 'proud'], correctIndex: 1 },
  { id: 'f16', level: 'B2', skill: 'reading', kind: 'choice', question: 'The proposal was met with lukewarm support, and the board postponed the vote until further notice. What happened to the vote?', options: ['It was approved', 'It was rejected', 'It was cancelled', 'It was delayed'], correctIndex: 3 },
  { id: 'f17', level: 'C1', skill: 'grammar', kind: 'choice', question: 'No sooner ___ the room than the phone rang.', options: ['he had entered', 'did he enter', 'had he entered', 'he entered'], correctIndex: 2 },
  { id: 'f18', level: 'C1', skill: 'vocabulary', kind: 'choice', question: 'The findings are ___ with the earlier study, though the sample was smaller.', options: ['consistent', 'consisted', 'persistent', 'insistent'], correctIndex: 0 },
  { id: 'g01', level: 'A1', skill: 'grammar', kind: 'choice', question: 'This is my sister. ___ name is Mona.', options: ['His', 'Her', 'Their', 'Your'], correctIndex: 1 },
  { id: 'g02', level: 'A1', skill: 'vocabulary', kind: 'choice', question: 'Where do you usually buy food? At the ___.', options: ['supermarket', 'hospital', 'library', 'airport'], correctIndex: 0 },
  { id: 'g03', level: 'A1', skill: 'grammar', kind: 'choice', question: 'There ___ two chairs in the room.', options: ['is', 'are', 'am', 'be'], correctIndex: 1 },
  { id: 'g04', level: 'A1', skill: 'reading', kind: 'choice', question: 'Sara gets up at seven. She eats bread and drinks tea, then she goes to work. What does Sara drink?', options: ['water', 'juice', 'tea', 'milk'], correctIndex: 2 },
  { id: 'g05', level: 'A2', skill: 'grammar', kind: 'choice', question: 'I ___ to Alexandria last summer.', options: ['go', 'went', 'gone', 'going'], correctIndex: 1 },
  { id: 'g06', level: 'A2', skill: 'grammar', kind: 'choice', question: 'She is ___ than her brother.', options: ['tall', 'taller', 'tallest', 'more tall'], correctIndex: 1 },
  { id: 'g07', level: 'A2', skill: 'vocabulary', kind: 'choice', question: "If you don't understand a word, look it up in a ___.", options: ['dictionary', 'calendar', 'receipt', 'ticket'], correctIndex: 0 },
  { id: 'g08', level: 'A2', skill: 'reading', kind: 'choice', question: 'Ahmed wanted a new phone, but the shop was closed, so he went home and ordered it online. Where did he buy the phone?', options: ['at the shop', 'online', 'at the market', 'from a friend'], correctIndex: 1 },
  { id: 'g09', level: 'B1', skill: 'grammar', kind: 'choice', question: 'By the time we arrived, the film ___.', options: ['started', 'has started', 'had started', 'was starting'], correctIndex: 2 },
  { id: 'g10', level: 'B1', skill: 'grammar', kind: 'choice', question: "I'm looking forward to ___ you again.", options: ['see', 'seeing', 'saw', 'seen'], correctIndex: 1 },
  { id: 'g11', level: 'B1', skill: 'vocabulary', kind: 'choice', question: 'The manager asked for a ___ of the report before the meeting.', options: ['summary', 'summarise', 'summarised', 'summarising'], correctIndex: 0 },
  { id: 'g12', level: 'B1', skill: 'reading', kind: 'choice', question: 'Nour has worked at the bank for six years. Next month she starts a new job at a school. She says she will miss her colleagues but not the long hours. Why is she leaving the bank?', options: ['She dislikes her colleagues', 'The hours are long', 'The pay is low', 'She wants to study'], correctIndex: 1 },
  { id: 'g13', level: 'B2', skill: 'grammar', kind: 'choice', question: 'If she ___ harder, she would have passed the exam.', options: ['studied', 'had studied', 'studies', 'would study'], correctIndex: 1 },
  { id: 'g14', level: 'B2', skill: 'grammar', kind: 'choice', question: 'The proposal, ___ was submitted last week, needs revision.', options: ['that', 'which', 'who', 'what'], correctIndex: 1 },
  { id: 'g15', level: 'B2', skill: 'vocabulary', kind: 'choice', question: 'She was ___ to hear that the flight had been cancelled.', options: ['disappointed', 'disappointing', 'disappoint', 'disappointment'], correctIndex: 0 },
  { id: 'g16', level: 'B2', skill: 'reading', kind: 'choice', question: 'The council approved the new cycle lanes, arguing they would cut traffic in the city centre. Shop owners, however, worry that fewer parking spaces will keep customers away. What is the shop owners concern?', options: ['more traffic', 'fewer customers', 'higher taxes', 'more noise'], correctIndex: 1 },
  { id: 'g17', level: 'C1', skill: 'grammar', kind: 'choice', question: 'Not until the results were published ___ the extent of the problem.', options: ['we realised', 'did we realise', 'we had realised', 'had we realised'], correctIndex: 1 },
  { id: 'g18', level: 'C1', skill: 'vocabulary', kind: 'choice', question: 'The evidence was ___; no single conclusion could be drawn from it.', options: ['inconclusive', 'decisive', 'definitive', 'conclusive'], correctIndex: 0 },
  { id: 'a09', level: 'A0', skill: 'vocabulary', kind: 'choice', question: 'Which word is a number?', options: ['six', 'door', 'red', 'milk'], correctIndex: 0 },
  { id: 'a10', level: 'A0', skill: 'grammar', kind: 'choice', question: 'She ___ a doctor.', options: ['am', 'is', 'are', 'be'], correctIndex: 1 },
  { id: 'a11', level: 'A0', skill: 'vocabulary', kind: 'choice', question: "The opposite of 'big' is ___.", options: ['small', 'tall', 'long', 'new'], correctIndex: 0 },
  { id: 'a12', level: 'A0', skill: 'reading', kind: 'choice', question: 'Mona has a cat. The cat is black. What colour is the cat?', options: ['white', 'black', 'brown', 'grey'], correctIndex: 1 },
  { id: 'a13', level: 'A1', skill: 'grammar', kind: 'choice', question: '___ your name? - My name is Sara.', options: ['What', 'What is', 'How is', 'Who'], correctIndex: 1 },
  { id: 'a14', level: 'A1', skill: 'vocabulary', kind: 'choice', question: 'I am thirsty. I want some ___.', options: ['water', 'bread', 'shoes', 'paper'], correctIndex: 0 },
  { id: 'a15', level: 'A1', skill: 'grammar', kind: 'choice', question: 'They ___ football every Friday.', options: ['plays', 'play', 'playing', 'played'], correctIndex: 1 },
  { id: 'a16', level: 'A1', skill: 'reading', kind: 'choice', question: 'Tom is from London. He speaks English and a little French. What language does Tom speak a little?', options: ['Arabic', 'French', 'Spanish', 'German'], correctIndex: 1 },
  { id: 'a17', level: 'C1', skill: 'grammar', kind: 'choice', question: 'Scarcely ___ the announcement when the phones began to ring.', options: ['had she made', 'she had made', 'did she make', 'she made'], correctIndex: 0 },
  { id: 'a18', level: 'C1', skill: 'vocabulary', kind: 'choice', question: "The report's conclusions were ___ by later research, which reached the opposite result.", options: ['corroborated', 'undermined', 'endorsed', 'echoed'], correctIndex: 1 },
  { id: 'a19', level: 'C1', skill: 'grammar', kind: 'choice', question: 'It is essential that every applicant ___ the form in person.', options: ['submits', 'submit', 'submitted', 'will submit'], correctIndex: 1 },
  { id: 'a20', level: 'C1', skill: 'vocabulary', kind: 'choice', question: "Choose the word closest in meaning to 'tenuous'.", options: ['fragile', 'obvious', 'generous', 'frequent'], correctIndex: 0 },
  { id: 'b01', level: 'A2', skill: 'grammar', kind: 'choice', question: 'She ___ TV when I called her.', options: ['watched', 'was watching', 'watches', 'is watching'], correctIndex: 1 },
  { id: 'b02', level: 'A2', skill: 'grammar', kind: 'choice', question: 'Have you ___ finished your homework?', options: ['yet', 'already', 'still', 'ago'], correctIndex: 1 },
  { id: 'b03', level: 'A2', skill: 'vocabulary', kind: 'choice', question: 'My brother is a ___; he cooks in a restaurant.', options: ['chef', 'driver', 'nurse', 'farmer'], correctIndex: 0 },
  { id: 'b04', level: 'A2', skill: 'reading', kind: 'choice', question: 'Layla studies English every evening for one hour. On Fridays she takes a break. How often does Layla study English?', options: ['every day except Friday', 'only on Friday', 'twice a week', 'never'], correctIndex: 0 },
  { id: 'b05', level: 'B1', skill: 'grammar', kind: 'choice', question: "He hasn't seen his cousins ___ last summer.", options: ['for', 'since', 'from', 'ago'], correctIndex: 1 },
  { id: 'b06', level: 'B1', skill: 'grammar', kind: 'choice', question: 'You ___ take an umbrella; it looks like rain.', options: ['should', 'would', 'might', 'could'], correctIndex: 0 },
  { id: 'b07', level: 'B1', skill: 'vocabulary', kind: 'choice', question: 'The train was ___ because of the storm, so we waited two hours.', options: ['delayed', 'refused', 'escaped', 'reduced'], correctIndex: 0 },
  { id: 'b08', level: 'B1', skill: 'reading', kind: 'choice', question: 'The museum is free on the first Sunday of every month. On other days tickets cost 50 pounds. When can you visit for free?', options: ['every Sunday', 'on the first Sunday of the month', 'on Fridays', 'any weekday'], correctIndex: 1 },
  { id: 'b09', level: 'B2', skill: 'grammar', kind: 'choice', question: 'She spoke as though she ___ the answer all along.', options: ['knows', 'knew', 'had known', 'has known'], correctIndex: 2 },
  { id: 'b10', level: 'B2', skill: 'grammar', kind: 'choice', question: 'The more you practise, ___ you become.', options: ['the better', 'better', 'the best', 'the good'], correctIndex: 0 },
  { id: 'b11', level: 'B2', skill: 'vocabulary', kind: 'choice', question: 'The two accounts of the accident were ___, so the police asked for witnesses.', options: ['consistent', 'contradictory', 'identical', 'clear'], correctIndex: 1 },
  { id: 'b12', level: 'B2', skill: 'reading', kind: 'choice', question: 'Although the new policy was intended to cut costs, administrative spending rose by a fifth in its first year. What happened to administrative spending?', options: ['It fell', 'It stayed the same', 'It rose by 20%', 'It doubled'], correctIndex: 2 },
  { id: 'c01', level: 'C1', skill: 'grammar', kind: 'choice', question: 'Little ___ that the decision would change everything.', options: ['he knew', 'did he know', 'he did know', 'knew he'], correctIndex: 1 },
  { id: 'c02', level: 'C1', skill: 'grammar', kind: 'choice', question: 'The committee recommended that the scheme ___ without delay.', options: ['is implemented', 'be implemented', 'will be implemented', 'was implemented'], correctIndex: 1 },
  { id: 'c03', level: 'C1', skill: 'vocabulary', kind: 'choice', question: 'Her tone was ___; it was impossible to tell whether she approved.', options: ['candid', 'ambiguous', 'forthright', 'blunt'], correctIndex: 1 },
  { id: 'c04', level: 'C1', skill: 'reading', kind: 'choice', question: "The study followed 400 participants over a decade. Although the treatment group showed early gains, the difference between the groups had all but disappeared by year ten. What does the study suggest about the treatment's effect?", options: ['It lasted', 'It faded over time', 'It grew stronger', 'It was harmful'], correctIndex: 1 },
];

/**
 * Speaking items. The learner presses the mic and talks; the transcript is graded
 * against what the task asks for at that level, not against the exact wording.
 * Four per level so two accounts can be given different prompts.
 */
export const SPEAKING_BANK: PlacementQuestion[] = [
  { id: 's-a0-1', level: 'A0', kind: 'speaking', skill: 'speaking', question: 'Introduce yourself: say your name and where you are from.', options: [], correctIndex: -1, expected: 'My name is Ahmed and I am from Egypt.', keywords: ['name', 'from'] },
  { id: 's-a0-2', level: 'A0', kind: 'speaking', skill: 'speaking', question: 'Say what you do every day.', options: [], correctIndex: -1, expected: 'I go to work every day.', keywords: ['every', 'day'] },
  { id: 's-a0-3', level: 'A0', kind: 'speaking', skill: 'speaking', question: 'Say three things you have in your room.', options: [], correctIndex: -1, expected: 'I have a bed, a chair and a table in my room.', keywords: ['have'] },
  { id: 's-a0-4', level: 'A0', kind: 'speaking', skill: 'speaking', question: 'Greet someone and ask how they are.', options: [], correctIndex: -1, expected: 'Hello, how are you today?', keywords: ['how', 'you'] },
  { id: 's-a1-1', level: 'A1', kind: 'speaking', skill: 'speaking', question: 'Tell me about your family in two or three sentences.', options: [], correctIndex: -1, expected: 'I live with my family. I have two brothers and one sister.', keywords: ['family'] },
  { id: 's-a1-2', level: 'A1', kind: 'speaking', skill: 'speaking', question: 'Say what you did last weekend.', options: [], correctIndex: -1, expected: 'Last weekend I visited my friend and we had lunch together.', keywords: ['last|weekend'] },
  { id: 's-a1-3', level: 'A1', kind: 'speaking', skill: 'speaking', question: 'Describe your job or your study in two sentences.', options: [], correctIndex: -1, expected: 'I am an accountant. I work with numbers every day.', keywords: ['work|study|student'] },
  { id: 's-a1-4', level: 'A1', kind: 'speaking', skill: 'speaking', question: 'Say what you want to do next year.', options: [], correctIndex: -1, expected: 'Next year I want to improve my English and change my job.', keywords: ['want'] },
  { id: 's-a2-1', level: 'A2', kind: 'speaking', skill: 'speaking', question: 'Describe your last holiday: where you went and how long you stayed.', options: [], correctIndex: -1, expected: 'Last year I travelled to Alexandria and stayed for a week.', keywords: ['went|travelled|visited', 'stayed|days|week'] },
  { id: 's-a2-2', level: 'A2', kind: 'speaking', skill: 'speaking', question: 'Explain how you travel to work and why you choose that way.', options: [], correctIndex: -1, expected: 'I take the bus to work because it is cheaper than a taxi.', keywords: ['because'] },
  { id: 's-a2-3', level: 'A2', kind: 'speaking', skill: 'speaking', question: 'Talk about a skill you are learning now and why.', options: [], correctIndex: -1, expected: 'I am learning English because I want a better job.', keywords: ['learning', 'because'] },
  { id: 's-a2-4', level: 'A2', kind: 'speaking', skill: 'speaking', question: 'Describe your favourite meal: what it is and when you eat it.', options: [], correctIndex: -1, expected: 'My favourite meal is rice with chicken. I eat it on Friday.', keywords: ['favourite|favorite', 'eat'] },
  { id: 's-b1-1', level: 'B1', kind: 'speaking', skill: 'speaking', question: 'Tell me about a problem you solved at work, and what you did.', options: [], correctIndex: -1, expected: 'Last month a report was late, so I spoke to the team and we finished it on time.', keywords: ['because|so', 'team|we'] },
  { id: 's-b1-2', level: 'B1', kind: 'speaking', skill: 'speaking', question: 'Explain why English matters for your career.', options: [], correctIndex: -1, expected: 'English matters for my career because I work with international clients.', keywords: ['because', 'career|work|job'] },
  { id: 's-b1-3', level: 'B1', kind: 'speaking', skill: 'speaking', question: 'Describe a decision you made recently and why you made it.', options: [], correctIndex: -1, expected: 'I decided to study accounting because I enjoy working with numbers.', keywords: ['decided', 'because'] },
  { id: 's-b1-4', level: 'B1', kind: 'speaking', skill: 'speaking', question: 'Talk about a time you worked in a team.', options: [], correctIndex: -1, expected: 'We worked as a team to finish the audit, and we shared the tasks between us.', keywords: ['team'] },
  { id: 's-b2-1', level: 'B2', kind: 'speaking', skill: 'speaking', question: 'Explain a process at your job to someone who is new.', options: [], correctIndex: -1, expected: 'First you collect the invoices, then you record them, and finally you reconcile the account.', keywords: ['first', 'then|finally'] },
  { id: 's-b2-2', level: 'B2', kind: 'speaking', skill: 'speaking', question: 'Give your opinion on working from home, with one reason for and one against.', options: [], correctIndex: -1, expected: 'In my opinion working from home saves time, although it can be lonely.', keywords: ['think|opinion', 'although|but|however'] },
  { id: 's-b2-3', level: 'B2', kind: 'speaking', skill: 'speaking', question: 'Describe a mistake you learned from, and what you do differently now.', options: [], correctIndex: -1, expected: 'I sent a report with a wrong total, so now I check every figure twice.', keywords: ['mistake|wrong', 'now'] },
  { id: 's-b2-4', level: 'B2', kind: 'speaking', skill: 'speaking', question: 'Compare two jobs you know well.', options: [], correctIndex: -1, expected: 'A cashier deals with customers all day, whereas an accountant works with records.', keywords: ['whereas|while|but'] },
];

/**
 * Listening items. The device reads the sentence out loud and the learner types
 * what was heard, so the audio costs nothing and needs no files.
 */
export const LISTENING_BANK: PlacementQuestion[] = [
  { id: 'l-a0-1', level: 'A0', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'The book is on the table.', expected: 'The book is on the table.' },
  { id: 'l-a0-2', level: 'A0', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'I have two brothers.', expected: 'I have two brothers.' },
  { id: 'l-a0-3', level: 'A0', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'She works in a school.', expected: 'She works in a school.' },
  { id: 'l-a0-4', level: 'A0', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'We eat lunch at two oclock.', expected: 'We eat lunch at two oclock.' },
  { id: 'l-a1-1', level: 'A1', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'My sister lives in Cairo with her husband.', expected: 'My sister lives in Cairo with her husband.' },
  { id: 'l-a1-2', level: 'A1', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'I usually go to work by bus.', expected: 'I usually go to work by bus.' },
  { id: 'l-a1-3', level: 'A1', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'The meeting starts at nine in the morning.', expected: 'The meeting starts at nine in the morning.' },
  { id: 'l-a1-4', level: 'A1', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'He bought a new phone last week.', expected: 'He bought a new phone last week.' },
  { id: 'l-a2-1', level: 'A2', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'I have worked in this company for three years.', expected: 'I have worked in this company for three years.' },
  { id: 'l-a2-2', level: 'A2', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'The invoice was sent to the client yesterday.', expected: 'The invoice was sent to the client yesterday.' },
  { id: 'l-a2-3', level: 'A2', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'She is going to travel next month.', expected: 'She is going to travel next month.' },
  { id: 'l-a2-4', level: 'A2', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'We need to finish the report before Friday.', expected: 'We need to finish the report before Friday.' },
  { id: 'l-b1-1', level: 'B1', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'Although the deadline was tight, the team delivered the report on time.', expected: 'Although the deadline was tight, the team delivered the report on time.' },
  { id: 'l-b1-2', level: 'B1', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'If the payment arrives tomorrow, we will start the work immediately.', expected: 'If the payment arrives tomorrow, we will start the work immediately.' },
  { id: 'l-b1-3', level: 'B1', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'The manager asked me to prepare the monthly summary.', expected: 'The manager asked me to prepare the monthly summary.' },
  { id: 'l-b1-4', level: 'B1', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'I would have called you if I had known about the meeting.', expected: 'I would have called you if I had known about the meeting.' },
  { id: 'l-b2-1', level: 'B2', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'The audit revealed several discrepancies in the accounts, which we corrected immediately.', expected: 'The audit revealed several discrepancies in the accounts, which we corrected immediately.' },
  { id: 'l-b2-2', level: 'B2', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'Had we planned the budget earlier, we would not have overspent this quarter.', expected: 'Had we planned the budget earlier, we would not have overspent this quarter.' },
  { id: 'l-b2-3', level: 'B2', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'She is responsible for reconciling the bank statements every month.', expected: 'She is responsible for reconciling the bank statements every month.' },
  { id: 'l-b2-4', level: 'B2', kind: 'listening', skill: 'listening', question: 'اسمع الجملة واكتبها زي ما سمعتها.', options: [], correctIndex: -1, speakText: 'Despite the delay, the client accepted the revised proposal.', expected: 'Despite the delay, the client accepted the revised proposal.' },
];

/** Everything the paper is drawn from, in one place. */
export const PLACEMENT_POOL: PlacementQuestion[] = [...PLACEMENT_BANK, ...SPEAKING_BANK, ...LISTENING_BANK];
