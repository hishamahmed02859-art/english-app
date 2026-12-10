import type { SeedLevel } from './types';

export const b2: SeedLevel = {
  code: 'B2',
  titleAr: 'فوق المتوسط',
  titleEn: 'Upper-Intermediate',
  descriptionAr: 'تعبّر عن رأيك وتناقش، وتفهم الأخبار، وتكتب مقال منظم.',
  descriptionEn: 'Express and defend opinions, follow the news, and write a structured essay.',
  lessons: [
    {
      titleAr: 'الشرطية (Conditionals 0-3)',
      titleEn: 'Conditionals 0-3',
      contentAr: `Zero: If you heat water, it boils. (حقيقة عامة)
First: If it rains, we will stay home. (احتمال حقيقي في المستقبل)
Second: If I had more time, I would travel. (خيال في الحاضر)
Third: If I had studied, I would have passed. (ندم على الماضي)
لاحظ: في الشرطية التانية والتالتة مابنستخدمش will ولا would في جملة الشرط.
بدائل: unless = if not، و as long as = بشرط إن.
تدريب: اكتب جملة من كل نوع عن حياتك.`,
      contentEn: `Zero: If you heat water, it boils. (general truth)
First: If it rains, we will stay home. (real future possibility)
Second: If I had more time, I would travel. (unreal present)
Third: If I had studied, I would have passed. (regret about the past)
Never use will or would in the if-clause of types 2 and 3.
Alternatives: unless = if not; as long as = on condition that.
Practise: write one sentence of each type about your own life.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب 4 جمل شرطية (0-3) عن حياتك، واحدة من كل نوع.',
        promptEn: 'Write four conditional sentences (types 0-3) about your life, one of each type.',
        correctAnswer: null,
        criteria: 'صحة أزمنة كل نوع، وعدم استخدام will/would في جملة الشرط.',
      },
    },
    {
      titleAr: 'الكلام المنقول (Reported Speech)',
      titleEn: 'Reported Speech',
      contentAr: `في الكلام المنقول بنرجع زمن الفعل خطوة للورا: "I am tired" → He said he was tired.
المضارع البسيط → ماضي بسيط. الماضي البسيط → ماضي تام. will → would. can → could.
الضمائر بتتغير حسب المتكلم: "I will call you" → She said she would call me.
السؤال: "Where do you live?" → He asked where I lived. (مش بنستخدم do، والترتيب عادي)
الطلب: "Close the door" → He told me to close the door.
تدريب: انقل 3 جمل قالها حد لك امبارح.`,
      contentEn: `Reported speech moves the tense one step back: "I am tired" becomes He said he was tired.
Present simple becomes past simple. Past simple becomes past perfect. will becomes would. can becomes could.
Pronouns change with the speaker: "I will call you" becomes She said she would call me.
Questions: "Where do you live?" becomes He asked where I lived. No do, normal word order.
Requests: "Close the door" becomes He told me to close the door.
Practise: report three things someone said to you yesterday.`,
      task: {
        type: 'quiz',
        promptAr: 'انقل: "I have finished the report," she said. و "Do you work here?" he asked.',
        promptEn: 'Report these: "I have finished the report," she said. "Do you work here?" he asked.',
        correctAnswer: 'She said she had finished the report. / He asked if I worked there.',
        criteria: 'ترجيع الزمن خطوة، تغيير الضمائر، وتحويل السؤال بدون do.',
      },
    },
    {
      titleAr: 'الأفعال المركبة (Phrasal Verbs)',
      titleEn: 'Phrasal Verbs',
      contentAr: `الفعل المركب = فعل + حرف، والمعنى بيتغير تمامًا: give up = يستسلم، look after = يعتني بـ.
أمثلة أساسية: turn on/off, put off (يأجل), find out (يكتشف), get along with (يتفاهم مع), run out of (يخلص منه).
فيه نوعين: منفصل (turn the TV off / turn it off) وغير منفصل (look after the baby).
لو المفعول ضمير (it/them) لازم ييجي في النص: turn it off ✅، مش turn off it.
تدريب: استخدم 4 أفعال مركبة في جمل من حياتك.`,
      contentEn: `A phrasal verb is a verb plus a particle, and the meaning changes: give up, look after.
Core set: turn on/off, put off, find out, get along with, run out of.
Two types: separable (turn the TV off, turn it off) and inseparable (look after the baby).
With a pronoun object, it goes in the middle: turn it off.
Practise: use four phrasal verbs in sentences about your life.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب 4 جمل فيها أفعال مركبة: put off, find out, run out of, get along with.',
        promptEn: 'Write four sentences using these phrasal verbs: put off, find out, run out of, get along with.',
        correctAnswer: null,
        criteria: 'الاستخدام الصحيح للمعنى، ووضع الضمير في مكانه لو موجود.',
      },
    },
    {
      titleAr: 'المناقشات والأراء',
      titleEn: 'Discussions & Opinions',
      contentAr: `للتعبير عن رأي: In my opinion, ... / I'd argue that ... / As far as I'm concerned, ...
للاتفاق: I couldn't agree more. That's a good point. للاعتراض المهذب: I see your point, but ... / I'm not sure I agree.
لطلب التوضيح: What do you mean exactly? Could you give an example?
لتقديم حجة: The main reason is... For instance... On the other hand...
قاعدة مهمة: اعترض على الفكرة مش على الشخص.
تدريب: اكتب فقرة 4 سطور: رأيك في العمل من البيت.`,
      contentEn: `Giving an opinion: In my opinion... I'd argue that... As far as I'm concerned...
Agreeing: I couldn't agree more. That's a good point. Polite disagreement: I see your point, but... I'm not sure I agree.
Asking for clarification: What do you mean exactly? Could you give an example?
Building an argument: The main reason is... For instance... On the other hand...
Disagree with the idea, not the person.
Practise: write four lines giving your opinion on working from home.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب فقرة 4 سطور عن رأيك في العمل من البيت: رأي، سبب، مثال، ورأي مخالف مع ردك عليه.',
        promptEn: 'Write four lines about working from home: opinion, reason, example, and a counter-argument with your reply.',
        correctAnswer: null,
        criteria: 'وجود رأي واضح، سبب، مثال، واعتراض مهذب، واستخدام عبارات الرأي الصحيحة.',
      },
      extraTasks: [
        {
          type: 'speaking',
          promptAr: "اتكلم دقيقة كاملة عن رأيك في موضوع مهم عندك: قول رأيك، وسببين، ومثال، وبعدين اعترض على رأي معاكس بأدب.",
          promptEn: "Speak for one full minute about an issue you care about: give your opinion, two reasons, an example, then politely counter the opposite view.",
          correctAnswer: null,
          criteria: "رأي واضح، سببين، مثال واحد، واعتراض مهذب بعبارات مثل I see your point, but...، وكلام متصل دقيقة تقريبًا.",
        },
      ],
    },
    {
      titleAr: 'الأخبار والإعلام',
      titleEn: 'News & Media',
      contentAr: `مفردات الأخبار: headline, source, report, according to, breaking news, bias.
لنقل الخبر: According to the report, prices rose by 10 percent.
للتعبير عن الشك: The claim has not been confirmed. Sources say...
أفعال مفيدة: claim, deny, announce, warn, reveal.
الفرق بين fact و opinion مهم جدًا في قراءة الأخبار.
تدريب: لخّص خبر قرأته النهاردة في 3 جمل بمصدر واضح.`,
      contentEn: `News vocabulary: headline, source, report, according to, breaking news, bias.
Reporting: According to the report, prices rose by 10 percent.
Showing doubt: The claim has not been confirmed. Sources say...
Useful verbs: claim, deny, announce, warn, reveal.
Telling fact from opinion matters when you read the news.
Practise: summarise a story you read today in three sentences with a clear source.`,
      task: {
        type: 'reading',
        promptAr: "اقرأ النص وجاوب: The city council has announced that the old tram line will be restored next year. Supporters say it will cut traffic and pollution, while critics point out that the work will close two main streets for months. The council replies that the disruption is temporary and that the line will carry 40,000 passengers a day. What do supporters say the tram will do? What is the critics concern?",
        promptEn: "Read the text and answer: The city council has announced that the old tram line will be restored next year. Supporters say it will cut traffic and pollution, while critics point out that the work will close two main streets for months. The council replies that the disruption is temporary and that the line will carry 40,000 passengers a day. What do supporters say the tram will do? What is the critics concern?",
        correctAnswer: null,
        criteria: "إجابتين صحيحتين: هيقلل الزحمة والتلوث، والاعتراض إن الشغل هيقفل شارعين رئيسيين شهور.",
      },
    },
    {
      titleAr: 'كتابة المقالات',
      titleEn: 'Essay Writing',
      contentAr: `بنية المقال: مقدمة (خلفية + thesis) → فقرة لكل فكرة (topic sentence + دليل + شرح) → خاتمة.
المقدمة لازم تنتهي بجملة واضحة بتقول موقفك.
كل فقرة تبدأ بـ topic sentence، وبعدها مثال، وبعدها جملة تربط للفقرة اللي بعدها.
روابط مهمة: However, Therefore, Moreover, In contrast, As a result.
الخاتمة بتلخص من غير كلام جديد.
تدريب: اكتب مقال 150 كلمة: هل التعليم أونلاين بنفس جودة التعليم الحضوري؟`,
      contentEn: `Essay structure: introduction (background plus thesis), one paragraph per idea (topic sentence, evidence, explanation), conclusion.
The introduction must end with a clear statement of your position.
Each paragraph starts with a topic sentence, then an example, then a linking sentence.
Linkers: However, Therefore, Moreover, In contrast, As a result.
The conclusion summarises without adding new ideas.
Practise: write a 150-word essay on whether online learning matches classroom learning.`,
      task: {
        type: 'listening',
        promptAr: "اسمع 3 دقايق من المقطع، وبعدين لخص اللي سمعته في 3 جمل من غير ما ترجع للنص.",
        promptEn: "Listen to three minutes of the clip, then summarise what you heard in three sentences without re-reading the text.",
        correctAnswer: null,
        criteria: "تلخيص دقيق في 3 جمل، من غير نسخ حرفي من النص.",
      },
    },
  ],
};
