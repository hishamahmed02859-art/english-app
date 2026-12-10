import type { SeedLevel } from './types';

export const a2: SeedLevel = {
  code: 'A2',
  titleAr: 'ما قبل المتوسط',
  titleEn: 'Pre-Intermediate',
  descriptionAr: 'هنا بتبدأ تحكي عن الماضي والمستقبل، وتتعامل في الشارع والمطعم.',
  descriptionEn: 'Start talking about the past and the future, and handle everyday situations.',
  lessons: [
    {
      titleAr: 'المضارع البسيط والمستمر',
      titleEn: 'Present Simple & Present Continuous',
      contentAr: `المضارع البسيط للروتين والحقائق: I work every day. She works in a bank.
مع he/she/it بنضيف s: he works, she goes, it rains.
المضارع المستمر للحاجة بتحصل دلوقتي: I am working now. They are studying.
كلمات بتفرّق بينهم: every day / usually / always (بسيط) مقابل now / at the moment (مستمر).
أفعال الحالة (like, want, know, need) مابتجيش في المستمر: I want water ✅، مش I am wanting.
تدريب: اكتب جملتين عن روتينك وجملة عن اللي بتعمله دلوقتي.`,
      contentEn: `Present simple is for routines and facts: I work every day. She works in a bank.
Add s for he, she, it: he works, she goes, it rains.
Present continuous is for actions happening now: I am working now. They are studying.
Signal words: every day, usually, always (simple) vs now, at the moment (continuous).
State verbs (like, want, know, need) do not take the continuous: I want water.
Practise: write two sentences about your routine and one about what you are doing right now.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب 4 جمل: جملتين عن روتينك اليومي بالمضارع البسيط، وجملتين عن اللي بيحصل دلوقتي بالمضارع المستمر.',
        promptEn: 'Write four sentences: two about your daily routine in the present simple and two about what is happening now.',
        correctAnswer: null,
        criteria: 'الفرق بين المضارع البسيط والمستمر، وإضافة s مع he/she/it، وعدم استخدام المستمر مع أفعال الحالة.',
      },
    },
    {
      titleAr: 'الماضي البسيط',
      titleEn: 'Past Simple',
      contentAr: `الأفعال المنتظمة بتاخد ed: work → worked, play → played.
الأفعال الشاذة لازم تتحفظ: go → went, eat → ate, see → saw, buy → bought.
النفي والسؤال بنستخدم did: I didn't go. Did you see him?
بعد did الفعل يرجع للمصدر: Did you went ❌ / Did you go ✅.
كلمات دالة: yesterday, last week, two days ago, in 2019.
تدريب: احكي 3 حاجات عملتها امبارح.`,
      contentEn: `Regular verbs add -ed: work, worked; play, played.
Irregular verbs must be memorised: go/went, eat/ate, see/saw, buy/bought.
Negatives and questions use did: I didn't go. Did you see him?
After did the verb goes back to the base form: Did you go?
Time markers: yesterday, last week, two days ago, in 2019.
Practise: tell three things you did yesterday.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب 4 جمل عن يوم أمس باستخدام الماضي البسيط، فيهم فعل شاذ واحد على الأقل.',
        promptEn: 'Write four sentences about yesterday in the past simple, including at least one irregular verb.',
        correctAnswer: null,
        criteria: 'صحة تصريف الأفعال في الماضي، واستخدام didn\'t بشكل صحيح، وترتيب الجملة.',
      },
    },
    {
      titleAr: 'حروف الجر والمكان',
      titleEn: 'Prepositions of Place',
      contentAr: `in = جوه، on = على سطح، at = نقطة محددة.
in the box, on the table, at the door, at the bus stop.
تحت: under. جنب: next to. بين: between. قدام: in front of. ورا: behind.
في المدينة: in Cairo, on Tahrir Street, at the corner.
أشهر غلطة: I am in home ❌ → I am at home ✅.
تدريب: صف مكان موبايلك دلوقتي في 3 جمل.`,
      contentEn: `in = inside, on = on a surface, at = a specific point.
in the box, on the table, at the door, at the bus stop.
under, next to, between, in front of, behind.
In a city: in Cairo, on Tahrir Street, at the corner.
A common mistake: "I am in home". Say "I am at home".
Practise: describe where your phone is in three sentences.`,
      task: {
        type: 'quiz',
        promptAr: 'كمّل: "The book is ___ the table." و "I am ___ home." و "She is ___ the bus stop."',
        promptEn: 'Complete: "The book is ___ the table." "I am ___ home." "She is ___ the bus stop."',
        correctAnswer: 'on / at / at',
        criteria: 'الاختيار الصحيح بين in و on و at في سياق المكان.',
      },
    },
    {
      titleAr: 'التسوق والمطاعم',
      titleEn: 'Shopping & Restaurants',
      contentAr: `في المحل: How much is this? Do you have a bigger size? Can I try it on?
في المطعم: A table for two, please. Can I see the menu? I'd like a chicken sandwich.
الحساب: Can I have the bill, please?
عبارات مجاملة: That's all, thanks. It was delicious.
أرقام مهمة: half price, ten percent off, change.
تدريب: اكتب حوار قصير بينك وبين الجرسون.`,
      contentEn: `In a shop: How much is this? Do you have a bigger size? Can I try it on?
In a restaurant: A table for two, please. Can I see the menu? I'd like a chicken sandwich.
Asking to pay: Can I have the bill, please?
Polite phrases: That's all, thanks. It was delicious.
Useful words: half price, ten percent off, change.
Practise: write a short dialogue between you and a waiter.`,
      task: {
        type: 'reading',
        promptAr: "اقرأ النص وجاوب: Last Saturday Sara went to the market with her father. They bought bread, cheese and fruit. Then it started to rain, so they went home early and watched a film. What did they buy? Why did they go home early?",
        promptEn: "Read the text and answer: Last Saturday Sara went to the market with her father. They bought bread, cheese and fruit. Then it started to rain, so they went home early and watched a film. What did they buy? Why did they go home early?",
        correctAnswer: null,
        criteria: "إجابتين صحيحتين: اشتروا عيش وجبنة وفاكهة، ورجعوا بدري عشان نزل مطر.",
      },
    },
    {
      titleAr: 'السفر والاتجاهات',
      titleEn: 'Travel & Directions',
      contentAr: `في المطار: Where is the gate? My flight is delayed. I have one bag.
الاتجاهات: turn left, turn right, go straight, take the second street.
السؤال: Excuse me, how do I get to the station? Is it far?
الرد: It's five minutes on foot. Take a taxi. It's next to the bank.
وسائل المواصلات: by bus, by train, on foot.
تدريب: اشرح الطريق من بيتك لأقرب صيدلية.`,
      contentEn: `At the airport: Where is the gate? My flight is delayed. I have one bag.
Directions: turn left, turn right, go straight, take the second street.
Ask: Excuse me, how do I get to the station? Is it far?
Answer: It's five minutes on foot. Take a taxi. It's next to the bank.
Transport: by bus, by train, on foot.
Practise: explain the way from your home to the nearest pharmacy.`,
      task: {
        type: 'speaking',
        promptAr: 'اشرح الطريق من بيتك لأقرب مركز تجاري في 3 جمل باستخدام turn left / go straight / next to.',
        promptEn: 'Explain the way from your home to the nearest mall in three sentences using turn left, go straight, next to.',
        correctAnswer: null,
        criteria: 'وضوح الاتجاهات، واستخدام حروف الجر والمصطلحات الصحيحة، والطلاقة أكثر من الدقة الكاملة.',
      },
    },
    {
      titleAr: 'المستقبل: will و going to',
      titleEn: 'Future: will & going to',
      contentAr: `will للقرارات اللحظية والتوقعات: I'll help you. It will rain tomorrow.
going to للخطط المتفق عليها: I'm going to study tonight. She is going to travel.
السؤال: Are you going to come? Will you help me?
النفي: I won't (will not) forget. I'm not going to eat now.
كلمات دالة: tomorrow, next week, tonight, in two days.
تدريب: اكتب خطتك لبكرة بـ going to، وقرار سريع بـ will.`,
      contentEn: `will is for instant decisions and predictions: I'll help you. It will rain tomorrow.
going to is for plans: I'm going to study tonight. She is going to travel.
Questions: Are you going to come? Will you help me?
Negatives: I won't forget. I'm not going to eat now.
Time markers: tomorrow, next week, tonight, in two days.
Practise: write your plan for tomorrow with going to, and a quick decision with will.`,
      task: {
        type: 'listening',
        promptAr: "شغل المقطع واسمع الحوار، وبعدين اكتب 3 جمل عن اللي حصل.",
        promptEn: "Play the clip, listen to the conversation, then write three sentences about what happened.",
        correctAnswer: null,
        criteria: "3 جمل مفهومة مرتبطة بالمقطع، وزمن ماضٍ صحيح.",
      },
    },
  ],
};
