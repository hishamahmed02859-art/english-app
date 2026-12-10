import type { SeedLevel } from './types';

export const a1: SeedLevel = {
  code: 'A1',
  titleAr: 'المبتدئ',
  titleEn: 'Beginner',
  descriptionAr: 'بعد ما خلصت الحروف والأساسيات، هنا بتبدأ تتكلم عن حياتك: عيلتك، بيتك، اللي بتحبه، واللي بتقدر تعمله.',
  descriptionEn: 'Once the basics are behind you, this level is about your own life: family, home, what you like and what you can do.',
  lessons: [
    {
      titleAr: 'عيلتي: have و has و الملكية',
      titleEn: "My family: have, has and 's",
      contentAr: `كلمات العيلة: mother أم، father أب، sister أخت، brother أخ، son ابن، daughter بنت، wife زوجة، husband زوج.
عشان تقول مين في عيلتك استخدم have و has: I have two brothers. She has one sister.
مع he و she و it بنستخدم has، ومع I و you و we و they بنستخدم have.
لو عايز تقول إن حاجة بتاعة حد، ضيف 's على الاسم: my father's car عربية بابا، Sara's phone موبايل سارة.
السؤال: Do you have any brothers? How many sisters do you have?
الرد: Yes, I do. / No, I don't. I have one brother.
جرب دلوقتي: قول 3 جمل عن عيلتك.`,
      contentEn: `Family words: mother, father, sister, brother, son, daughter, wife, husband.
Use have and has to say who is in your family: I have two brothers. She has one sister.
With he, she and it we use has. With I, you, we and they we use have.
To say something belongs to a person, add 's: my father's car, Sara's phone.
Questions: Do you have any brothers? How many sisters do you have?
Answers: Yes, I do. / No, I don't. I have one brother.
Now say three sentences about your family.`,
      task: {
        type: 'reading',
        promptAr: "اقرأ النص وجاوب: My name is Mona. I live in a small flat in Cairo with my mother and my two brothers. There is a kitchen, a bathroom and two bedrooms. My favourite room is the kitchen because I like cooking. Who does Mona live with? Why does she like the kitchen?",
        promptEn: "Read the text and answer: My name is Mona. I live in a small flat in Cairo with my mother and my two brothers. There is a kitchen, a bathroom and two bedrooms. My favourite room is the kitchen because I like cooking. Who does Mona live with? Why does she like the kitchen?",
        correctAnswer: null,
        criteria: "إجابتين صحيحتين: بتعيش مع أمها وأخوها، وبتحب المطبخ لأنها بتحب الطبخ.",
      },
      extraTasks: [
        {
          type: 'writing',
          promptAr: "اكتب 4 جمل عن عيلتك: استخدم have أو has في جملتين، و's للملكية في جملة.",
          promptEn: "Write four sentences about your family: use have or has in two of them, and 's for possession in one.",
          correctAnswer: null,
          criteria: "أربع جمل كاملة، have مع I/we/they وhas مع he/she، و's مضافة على الاسم صح، وإملاء سليم.",
        },
      ],
    },
    {
      titleAr: 'بيتي: there is و there are',
      titleEn: 'My home: there is / there are',
      contentAr: `أوضة البيت: kitchen مطبخ، bedroom أوضة نوم، bathroom حمام، living room أوضة قعدة، hall طرقة.
لما تتكلم عن حاجة واحدة استخدم there is: There is a table in the kitchen.
ولما تتكلم عن أكتر من حاجة استخدم there are: There are two chairs.
النفي: There isn't a garden. There aren't any pictures on the wall.
السؤال: Is there a balcony? Are there any shops near your home?
الرد القصير: Yes, there is. / No, there aren't.
قول إيه اللي في أوضتك: There is a bed, a desk and a window.`,
      contentEn: `Rooms: kitchen, bedroom, bathroom, living room, hall.
Use there is for one thing: There is a table in the kitchen.
Use there are for more than one: There are two chairs.
Negative: There isn't a garden. There aren't any pictures on the wall.
Questions: Is there a balcony? Are there any shops near your home?
Short answers: Yes, there is. / No, there aren't.
Describe your room: There is a bed, a desk and a window.`,
      task: {
        type: 'quiz',
        promptAr: 'اختار الصح: ___ three bedrooms in my flat. (There is / There are)',
        promptEn: 'Choose the correct form: ___ three bedrooms in my flat. (There is / There are)',
        correctAnswer: 'There are',
        criteria: 'الاختيار الصح There are لأن الاسم بعده جمع، وفهم الفرق بين there is و there are.',
      },
    },
    {
      titleAr: 'اللي بحبه: like و love و hate',
      titleEn: 'What I like: like, love, hate',
      contentAr: `عشان تتكلم عن اللي بتحبه استخدم like و love و hate: I like tea. She loves music. I hate traffic.
لو الفعل اللي بعدهم فعل تاني، ضيف -ing: I like reading. He loves playing football. I hate waiting.
السؤال: Do you like cooking? What do you like doing at the weekend?
خلي بالك: I'd like معناها عايز دلوقتي، مش هواية: I'd like a coffee, please.
اكتب حاجتين بتحبهم وحاجة واحدة بتكرهها.`,
      contentEn: `Use like, love and hate to talk about things you enjoy or dislike: I like tea. She loves music. I hate traffic.
When the next word is another verb, add -ing: I like reading. He loves playing football. I hate waiting.
Questions: Do you like cooking? What do you like doing at the weekend?
Careful: I'd like means I want now, not a hobby. I'd like a coffee, please.
Write two things you like and one thing you hate.`,
      task: {
        type: 'speaking',
        promptAr: 'قول 3 جمل: حاجتين بتحبهم وحاجة بتكرهها، وجرب تستخدم فعل + ing في واحدة منهم.',
        promptEn: 'Say three sentences: two things you like and one you hate, using verb + -ing in at least one.',
        correctAnswer: null,
        criteria: 'استخدام like/love/hate صح، وإضافة -ing بعدهم لما يجي فعل، ونطق واضح.',
      },
      extraTasks: [
        {
          type: 'writing',
          promptAr: "اكتب 4 جمل: حاجتين بتحبهم، وحاجة بتكرهها، وجملة عن حد تاني بـ likes.",
          promptEn: "Write four sentences: two things you like, one you hate, and one about another person using likes.",
          correctAnswer: null,
          criteria: "استخدام like/love/hate صح، إضافة -ing لما يجي فعل بعدهم، وlikes مع he/she، وترتيب الجملة صح.",
        },
      ],
    },
    {
      titleAr: 'بتقدر تعمل إيه؟ can',
      titleEn: 'What can you do? The verb can',
      contentAr: `can + الفعل من غير to بتقول إنك قادر تعمل حاجة: I can swim. She can drive. They can speak French.
النفي: I can't cook. (أو cannot)
السؤال: Can you play the guitar? والرد: Yes, I can. / No, I can't.
can شكلها واحد مع كل الضمائر: he can، مش he cans.
وللطلب المهذب: Can you help me, please?
اكتب 4 حاجات بتقدر تعملها وحاجة واحدة مش بتقدر.`,
      contentEn: `can + verb (no to) shows ability: I can swim. She can drive. They can speak French.
Negative: I can't cook. (cannot)
Question: Can you play the guitar? Yes, I can. / No, I can't.
can never changes: he can, not he cans.
For a polite request: Can you help me, please?
Write four things you can do and one thing you can't.`,
      task: {
        type: 'listening',
        promptAr: "اسمع أول دقيقة من مقطع الدرس من غير ما تبص على الشاشة، وبعدين اكتب الجملة اللي فهمتها.",
        promptEn: "Listen to the first minute of your lesson clip without looking at the screen, then write the sentence you understood.",
        correctAnswer: null,
        criteria: "جملة قريبة من اللي في المقطع، ومعنى واضح.",
      },
    },
    {
      titleAr: 'الجو والفصول',
      titleEn: 'Weather and seasons',
      contentAr: `الفصول: spring الربيع، summer الصيف، autumn الخريف، winter الشتاء.
كلمات الجو: sunny مشمس، cloudy مغيم، rainy مطير، windy فيه هوا، hot حر، cold برد، warm دافي، cool بارد شوية.
السؤال: What's the weather like today? والرد: It's hot and sunny.
في مصر الصيف حر جدًا والشتا معتدل.
اتكلم عن الفصل اللي بتحبه: I like winter because it isn't hot.
قول دلوقتي الجو عامل إيه عندك.`,
      contentEn: `Seasons: spring, summer, autumn, winter.
Weather words: sunny, cloudy, rainy, windy, hot, cold, warm, cool.
Ask: What's the weather like today? Answer: It's hot and sunny.
In Egypt summers are very hot and winters are mild.
Talk about the season you like: I like winter because it isn't hot.
Say what the weather is like where you are today.`,
      task: {
        type: 'speaking',
        promptAr: 'قول جملتين عن الجو النهاردة، وجملة عن الفصل اللي بتحبه وليه.',
        promptEn: 'Say two sentences about the weather today, and one about the season you like and why.',
        correctAnswer: null,
        criteria: 'استخدام It\'s + كلمة الجو، وذكر فصل وسبب، ونطق واضح.',
      },
    },
    {
      titleAr: 'أسئلة بـ Do و Does',
      titleEn: 'Questions with do and does',
      contentAr: `عشان تسأل سؤال جوابه نعم أو لأ في المضارع، ابدأ بـ Do أو Does: Do you work here? Does she live in Cairo?
مع he و she و it بنستخدم does، والفعل يفضل زي ما هو: Does he like tea? مش Does he likes.
الرد القصير: Yes, I do. / No, she doesn't.
مع أدوات السؤال: Where do you live? What time does the class start?
جرب: اسأل 3 أسئلة بـ Do you...? وجاوب عليهم بنفسك.`,
      contentEn: `For yes/no questions in the present, start with Do or Does: Do you work here? Does she live in Cairo?
Use does with he, she and it, and keep the verb plain: Does he like tea? (not Does he likes)
Short answers: Yes, I do. / No, she doesn't.
With question words: Where do you live? What time does the class start?
Practise: ask three questions with Do you...? and answer them yourself.`,
      task: {
        type: 'quiz',
        promptAr: 'كمّل السؤال: ___ she work in a hospital? (Do / Does)',
        promptEn: 'Complete the question: ___ she work in a hospital? (Do / Does)',
        correctAnswer: 'Does',
        criteria: 'الاختيار الصح Does مع she، والفعل بعده من غير s.',
      },
      extraTasks: [
        {
          type: 'writing',
          promptAr: "اكتب 4 أسئلة: سؤالين بـ Do وسؤالين بـ Does، وبعد كل سؤال اكتب رد قصير.",
          promptEn: "Write four questions: two with Do and two with Does, and a short answer after each one.",
          correctAnswer: null,
          criteria: "Do مع I/you/we/they وDoes مع he/she/it، والفعل بعد does في المصدر من غير s، وردود قصيرة صحيحة.",
        },
      ],
    },
  ],
};
