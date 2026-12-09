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
  { id: 'f19', level: 'C2', skill: 'grammar', question: 'His argument, ___ persuasive at first, collapsed under scrutiny.', options: ['although', 'however', 'despite', 'whereas'], correctIndex: 1 },
  { id: 'f20', level: 'C2', skill: 'vocabulary', question: "Choose the option closest in meaning to 'to countenance something'.", options: ['to reject it', 'to count it', 'to tolerate it', 'to anticipate it'], correctIndex: 2 },
];
