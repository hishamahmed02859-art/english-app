import type { SeedLevel } from './types';

export const c2: SeedLevel = {
  code: 'C2',
  titleAr: 'الاحتراف',
  titleEn: 'Proficient',
  descriptionAr: 'الدقة في الفروق الدقيقة، وفهم اللكنات، والكتابة الإبداعية والخطابة.',
  descriptionEn: 'Precision in nuance, understanding accents, creative writing and public speaking.',
  lessons: [
    {
      titleAr: 'الفروق الدقيقة في المعاني (Nuances)',
      titleEn: 'Nuances in Meaning',
      contentAr: `الكلمات القريبة مش متطابقة: house / home (مكان / مكان + انتماء)، job / career / vocation.
الدرجة مهمة: annoyed → irritated → furious. و say / claim / allege (الأخيرة فيها شك).
التسجيل (register): kid / child / minor؛ get / obtain / procure.
التحفّظ: arguably, ostensibly, purportedly.
تدريب: اختار الكلمة الأدق في 3 مواقف مختلفة واشرح ليه.`,
      contentEn: `Near-synonyms are not identical: house vs home, job vs career vs vocation.
Intensity matters: annoyed, irritated, furious. And say vs claim vs allege, where the last carries doubt.
Register matters: kid, child, minor; get, obtain, procure.
Hedging: arguably, ostensibly, purportedly.
Practise: pick the most precise word in three situations and explain why.`,
      task: {
        type: 'writing',
        promptAr: 'اشرح الفرق بين (say / claim / allege) و (job / career) بجمل من عندك، وجملة واحدة فيها تحفّظ.',
        promptEn: 'Explain the difference between say/claim/allege and job/career with your own sentences, plus one hedged sentence.',
        correctAnswer: null,
        criteria: 'دقة الفروق الدلالية، وصحة الاستخدام في السياق، وفهم التحفّظ.',
      },
    },
    {
      titleAr: 'اللهجات واللكنات',
      titleEn: 'Dialects & Accents',
      contentAr: `الإنجليزي فيه لكنات كتير: American, British (RP), Scottish, Irish, Australian, Indian.
الفروق مش في النطق بس: vocabulary كمان. British: flat, lorry, queue. American: apartment, truck, line.
في الاستماع: اللهجة أسهل لما تعرف الإيقاع والكلمات المتصلة (connected speech): gonna, wanna, I'd've.
نصيحة: اختار لهجة واحدة للتقليد، واسمع التانية للفهم.
تدريب: اسمع 30 ثانية لثلاث لكنات واكتب الكلمات اللي مش فاهمها.`,
      contentEn: `English has many accents: American, British (RP), Scottish, Irish, Australian, Indian.
The differences go beyond pronunciation: vocabulary changes too. British flat, lorry, queue; American apartment, truck, line.
For listening, rhythm and connected speech matter: gonna, wanna, I'd've.
Pick one accent to imitate and learn to understand the others.
Practise: listen to thirty seconds of three accents and note the words you miss.`,
      task: {
        type: 'speaking',
        promptAr: 'اختار مقطع 30 ثانية بلهجة إنجليزية (أمريكي أو بريطاني)، اسمعه، وأعد تقليده، وقول 3 كلمات لقيت صعوبة فيها.',
        promptEn: 'Choose a 30-second clip in an English accent, listen, imitate it, and name three words you found hard.',
        correctAnswer: null,
        criteria: 'محاولة تقليد الإيقاع، ووعي بالكلمات الصعبة، والوضوح العام.',
      },
    },
    {
      titleAr: 'الكتابة الإبداعية',
      titleEn: 'Creative Writing',
      contentAr: `القصة القصيرة: شخصية → رغبة → عقبة → تحول. من غير صراع مفيش قصة.
"Show, don't tell": بدل "He was angry" اكتب "He put the cup down harder than he meant to."
الحواس والتفاصيل الصغيرة بتخلي المشهد حي.
الإيقاع: جمل قصيرة للتوتر، وطويلة للتأمل.
الحوار لازم يبان طبيعي ومقطوع زي الكلام الحقيقي.
تدريب: اكتب 150 كلمة مشهد واحد فيه توتر من غير ما تقول كلمة "angry".`,
      contentEn: `Short story shape: character, want, obstacle, change. Without conflict there is no story.
Show, don't tell: instead of "He was angry", write "He put the cup down harder than he meant to."
Senses and small details make a scene alive.
Rhythm: short sentences for tension, longer ones for reflection.
Dialogue should sound natural and interrupted, like real speech.
Practise: write a 150-word scene with tension without using the word angry.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب مشهد 150 كلمة فيه توتر، من غير ما تستخدم كلمة angry أو sad، وركّز على التفاصيل الحسية.',
        promptEn: 'Write a 150-word scene with tension, without using the words angry or sad, focused on sensory detail.',
        correctAnswer: null,
        criteria: 'قوة المشهد، الالتزام بـ show don\'t tell، وخلو النص من الكلمات الممنوعة.',
      },
    },
    {
      titleAr: 'الخطابة والإلقاء',
      titleEn: 'Public Speaking & Delivery',
      contentAr: `الصوت أداة: السرعة، الوقفة، والنغمة. الوقفة قبل الجملة المهمة أقوى من رفع الصوت.
الافتتاحية: سؤال، رقم مفاجئ، أو قصة 20 ثانية.
الخاتمة: تلخيص في جملة + دعوة واضحة للعمل.
التعامل مع التوتر: نفس بطيء، ونظرة على 3 وجوه بس.
ممنوع: قراءة السلايد، و"أممم" المتكررة. استبدلها بوقفة.
تدريب: سجّل 90 ثانية عن موضوع بتحبه، وراجع السرعة والوقفات.`,
      contentEn: `Your voice is the instrument: pace, pause, and pitch. A pause before a key sentence beats shouting.
Openings: a question, a surprising number, or a twenty-second story.
Closings: one-sentence summary plus a clear call to action.
Managing nerves: slow breathing and eye contact with just three people.
Avoid reading slides and filling silence with um. Pause instead.
Practise: record ninety seconds on something you love, then review pace and pauses.`,
      task: {
        type: 'speaking',
        promptAr: 'سجّل 90 ثانية عن موضوع بتحبه، بافتتاحية قوية، ووقفة قبل الجملة المهمة، وخاتمة بدعوة للعمل.',
        promptEn: 'Record ninety seconds on a topic you love with a strong opening, a pause before your key line, and a closing call to action.',
        correctAnswer: null,
        criteria: 'قوة الافتتاحية والخاتمة، استخدام الوقفات، ووضوح الإلقاء.',
      },
    },
    {
      titleAr: 'المصطلحات المتخصصة',
      titleEn: 'Specialised Terminology',
      contentAr: `كل مجال له مصطلحاته، والغلط فيها بيكلّف. المحاسبة: ledger, accrual, depreciation, reconciliation.
الشغل والمشاريع: stakeholder, milestone, scope creep, deliverable.
التقنية: deployment, latency, integration, scalability.
القاعدة: أول مرة تستخدم المصطلح، عرّفه في نص جملة.
كمان: collocations، يعني الكلمة بتيجي مع مين: conduct a review، مش do a review.
تدريب: اكتب 5 مصطلحات من مجالك بتعريف وجملة.`,
      contentEn: `Every field has its terms and mistakes are costly. Accounting: ledger, accrual, depreciation, reconciliation.
Projects: stakeholder, milestone, scope creep, deliverable.
Technology: deployment, latency, integration, scalability.
Rule: the first time you use a term, define it inside the sentence.
Also watch collocations: conduct a review, not do a review.
Practise: write five terms from your field with a definition and a sentence.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب 5 مصطلحات من مجالك (محاسبة أو غيره) مع تعريف قصير وجملة صحيحة لكل واحد.',
        promptEn: 'Write five terms from your field with a short definition and a correct sentence for each.',
        correctAnswer: null,
        criteria: 'دقة المصطلح، صحة التعريف، وصحة التركيب اللغوي (collocations).',
      },
    },
    {
      titleAr: 'مشاريع نهائية',
      titleEn: 'Final Projects',
      contentAr: `المشروع النهائي بيجمع كل حاجة: تخطيط، محتوى، تقديم، وتقييم.
اختار موضوع قريب من شغلك، وحدد مخرج واحد واضح: تقرير 500 كلمة أو عرض 5 دقايق.
الخطة: بحث (يوم) → مسودة (يومين) → مراجعة (يوم) → تقديم.
معايير التقييم: وضوح الفكرة، دقة اللغة، التنظيم، والأثر على المستمع.
ده مش امتحان، ده دليل إنك تقدر تشتغل بالإنجليزي لوحدك.
تدريب: اكتب خطة مشروعك في 5 سطور.`,
      contentEn: `The final project pulls everything together: planning, content, delivery and review.
Pick something close to your work and define one clear output: a 500-word report or a five-minute presentation.
Plan: research one day, draft two days, revise one day, present.
Assessment criteria: clarity of the idea, accuracy, organisation, and impact on the listener.
This is not an exam. It is proof that you can work in English on your own.
Practise: write your project plan in five lines.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب خطة مشروعك النهائي في 5 سطور: الموضوع، المخرج، الخطوات، ومقياس النجاح.',
        promptEn: 'Write your final project plan in five lines: topic, output, steps, and how you will measure success.',
        correctAnswer: null,
        criteria: 'وضوح المخرج، واقعية الخطة، ووجود مقياس نجاح.',
      },
    },
  ],
};
