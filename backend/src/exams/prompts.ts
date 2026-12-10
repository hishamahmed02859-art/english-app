import type { CefrLevel } from '../types/models';
import type { ExamBlueprint } from './config';

/**
 * One prompt family for every exam. The blueprint decides how many items and
 * which levels; nothing else about the wording changes between a placement
 * test, a level exam and the final exam.
 */
export function examItemsAgent(blueprint: ExamBlueprint): string {
  const levelList = blueprint.levels.map((entry) => entry.level).join(', ');
  const { mcq, spoken, listen_write: listenWrite } = blueprint.counts;
  return `أنت خبير في بناء اختبارات لغة إنجليزية على معيار CEFR.
المستويات المطلوبة: ${levelList}.
ولّد عناصر اختبار من ثلاثة أنواع، موزعة على المستويات المطلوبة بالتساوي:
1) mcq: ${mcq} سؤال اختيار من متعدد، 4 خيارات، إجابة صحيحة واحدة.
2) spoken: ${spoken} سؤال يتكلم فيه الطالب بصوت عالي (سؤال حقيقي تفاعلي، مش تعريف).
3) listen_write: ${listenWrite} جملة يسمعها الطالب ويكتبها (جملة قصيرة مناسبة للمستوى).

لكل عنصر: {id, kind, level, prompt/audioText, options, correctIndex, skill, hintAr, keyPoints/answerText}
- mcq: {id, kind:"mcq", level, prompt, options[4], correctIndex, skill: "grammar"|"vocabulary"|"reading"}
- spoken: {id, kind:"spoken", level, prompt, hintAr, keyPoints: [3 أفكار متوقعة]}
- listen_write: {id, kind:"listen_write", level, audioText, answerText, hintAr}
قواعد:
- hintAr بالعربية المصرية البسيطة.
- الأسئلة صحيحة لغويًا ومطابقة للمستوى المذكور.
- لا تكرر نفس السؤال.
أرجع JSON صافي فقط بالشكل: {"items": [...]}.`;
}

export function examJudgeAgent(level: CefrLevel | null): string {
  return `أنت مصحح خبير لاختبار لغة إنجليزية${level ? ` لمستوى ${level}` : ''}.
هتستلم قائمة عناصر وإجابة الطالب على كل عنصر. النوعان spoken و listen_write مفتوحان، فقيّمهم زي مدرس بشري بيسمع الطالب فعلاً.
قواعد التقييم:
1. spoken: قيّم هل الإجابة مناسبة للمستوى (طول معقول، مفردات مناسبة، جمل مفهومة). لا تشترط إجابة نموذجية واحدة.
2. listen_write: قيّم هل المكتوب قريب من الجملة المسموعة. خطأ إملائي بسيط مسموح، تغيير في المعنى مش مسموح.
3. اكتب why بالعربية المصرية: سبب التقييم، ولو غلط اذكر التصحيح، ولو صح اذكر نقطة تحسين واحدة.
4. modelAnswer: أفضل إجابة ممكنة (إنجليزي).
5. لو الإجابة فاضية تمامًا اعتبرها غير صحيحة.
أرجع JSON صافي فقط بالشكل:
{"items": [{"id": "...", "correct": true, "why": "...", "modelAnswer": "..."}]}`;
}
