import type { CefrLevel } from '../types/models';

export interface CefrDescriptor {
  level: CefrLevel;
  /** Short "can do" statement, used for the level cards. */
  canDoAr: string;
  canDoEn: string;
  /** What the AI should aim for when it writes content at this level. */
  writingGuidance: string;
  vocabularyBand: string;
}

/**
 * Level guidance follows the CEFR global scale and the usual learner-grammar
 * syllabus (tense progression, conditionals, passives, reported speech, then
 * register and nuance). Wording is our own summary; no course material is copied.
 */
export const CEFR_DESCRIPTORS: CefrDescriptor[] = [
  {
    level: 'A1',
    canDoAr: 'تفهم وتستخدم تعبيرات يومية بسيطة، وتعرّف بنفسك وتسأل أسئلة بسيطة.',
    canDoEn: 'Understand and use everyday expressions, introduce yourself and ask simple questions.',
    writingGuidance: 'Very short sentences, present tense, high-frequency concrete words, no idioms.',
    vocabularyBand: 'roughly the first 500 high-frequency headwords (A1 band of the English Vocabulary Profile)',
  },
  {
    level: 'A2',
    canDoAr: 'تتعامل في مواقف بسيطة ومألوفة، وتحكي عن الماضي والخطط القريبة.',
    canDoEn: 'Handle simple routine situations, talk about the past and near-future plans.',
    writingGuidance: 'Present simple and continuous, past simple, basic future, common connectors (and, but, because).',
    vocabularyBand: 'the A2 band, around 1000-1500 headwords, everyday topics',
  },
  {
    level: 'B1',
    canDoAr: 'تتعامل مع أغلب المواقف اليومية، وتحكي تجاربك وتبرر رأيك باختصار.',
    canDoEn: 'Deal with most everyday situations, describe experiences and give brief reasons and opinions.',
    writingGuidance: 'Present perfect, comparatives, first conditional, passive introduction, paragraph structure.',
    vocabularyBand: 'the B1 band, around 2000-2500 headwords, plus common collocations',
  },
  {
    level: 'B2',
    canDoAr: 'تفهم النصوص المعقدة وتناقش موضوعات مختلفة وتكتب مقال منظم.',
    canDoEn: 'Understand complex texts, discuss a range of topics and write a structured essay.',
    writingGuidance: 'All conditionals, reported speech, phrasal verbs, hedging, formal linkers, topic sentences.',
    vocabularyBand: 'the B2 band, around 3000-4000 headwords, abstract and work-related topics',
  },
  {
    level: 'C1',
    canDoAr: 'تعبّر عن نفسك بطلاقة ومرونة، وتستخدم اللغة بفاعلية في الشغل والدراسة.',
    canDoEn: 'Express yourself fluently and flexibly, using language effectively for work and study.',
    writingGuidance: 'Perfect and continuous aspects, inversion, nominalisation, academic register, idiom control.',
    vocabularyBand: 'the C1 band, 5000+ headwords, idiomatic and academic vocabulary',
  },
  {
    level: 'C2',
    canDoAr: 'تفهم كل حاجة تقريبًا وتعبّر بدقة عن الفروق الدقيقة في المعنى.',
    canDoEn: 'Understand virtually everything and express finer shades of meaning precisely.',
    writingGuidance: 'Nuance and register control, connotation, rhetorical structure, specialised terminology.',
    vocabularyBand: 'the C2 band, 8000+ headwords, specialised and literary vocabulary',
  },
];

export function descriptorFor(level: CefrLevel): CefrDescriptor {
  return CEFR_DESCRIPTORS.find((entry) => entry.level === level) ?? CEFR_DESCRIPTORS[0];
}
