import type { SeedLevel } from './types';

export const b1: SeedLevel = {
  code: 'B1',
  titleAr: 'المتوسط',
  titleEn: 'Intermediate',
  descriptionAr: 'تبدأ تتكلم عن تجاربك، تقارن، وتكتب إيميل شغل محترم.',
  descriptionEn: 'Talk about your experience, compare things, and write a proper work email.',
  lessons: [
    {
      titleAr: 'المضارع التام (Present Perfect)',
      titleEn: 'Present Perfect',
      contentAr: `التكوين: have/has + التصريف الثالث (past participle).
الاستخدام: حاجة بدأت في الماضي وليها علاقة بالحاضر، أو تجربة في حياتك.
I have lived in Cairo for five years. She has never eaten sushi.
الفرق المهم: I saw him yesterday (ماضي بسيط، وقت محدد) / I have seen him (من غير وقت محدد).
for + مدة (for three years)، since + نقطة بداية (since 2019).
كلمات دالة: already, yet, just, ever, never, so far.
تدريب: اكتب 3 تجارب عملتها في حياتك بـ have/has + التصريف الثالث.`,
      contentEn: `Form: have/has + past participle.
Use it for something in the past that matters now, or for life experience.
I have lived in Cairo for five years. She has never eaten sushi.
Key contrast: I saw him yesterday (finished time) vs I have seen him (no time given).
for + duration (for three years), since + starting point (since 2019).
Signal words: already, yet, just, ever, never, so far.
Practise: write three life experiences with have/has + past participle.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب 4 جمل عن تجاربك في الحياة بالمضارع التام، استخدم فيها never و for و since.',
        promptEn: 'Write four sentences about your life experience in the present perfect, using never, for and since.',
        correctAnswer: null,
        criteria: 'صحة التصريف الثالث، والفرق بين for و since، وعدم الخلط مع الماضي البسيط.',
      },
    },
    {
      titleAr: 'المقارنة والتفضيل',
      titleEn: 'Comparatives & Superlatives',
      contentAr: `الصفات القصيرة: big → bigger → the biggest. الصفات الطويلة: expensive → more expensive → the most expensive.
شواذ: good → better → the best، bad → worse → the worst، far → further → the furthest.
المقارنة: A is bigger than B. A is more expensive than B.
التفضيل: This is the best option. She is the most experienced candidate.
التساوي: as good as. الفرق: much better, a little cheaper.
تدريب: قارن بين مدينتين تعرفهما في 3 جمل.`,
      contentEn: `Short adjectives: big, bigger, the biggest. Long adjectives: expensive, more expensive, the most expensive.
Irregular: good/better/best, bad/worse/worst, far/further/furthest.
Comparing: A is bigger than B. A is more expensive than B.
Superlative: This is the best option. She is the most experienced candidate.
Equality: as good as. Difference: much better, a little cheaper.
Practise: compare two cities you know in three sentences.`,
      task: {
        type: 'writing',
        promptAr: 'قارن بين مدينتين تعرفهما في 4 جمل باستخدام comparative و superlative.',
        promptEn: 'Compare two cities you know in four sentences using a comparative and a superlative.',
        correctAnswer: null,
        criteria: 'صحة صيغ المقارنة والتفضيل، واستخدام than و the بشكل صحيح.',
      },
    },
    {
      titleAr: 'المبني للمجهول (مقدمة)',
      titleEn: 'Passive Voice (Introduction)',
      contentAr: `المبني للمجهول بنستخدمه لما الفاعل مش مهم أو مش معروف.
التكوين: be + التصريف الثالث. The letter was sent. English is spoken everywhere.
في المضارع: is/are + p.p. في الماضي: was/were + p.p. في المستقبل: will be + p.p.
لو عايزين نقول مين عملها: by. The book was written by Naguib Mahfouz.
الفرق: Someone stole my bike (مبني للمعلوم) / My bike was stolen (مبني للمجهول).
تدريب: حوّل 3 جمل من المعلوم للمجهول.`,
      contentEn: `We use the passive when the doer is unknown or unimportant.
Form: be + past participle. The letter was sent. English is spoken everywhere.
Present: is/are + p.p. Past: was/were + p.p. Future: will be + p.p.
To name the doer, use by: The book was written by Naguib Mahfouz.
Contrast: Someone stole my bike (active) vs My bike was stolen (passive).
Practise: turn three active sentences into the passive.`,
      task: {
        type: 'quiz',
        promptAr: 'حوّل للمجهول: "They built this school in 1990." و "Someone cleans the office every day."',
        promptEn: 'Rewrite in the passive: "They built this school in 1990." "Someone cleans the office every day."',
        correctAnswer: 'This school was built in 1990. / The office is cleaned every day.',
        criteria: 'صحة استخدام be في الزمن المناسب مع التصريف الثالث.',
      },
    },
    {
      titleAr: 'العمل والمقابلات',
      titleEn: 'Work & Job Interviews',
      contentAr: `أسئلة المقابلة الشائعة: Tell me about yourself. Why do you want this job? What are your strengths?
الرد المنظم: خبرة → مهارة → مثال. I have three years of experience in accounting, and I improved our monthly closing process.
مفردات: CV, resume, salary, deadline, team player, overtime, promotion.
عبارات نافعة: I'm responsible for... I report to... I work well under pressure.
تدريب: جاوب على Tell me about yourself في 4 جمل.`,
      contentEn: `Common interview questions: Tell me about yourself. Why do you want this job? What are your strengths?
Structure your answer: experience, skill, example. I have three years of accounting experience and I improved our monthly closing process.
Vocabulary: CV, resume, salary, deadline, team player, overtime, promotion.
Useful phrases: I'm responsible for... I report to... I work well under pressure.
Practise: answer "Tell me about yourself" in four sentences.`,
      task: {
        type: 'speaking',
        promptAr: 'سجّل إجابة على سؤال "Tell me about yourself" في 4 جمل، مستخدمًا خبرتك ومهارة واحدة على الأقل.',
        promptEn: 'Record an answer to "Tell me about yourself" in four sentences, including your experience and one skill.',
        correctAnswer: null,
        criteria: 'وضوح البنية (خبرة، مهارة، مثال)، واستخدام مفردات العمل، والثقة في الأسلوب.',
      },
    },
    {
      titleAr: 'الصحة والجسم',
      titleEn: 'Health & The Body',
      contentAr: `أجزاء الجسم: head, back, stomach, throat, chest, arm, leg.
الشكوى: I have a headache. My throat hurts. I feel dizzy.
عند الدكتور: I'd like to make an appointment. I've had this pain for three days.
النصيحة: You should rest. You shouldn't eat late. Take this medicine twice a day.
مفردات: prescription, pharmacy, fever, cough, allergy.
تدريب: اشرح للدكتور الأعراض في 3 جمل.`,
      contentEn: `Body parts: head, back, stomach, throat, chest, arm, leg.
Complaints: I have a headache. My throat hurts. I feel dizzy.
At the doctor: I'd like to make an appointment. I've had this pain for three days.
Advice: You should rest. You shouldn't eat late. Take this medicine twice a day.
Vocabulary: prescription, pharmacy, fever, cough, allergy.
Practise: describe your symptoms to a doctor in three sentences.`,
      task: {
        type: 'reading',
        promptAr: "اقرأ النص وجاوب: Many people in Cairo now work from home two days a week. They save the time they used to spend travelling, but some say they work longer hours because the office is always in the next room. What do workers save? What problem do some of them report?",
        promptEn: "Read the text and answer: Many people in Cairo now work from home two days a week. They save the time they used to spend travelling, but some say they work longer hours because the office is always in the next room. What do workers save? What problem do some of them report?",
        correctAnswer: null,
        criteria: "إجابتين صحيحتين: بيوفروا وقت المواصلات، وبعضهم بيشتغل ساعات أطول.",
      },
    },
    {
      titleAr: 'الكتابة الإلكترونية (Emails)',
      titleEn: 'Writing Emails',
      contentAr: `بنية الإيميل المحترم: تحية → سبب الرسالة → التفاصيل → طلب واضح → خاتمة.
التحية: Dear Mr. Ahmed, / Dear Sir or Madam, وللزميل: Hi Sara,
الافتتاحية: I am writing to ask about... / Thank you for your email.
الطلب: Could you please send me the invoice? I would appreciate your help.
الخاتمة: Best regards, / Kind regards, وبعدها اسمك.
قاعدة مهمة: سطر واحد = فكرة واحدة، وممنوع الاختصارات العامية في إيميل الشغل.
تدريب: اكتب إيميل تطلب فيه تأجيل موعد.`,
      contentEn: `Structure of a professional email: greeting, reason, details, clear request, closing.
Greeting: Dear Mr. Ahmed, Dear Sir or Madam, or Hi Sara for a colleague.
Opening: I am writing to ask about... Thank you for your email.
Request: Could you please send me the invoice? I would appreciate your help.
Closing: Best regards, then your name.
Keep one idea per line and avoid slang in work email.
Practise: write an email asking to reschedule a meeting.`,
      task: {
        type: 'listening',
        promptAr: "اسمع دقيقة من المقطع من غير ترجمة، وبعدين اكتب فكرة رئيسية واحدة وسببين سمعتهم.",
        promptEn: "Listen to a minute of the clip without subtitles, then write one main idea and two reasons you heard.",
        correctAnswer: null,
        criteria: "فكرة رئيسية واضحة وسببين مرتبطين بالمقطع.",
      },
    },
  ],
};
