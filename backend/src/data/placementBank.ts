import type { CefrLevel } from '../types/models';

export type PlacementSkill = 'grammar' | 'vocabulary' | 'reading';

export interface PlacementQuestion {
  id: string;
  level: CefrLevel;
  question: string;
  options: string[];
  correctIndex: number;
  skill: PlacementSkill;
}

/**
 * Offline question set. It is the safety net for the AI generator: the test has
 * to work even when the free AI tier is rate-limited or the key is missing.
 */
export const PLACEMENT_BANK: PlacementQuestion[] = [
  { id: 'a01', level: 'A0', skill: 'grammar', question: 'I ___ from Egypt.', options: ['am', 'is', 'are', 'be'], correctIndex: 0 },
  { id: 'a02', level: 'A0', skill: 'vocabulary', question: 'Which one is a colour?', options: ['blue', 'table', 'water', 'hand'], correctIndex: 0 },
  { id: 'a03', level: 'A0', skill: 'vocabulary', question: 'How many letters are there in the English alphabet?', options: ['24', '25', '26', '27'], correctIndex: 2 },
  { id: 'a04', level: 'A0', skill: 'grammar', question: 'This is ___ apple.', options: ['a', 'an', 'the', 'some'], correctIndex: 1 },
  { id: 'a05', level: 'A0', skill: 'vocabulary', question: 'Which word is a greeting?', options: ['Hello', 'Chair', 'Seven', 'Blue'], correctIndex: 0 },
  { id: 'a06', level: 'A0', skill: 'grammar', question: "___ are you? - I'm fine, thank you.", options: ['What', 'How', 'Who', 'Where'], correctIndex: 1 },
  { id: 'a07', level: 'A0', skill: 'grammar', question: "The plural of 'book' is ___.", options: ['book', 'books', 'bookes', 'bookies'], correctIndex: 1 },
  { id: 'a08', level: 'A0', skill: 'reading', question: 'Ali is ten years old. He is a student. How old is Ali?', options: ['nine', 'ten', 'eleven', 'twelve'], correctIndex: 1 },
  { id: 'f01', level: 'A1', skill: 'grammar', question: 'She ___ a teacher.', options: ['are', 'is', 'am', 'be'], correctIndex: 1 },
  { id: 'f02', level: 'A1', skill: 'grammar', question: 'This is my brother. ___ name is Omar.', options: ['His', 'Her', 'He', 'Him'], correctIndex: 0 },
  { id: 'f03', level: 'A1', skill: 'grammar', question: 'I ___ coffee every morning.', options: ['drinks', 'drink', 'drinking', 'drank'], correctIndex: 1 },
  { id: 'f04', level: 'A1', skill: 'vocabulary', question: "Which word means 'very good'?", options: ['terrible', 'slow', 'excellent', 'cheap'], correctIndex: 2 },
  { id: 'f05', level: 'A2', skill: 'grammar', question: 'They ___ to the cinema last night.', options: ['go', 'gone', 'went', 'going'], correctIndex: 2 },
  { id: 'f06', level: 'A2', skill: 'grammar', question: "There isn't ___ milk in the fridge.", options: ['many', 'some', 'any', 'a'], correctIndex: 2 },
  { id: 'f07', level: 'A2', skill: 'grammar', question: "I've lived here ___ 2019.", options: ['for', 'since', 'from', 'during'], correctIndex: 1 },
  { id: 'f08', level: 'A2', skill: 'vocabulary', question: 'A person who repairs cars is a ___.', options: ['baker', 'dentist', 'mechanic', 'pilot'], correctIndex: 2 },
  { id: 'f09', level: 'B1', skill: 'grammar', question: "If it ___ tomorrow, we'll stay at home.", options: ['will rain', 'rains', 'rained', 'is raining'], correctIndex: 1 },
  { id: 'f10', level: 'B1', skill: 'grammar', question: 'She asked me ___ I had finished the report.', options: ['that', 'what', 'if', 'which'], correctIndex: 2 },
  { id: 'f11', level: 'B1', skill: 'grammar', question: 'The project ___ by the end of the month.', options: ['will finish', 'finishes', 'is finishing', 'will be finished'], correctIndex: 3 },
  { id: 'f12', level: 'B1', skill: 'reading', question: 'Ahmed works in a bank. He starts at 8 a.m. and finishes at 4 p.m. What time does he finish work?', options: ['8 a.m.', '12 p.m.', '4 p.m.', '5 p.m.'], correctIndex: 2 },
  { id: 'f13', level: 'B2', skill: 'grammar', question: 'Had I known about the traffic, I ___ earlier.', options: ['would leave', 'had left', 'will leave', 'would have left'], correctIndex: 3 },
  { id: 'f14', level: 'B2', skill: 'grammar', question: "She's the kind of manager ___ decisions quickly.", options: ['who make', 'which make', 'who makes', 'that make'], correctIndex: 2 },
  { id: 'f15', level: 'B2', skill: 'vocabulary', question: "Choose the best synonym for 'reluctant'.", options: ['eager', 'unwilling', 'certain', 'proud'], correctIndex: 1 },
  { id: 'f16', level: 'B2', skill: 'reading', question: 'The proposal was met with lukewarm support, and the board postponed the vote until further notice. What happened to the vote?', options: ['It was approved', 'It was rejected', 'It was cancelled', 'It was delayed'], correctIndex: 3 },
  { id: 'f17', level: 'C1', skill: 'grammar', question: 'No sooner ___ the room than the phone rang.', options: ['he had entered', 'did he enter', 'had he entered', 'he entered'], correctIndex: 2 },
  { id: 'f18', level: 'C1', skill: 'vocabulary', question: 'The findings are ___ with the earlier study, though the sample was smaller.', options: ['consistent', 'consisted', 'persistent', 'insistent'], correctIndex: 0 },
  { id: 'g01', level: 'A1', skill: 'grammar', question: 'This is my sister. ___ name is Mona.', options: ['His', 'Her', 'Their', 'Your'], correctIndex: 1 },
  { id: 'g02', level: 'A1', skill: 'vocabulary', question: 'Where do you usually buy food? At the ___.', options: ['supermarket', 'hospital', 'library', 'airport'], correctIndex: 0 },
  { id: 'g03', level: 'A1', skill: 'grammar', question: 'There ___ two chairs in the room.', options: ['is', 'are', 'am', 'be'], correctIndex: 1 },
  { id: 'g04', level: 'A1', skill: 'reading', question: 'Sara gets up at seven. She eats bread and drinks tea, then she goes to work. What does Sara drink?', options: ['water', 'juice', 'tea', 'milk'], correctIndex: 2 },
  { id: 'g05', level: 'A2', skill: 'grammar', question: 'I ___ to Alexandria last summer.', options: ['go', 'went', 'gone', 'going'], correctIndex: 1 },
  { id: 'g06', level: 'A2', skill: 'grammar', question: 'She is ___ than her brother.', options: ['tall', 'taller', 'tallest', 'more tall'], correctIndex: 1 },
  { id: 'g07', level: 'A2', skill: 'vocabulary', question: "If you don't understand a word, look it up in a ___.", options: ['dictionary', 'calendar', 'receipt', 'ticket'], correctIndex: 0 },
  { id: 'g08', level: 'A2', skill: 'reading', question: 'Ahmed wanted a new phone, but the shop was closed, so he went home and ordered it online. Where did he buy the phone?', options: ['at the shop', 'online', 'at the market', 'from a friend'], correctIndex: 1 },
  { id: 'g09', level: 'B1', skill: 'grammar', question: 'By the time we arrived, the film ___.', options: ['started', 'has started', 'had started', 'was starting'], correctIndex: 2 },
  { id: 'g10', level: 'B1', skill: 'grammar', question: "I'm looking forward to ___ you again.", options: ['see', 'seeing', 'saw', 'seen'], correctIndex: 1 },
  { id: 'g11', level: 'B1', skill: 'vocabulary', question: 'The manager asked for a ___ of the report before the meeting.', options: ['summary', 'summarise', 'summarised', 'summarising'], correctIndex: 0 },
  { id: 'g12', level: 'B1', skill: 'reading', question: 'Nour has worked at the bank for six years. Next month she starts a new job at a school. She says she will miss her colleagues but not the long hours. Why is she leaving the bank?', options: ['She dislikes her colleagues', 'The hours are long', 'The pay is low', 'She wants to study'], correctIndex: 1 },
  { id: 'g13', level: 'B2', skill: 'grammar', question: 'If she ___ harder, she would have passed the exam.', options: ['studied', 'had studied', 'studies', 'would study'], correctIndex: 1 },
  { id: 'g14', level: 'B2', skill: 'grammar', question: 'The proposal, ___ was submitted last week, needs revision.', options: ['that', 'which', 'who', 'what'], correctIndex: 1 },
  { id: 'g15', level: 'B2', skill: 'vocabulary', question: 'She was ___ to hear that the flight had been cancelled.', options: ['disappointed', 'disappointing', 'disappoint', 'disappointment'], correctIndex: 0 },
  { id: 'g16', level: 'B2', skill: 'reading', question: 'The council approved the new cycle lanes, arguing they would cut traffic in the city centre. Shop owners, however, worry that fewer parking spaces will keep customers away. What is the shop owners concern?', options: ['more traffic', 'fewer customers', 'higher taxes', 'more noise'], correctIndex: 1 },
  { id: 'g17', level: 'C1', skill: 'grammar', question: 'Not until the results were published ___ the extent of the problem.', options: ['we realised', 'did we realise', 'we had realised', 'had we realised'], correctIndex: 1 },
  { id: 'g18', level: 'C1', skill: 'vocabulary', question: 'The evidence was ___; no single conclusion could be drawn from it.', options: ['inconclusive', 'decisive', 'definitive', 'conclusive'], correctIndex: 0 },
  { id: 'a09', level: 'A0', skill: 'vocabulary', question: 'Which word is a number?', options: ['six', 'door', 'red', 'milk'], correctIndex: 0 },
  { id: 'a10', level: 'A0', skill: 'grammar', question: 'She ___ a doctor.', options: ['am', 'is', 'are', 'be'], correctIndex: 1 },
  { id: 'a11', level: 'A0', skill: 'vocabulary', question: "The opposite of 'big' is ___.", options: ['small', 'tall', 'long', 'new'], correctIndex: 0 },
  { id: 'a12', level: 'A0', skill: 'reading', question: 'Mona has a cat. The cat is black. What colour is the cat?', options: ['white', 'black', 'brown', 'grey'], correctIndex: 1 },
  { id: 'a13', level: 'A1', skill: 'grammar', question: '___ your name? - My name is Sara.', options: ['What', 'What is', 'How is', 'Who'], correctIndex: 1 },
  { id: 'a14', level: 'A1', skill: 'vocabulary', question: 'I am thirsty. I want some ___.', options: ['water', 'bread', 'shoes', 'paper'], correctIndex: 0 },
  { id: 'a15', level: 'A1', skill: 'grammar', question: 'They ___ football every Friday.', options: ['plays', 'play', 'playing', 'played'], correctIndex: 1 },
  { id: 'a16', level: 'A1', skill: 'reading', question: 'Tom is from London. He speaks English and a little French. What language does Tom speak a little?', options: ['Arabic', 'French', 'Spanish', 'German'], correctIndex: 1 },
  { id: 'a17', level: 'C1', skill: 'grammar', question: 'Scarcely ___ the announcement when the phones began to ring.', options: ['had she made', 'she had made', 'did she make', 'she made'], correctIndex: 0 },
  { id: 'a18', level: 'C1', skill: 'vocabulary', question: "The report's conclusions were ___ by later research, which reached the opposite result.", options: ['corroborated', 'undermined', 'endorsed', 'echoed'], correctIndex: 1 },
  { id: 'a19', level: 'C1', skill: 'grammar', question: 'It is essential that every applicant ___ the form in person.', options: ['submits', 'submit', 'submitted', 'will submit'], correctIndex: 1 },
  { id: 'a20', level: 'C1', skill: 'vocabulary', question: "Choose the word closest in meaning to 'tenuous'.", options: ['fragile', 'obvious', 'generous', 'frequent'], correctIndex: 0 },
  { id: 'b01', level: 'A2', skill: 'grammar', question: 'She ___ TV when I called her.', options: ['watched', 'was watching', 'watches', 'is watching'], correctIndex: 1 },
  { id: 'b02', level: 'A2', skill: 'grammar', question: 'Have you ___ finished your homework?', options: ['yet', 'already', 'still', 'ago'], correctIndex: 1 },
  { id: 'b03', level: 'A2', skill: 'vocabulary', question: 'My brother is a ___; he cooks in a restaurant.', options: ['chef', 'driver', 'nurse', 'farmer'], correctIndex: 0 },
  { id: 'b04', level: 'A2', skill: 'reading', question: 'Layla studies English every evening for one hour. On Fridays she takes a break. How often does Layla study English?', options: ['every day except Friday', 'only on Friday', 'twice a week', 'never'], correctIndex: 0 },
  { id: 'b05', level: 'B1', skill: 'grammar', question: "He hasn't seen his cousins ___ last summer.", options: ['for', 'since', 'from', 'ago'], correctIndex: 1 },
  { id: 'b06', level: 'B1', skill: 'grammar', question: 'You ___ take an umbrella; it looks like rain.', options: ['should', 'would', 'might', 'could'], correctIndex: 0 },
  { id: 'b07', level: 'B1', skill: 'vocabulary', question: 'The train was ___ because of the storm, so we waited two hours.', options: ['delayed', 'refused', 'escaped', 'reduced'], correctIndex: 0 },
  { id: 'b08', level: 'B1', skill: 'reading', question: 'The museum is free on the first Sunday of every month. On other days tickets cost 50 pounds. When can you visit for free?', options: ['every Sunday', 'on the first Sunday of the month', 'on Fridays', 'any weekday'], correctIndex: 1 },
  { id: 'b09', level: 'B2', skill: 'grammar', question: 'She spoke as though she ___ the answer all along.', options: ['knows', 'knew', 'had known', 'has known'], correctIndex: 2 },
  { id: 'b10', level: 'B2', skill: 'grammar', question: 'The more you practise, ___ you become.', options: ['the better', 'better', 'the best', 'the good'], correctIndex: 0 },
  { id: 'b11', level: 'B2', skill: 'vocabulary', question: 'The two accounts of the accident were ___, so the police asked for witnesses.', options: ['consistent', 'contradictory', 'identical', 'clear'], correctIndex: 1 },
  { id: 'b12', level: 'B2', skill: 'reading', question: 'Although the new policy was intended to cut costs, administrative spending rose by a fifth in its first year. What happened to administrative spending?', options: ['It fell', 'It stayed the same', 'It rose by 20%', 'It doubled'], correctIndex: 2 },
  { id: 'c01', level: 'C1', skill: 'grammar', question: 'Little ___ that the decision would change everything.', options: ['he knew', 'did he know', 'he did know', 'knew he'], correctIndex: 1 },
  { id: 'c02', level: 'C1', skill: 'grammar', question: 'The committee recommended that the scheme ___ without delay.', options: ['is implemented', 'be implemented', 'will be implemented', 'was implemented'], correctIndex: 1 },
  { id: 'c03', level: 'C1', skill: 'vocabulary', question: 'Her tone was ___; it was impossible to tell whether she approved.', options: ['candid', 'ambiguous', 'forthright', 'blunt'], correctIndex: 1 },
  { id: 'c04', level: 'C1', skill: 'reading', question: "The study followed 400 participants over a decade. Although the treatment group showed early gains, the difference between the groups had all but disappeared by year ten. What does the study suggest about the treatment's effect?", options: ['It lasted', 'It faded over time', 'It grew stronger', 'It was harmful'], correctIndex: 1 },
];
