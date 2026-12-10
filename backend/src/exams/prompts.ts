import type { CefrLevel } from '../types/models';
import type { ExamBlueprint, ExamItemKind } from './config';

const KIND_LABEL: Record<ExamItemKind, string> = {
  mcq: 'mcq',
  spoken: 'spoken',
  listen_write: 'listen_write',
};

/**
 * One prompt family for every exam. The blueprint decides the levels and the
 * count; the kind decides the item shape. Nothing else changes between a
 * placement test, a level exam and the final exam.
 */
export function examKindAgent(blueprint: ExamBlueprint, kind: ExamItemKind): string {
  const levels = blueprint.levels.map((entry) => entry.level).join(', ');
  const count = blueprint.counts[kind];

  const shape = (() => {
    if (kind === 'mcq') {
      return `كل عنصر: {id, kind:"mcq", level, prompt, options: [4 خيارات], correctIndex, skill: "grammar"|"vocabulary"|"reading"}
- سؤال اختيار من متعدد بإجابة صحيحة واحدة واضحة، والخيارات الغلط معقولة مش سخيفة.`;
    }
    if (kind === 'spoken') {
      return `كل عنصر: {id, kind:"spoken", level, prompt, hintAr, keyPoints: [3 أفكار متوقعة]}
- prompt سؤال حقيقي يتكلم فيه الطالب بصوت عالي، مش تعريف ولا سؤال صح/غلط.
- hintAr بالعربية المصرية البسيطة: جملة واحدة تقول للطالب يتكلم عن إيه.`;
    }
    return `كل عنصر: {id, kind:"listen_write", level, audioText, answerText, hintAr}
- audioText جملة قصيرة طبيعية تناسب المستوى، و answerText نفس الجملة بالظبط.
- hintAr بالعربية المصرية البسيطة: "اسمع واكتب الجملة زي ما سمعتها."`;
  })();

  return `أنت خبير في بناء اختبارات لغة إنجليزية على معيار CEFR.
المستويات المطلوبة: ${levels}.
ولّد ${count} عنصر من نوع ${KIND_LABEL[kind]} بس، موزعة على المستويات المطلوبة بالتساوي قدر الإمكان.
${shape}
قواعد:
- A0 معناه مبتدئ من الصفر: حروف وأصوات وكلمات بسيطة جدًا وجمل من كلمتين لثلاثة.
- الأسئلة صحيحة لغويًا ومطابقة للمستوى المذكور.
- لا تكرر نفس العنصر.
أرجع JSON صافي فقط بالشكل: {"items": [...]}.`;
}

export function examJudgeAgent(level: CefrLevel | null): string {
  return `أنت مصحح خبير لاختبار لغة إنجليزية${level ? ` لمستوى ${level}` : ''}.
هتستلم قائمة عناصر وإجابة الطالب على كل عنصر. النوعان spoken و listen_write مفتوحان، فقيّمهم زي مدرس بشري بيسمع الطالب فعلاً.
قواعد التقييم:
1. spoken: قيّم هل الإجابة مناسبة للمستوى (طول معقول، مفردات مناسبة، جمل مفهومة). لا تشترط إجابة نموذجية واحدة.
2. listen_write: قيّم هل المكتوب قريب من الجملة المسموعة. خطأ إملائي بسيط مسموح، تغيير في المعنى مش مسموح.
3. اكتب why بالعربية المصرية: سبب التقييم، ولو غلط اذكر التصحيح، ولو صح اذكر نقطة تحسين واحدة. جملتين كحد أقصى.
4. modelAnswer: أفضل إجابة ممكنة (إنجليزي، قصيرة).
5. لو الإجابة فاضية تمامًا اعتبرها غير صحيحة.
أرجع JSON صافي فقط بالشكل:
{"items": [{"id": "...", "correct": true, "why": "...", "modelAnswer": "..."}]}`;
}
