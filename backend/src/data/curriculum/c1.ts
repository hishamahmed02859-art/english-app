import type { SeedLevel } from './types';

export const c1: SeedLevel = {
  code: 'C1',
  titleAr: 'المتقدم',
  titleEn: 'Advanced',
  descriptionAr: 'تتكلم بلغة طبيعية وفيها تعبيرات اصطلاحية، وتكتب أكاديمي وتقدّم عرض.',
  descriptionEn: 'Speak naturally with idioms, write academically, and deliver presentations.',
  lessons: [
    {
      titleAr: 'التعبيرات الاصطلاحية (Idioms)',
      titleEn: 'Idioms',
      contentAr: `التعبير الاصطلاحي معناه مش مجموع كلماته: break the ice = يكسر الحرج، hit the books = يذاكر بجد.
تعبيرات شغل: get the ball rolling, in the loop, on the same page, cut corners.
تعبيرات رأي: at the end of the day, the bottom line is, off the record.
خطأ شائع: الترجمة الحرفية من العربي. متقولش "my blood boiled" في سياق رسمي؛ استخدم I was furious.
قاعدة: استخدم تعبير واحد أو اتنين في الكلام، مش خمسة، وإلا يبان مصطنع.
تدريب: استخدم 3 تعبيرات في موقف شغل حقيقي.`,
      contentEn: `An idiom does not mean the sum of its words: break the ice, hit the books.
Work idioms: get the ball rolling, in the loop, on the same page, cut corners.
Opinion idioms: at the end of the day, the bottom line is, off the record.
A common error is translating literally from Arabic; in formal writing say I was furious.
Use one or two idioms per conversation, not five, or it sounds forced.
Practise: use three idioms in a real work situation.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب موقف شغل قصير (4 سطور) فيه 3 تعبيرات اصطلاحية مستخدمة في مكانها الصح.',
        promptEn: 'Write a short work situation in four lines using three idioms correctly.',
        correctAnswer: null,
        criteria: 'صحة معنى كل تعبير، ومناسبة السياق، وعدم المبالغة في العدد.',
      },
    },
    {
      titleAr: 'الأزمنة المتقدمة والـ Perfect Continuous',
      titleEn: 'Advanced Tenses & Perfect Continuous',
      contentAr: `Present perfect continuous: have been + V-ing، للتركيز على المدة: I have been working here for six years.
Past perfect: had + p.p.، للحدث اللي حصل قبل حدث ماضي تاني: The train had left before we arrived.
Past perfect continuous: had been + V-ing، لمدة قبل حدث ماضي: She had been waiting for an hour when he called.
Future perfect: will have + p.p.: By next month, I will have finished the course.
الفرق الدقيق: I have read the book (خلصته) / I have been reading the book (لسه).
تدريب: اكتب 4 جمل من الأزمنة دي عن شغلك.`,
      contentEn: `Present perfect continuous: have been + -ing, for duration: I have been working here for six years.
Past perfect: had + past participle, for the earlier of two past events: The train had left before we arrived.
Past perfect continuous: had been + -ing, for duration before a past event: She had been waiting for an hour when he called.
Future perfect: will have + past participle: By next month, I will have finished the course.
Fine contrast: I have read the book (finished) vs I have been reading the book (still going).
Practise: write four sentences in these tenses about your work.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب 4 جمل عن شغلك أو دراستك: present perfect continuous، past perfect، future perfect، والفرق بين have read و have been reading.',
        promptEn: 'Write four sentences about your work or study using the present perfect continuous, past perfect, future perfect, and the have read vs have been reading contrast.',
        correctAnswer: null,
        criteria: 'دقة التكوين، ووضوح الفرق في المعنى بين الأزمنة.',
      },
    },
    {
      titleAr: 'الكتابة الأكاديمية',
      titleEn: 'Academic Writing',
      contentAr: `الأكاديمي بيفضّل الأسلوب الموضوعي والمبني للمجهول: The data were collected from 200 participants.
ممنوع الاختصارات (don't) واللغة العامية والتعبيرات الشخصية الزيادة.
روابط أكاديمية: furthermore, nevertheless, consequently, in light of, with regard to.
الاقتباس مهم: According to Smith (2020), ... ولازم مرجع.
كل ادعاء محتاج دليل أو تحفّظ: This suggests that... / The evidence indicates...
تدريب: اكتب فقرة أكاديمية 100 كلمة عن دراسة تعرفها.`,
      contentEn: `Academic style is objective and often passive: The data were collected from 200 participants.
Avoid contractions, slang and too much personal voice.
Academic linkers: furthermore, nevertheless, consequently, in light of, with regard to.
Cite sources: According to Smith (2020)... and always give the reference.
Every claim needs evidence or hedging: This suggests that... The evidence indicates...
Practise: write a 100-word academic paragraph about a study you know.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب فقرة أكاديمية 100 كلمة عن دراسة أو بحث تعرفه، بأسلوب موضوعي وروابط أكاديمية ومرجع واحد.',
        promptEn: 'Write a 100-word academic paragraph about a study, in an objective style with academic linkers and one reference.',
        correctAnswer: null,
        criteria: 'موضوعية الأسلوب، غياب العامية والاختصارات، استخدام روابط أكاديمية، ووجود مرجع.',
      },
    },
    {
      titleAr: 'العروض التقديمية',
      titleEn: 'Presentations',
      contentAr: `بنية العرض: افتتاحية قوية → خريطة العرض → 3 نقاط رئيسية → خاتمة بدعوة للعمل.
عبارات الافتتاح: Today I'd like to talk about... I'll cover three points.
الانتقال: Let's move on to... This brings me to... To put that in perspective...
الإشارة للبيانات: As you can see from this chart, sales doubled.
الأسئلة: I'll take questions at the end. / That's a great question.
نصيحة: جملة واحدة لكل فكرة، وسرعة أقل من الطبيعي.
تدريب: حضّر مقدمة 60 ثانية لعرض عن موضوع تعرفه.`,
      contentEn: `Deck structure: strong opening, roadmap, three key points, closing with a call to action.
Opening phrases: Today I'd like to talk about... I'll cover three points.
Transitions: Let's move on to... This brings me to... To put that in perspective...
Referring to data: As you can see from this chart, sales doubled.
Questions: I'll take questions at the end. That's a great question.
One idea per sentence, and speak slower than feels natural.
Practise: prepare a 60-second opening for a presentation on something you know.`,
      task: {
        type: 'speaking',
        promptAr: 'سجّل مقدمة عرض 60 ثانية عن موضوع تعرفه: افتتاحية، خريطة العرض، وأول نقطة.',
        promptEn: 'Record a 60-second presentation opening: hook, roadmap, and the first point.',
        correctAnswer: null,
        criteria: 'وضوح البنية، عبارات الانتقال، والإيقاع والثقة.',
      },
    },
    {
      titleAr: 'التفاوض والإقناع',
      titleEn: 'Negotiation & Persuasion',
      contentAr: `قبل التفاوض حدد: هدفك، حدك الأدنى، وبديلك (BATNA).
عبارات نافعة: We're prepared to offer... / That's outside our budget. / What if we split the difference?
الإقناع بالسبب والدليل: The reason we're asking is... Based on the numbers...
أسلوب "لو... يبقى": If you can commit to twelve months, we can reduce the price.
مهم: اسأل قبل ما تعترض. What matters most to you here?
تدريب: اكتب تفاوض قصير على سعر خدمة.`,
      contentEn: `Before negotiating, define your target, your walk-away point, and your alternative (BATNA).
Useful phrases: We're prepared to offer... That's outside our budget. What if we split the difference?
Persuade with reasons and evidence: The reason we're asking is... Based on the numbers...
Conditional trading: If you can commit to twelve months, we can reduce the price.
Ask before you object: What matters most to you here?
Practise: write a short negotiation over the price of a service.`,
      task: {
        type: 'reading',
        promptAr: "اقرأ النص وجاوب: The idea that talent is fixed has been challenged by a large body of research. Deliberate practice, feedback and a willingness to fail repeatedly appear to matter more than early aptitude, although the researchers caution that no single factor explains exceptional performance. What appears to matter more than early aptitude? What caution do the researchers add?",
        promptEn: "Read the text and answer: The idea that talent is fixed has been challenged by a large body of research. Deliberate practice, feedback and a willingness to fail repeatedly appear to matter more than early aptitude, although the researchers caution that no single factor explains exceptional performance. What appears to matter more than early aptitude? What caution do the researchers add?",
        correctAnswer: null,
        criteria: "إجابتين صحيحتين: التدريب المتعمد والتغذية الراجعة والاستعداد للفشل، والتحذير إن مفيش عامل واحد بيفسر الأداء الاستثنائي.",
      },
    },
    {
      titleAr: 'الأدب والثقافة',
      titleEn: 'Literature & Culture',
      contentAr: `قراءة الأدب بتوسّع المفردات المجازية: metaphor, simile, irony, tone, narrator.
عبارات نقدية: The author explores... The tone shifts when... The narrator is unreliable.
فرق مهم: theme (الفكرة الكبرى) مش subject (الموضوع).
الثقافة: اللغة مليانة مراجع ثقافية (Shakespeare, the American Dream) وفهمها جزء من الفهم.
تدريب: اكتب فقرة تحليل قصيرة لقصة أو فيلم، بالفكرة والوسيلة الأسلوبية.`,
      contentEn: `Reading literature builds figurative vocabulary: metaphor, simile, irony, tone, narrator.
Critical phrases: The author explores... The tone shifts when... The narrator is unreliable.
Know the difference: theme is the big idea; subject is what it is about.
Culture matters: the language is full of cultural references, and reading them is part of understanding.
Practise: write a short analytical paragraph on a story or film, naming the theme and one stylistic device.`,
      task: {
        type: 'listening',
        promptAr: "اسمع المقطع كامل مرة واحدة، وبعدين اكتب 4 جمل فيها رأيك في الحجة اللي سمعتها.",
        promptEn: "Listen to the clip once, then write four sentences giving your view of the argument you heard.",
        correctAnswer: null,
        criteria: "4 جمل مترابطة، فيها موقف واضح وسبب، ولغة مناسبة للمستوى.",
      },
    },
  ],
};
