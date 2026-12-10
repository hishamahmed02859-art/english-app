import type { SeedLevel } from './types';

/**
 * A0 is the ladder's first level: absolute zero, matching the course video's own
 * first chapter ("مستوى الابجديات"). Letters, sounds, first words and the
 * shortest possible sentences. Nothing here assumes the learner has ever seen
 * English before.
 */
export const a0: SeedLevel = {
  code: 'A0',
  titleAr: 'من الصفر',
  titleEn: 'From zero',
  descriptionAr: 'أول خطوة خالص: الحروف، الأصوات، أول كلمات، وأول جملة تقولها عن نفسك.',
  descriptionEn: 'The very first step: letters, sounds, first words, and your first sentence about yourself.',
  lessons: [
    {
      titleAr: 'الحروف الإنجليزية: من A لـ Z',
      titleEn: 'The English alphabet: A to Z',
      contentAr: `الإنجليزي 26 حرف، بنكتبهم كابيتال A B C ودول اسمهم capital letters، وصغير a b c ودول small letters.
الحروف المتحركة (vowels) خمسة: a, e, i, o, u. الباقي كله ساكن (consonants).
كل حرف له اسم، وله صوت. اسم الحرف غير صوته: حرف b اسمه "بي" لكن صوته /ب/.
تدريب: قول الحروف من A لـ Z بصوت عالي، وبعدين اكتبهم بإيدك.
مهم: الإنجليزي بيتكتب من الشمال لليمين، عكس العربي.`,
      contentEn: `English has 26 letters. We write them big (A B C, capital letters) and small (a b c).
Five of them are vowels: a, e, i, o, u. The rest are consonants.
A letter's name is not its sound: the letter b is called "bee" but its sound is /b/.
Practise: say the alphabet out loud, then write it by hand.
Remember: English is written left to right, the opposite of Arabic.`,
      task: {
        type: 'speaking',
        promptAr: 'قول الحروف من A لـ Z بصوت عالي وسجّل نفسك. لو وقفت، ابدأ من الحرف اللي وقفت عنده.',
        promptEn: 'Say the alphabet from A to Z out loud and record yourself. If you get stuck, restart from that letter.',
        correctAnswer: null,
        criteria: 'نطق أسماء الحروف بوضوح، والترتيب الصحيح، والتشجيع على المحاولة الكاملة.',
      },
    },
    {
      titleAr: 'أصوات الحروف: أول كلمة تنطقها صح',
      titleEn: 'Letter sounds: your first correct words',
      contentAr: `كل حرف ساكن له صوت قصير: b /ب/, d /د/, f /ف/, m /م/, n /ن/, s /س/.
أصوات مش موجودة في العربي ولازم نتدرب عليها: p (زي p in pen)، v (زي v in very)، th (زي th in think).
كلمات أولى: cat (قطة)، dog (كلب)، pen (قلم)، book (كتاب)، sun (شمس)، milk (لبن).
تدريب: انطق كل كلمة بصوت عالي 3 مرات، وراقب شفايفك في المراية.
القاعدة: اسمع الأول، وبعدين انطق، وبعدين اكتب.`,
      contentEn: `Each consonant has a short sound: b, d, f, m, n, s.
Three sounds Arabic speakers must practise: p (pen), v (very), th (think).
First words: cat, dog, pen, book, sun, milk.
Practise: say each word out loud three times and watch your lips in a mirror.
The rule: listen first, then speak, then write.`,
      task: {
        type: 'speaking',
        promptAr: 'انطق الكلمات دي: pen, very, think, book, milk. سجّل نفسك واسمع الفرق بين p و b.',
        promptEn: 'Say these words: pen, very, think, book, milk. Record yourself and listen for the difference between p and b.',
        correctAnswer: null,
        criteria: 'وضوح الأصوات الثلاثة p و v و th، ونطق الكلمات الخمسة كاملة.',
      },
    },
    {
      titleAr: 'التحيات وأول تعارف',
      titleEn: 'Greetings and first hellos',
      contentAr: `التحية الأساسية: Hello أو Hi. في الصبح: Good morning. بعد الضهر: Good afternoon. بالليل: Good evening.
للتعريف بنفسك: My name is Ahmed. أو I am Ahmed.
للسؤال: What is your name?
وقت الوداع: Goodbye أو See you.
تدريب: قول تحية حسب الوقت، وعرّف نفسك في جملتين.`,
      contentEn: `Basic greeting: Hello or Hi. In the morning: Good morning. After noon: Good afternoon. At night: Good evening.
Introduce yourself: My name is Ahmed, or I am Ahmed.
Ask: What is your name?
Say goodbye: Goodbye or See you.
Practise: greet by the time of day, then introduce yourself in two sentences.`,
      task: {
        type: 'speaking',
        promptAr: 'قول: تحية مناسبة للصبح، وبعدها اسمك، وبعدها وداع. سجّل نفسك.',
        promptEn: 'Say a morning greeting, then your name, then goodbye. Record yourself.',
        correctAnswer: null,
        criteria: 'استخدام Good morning وMy name is... وGoodbye بشكل صحيح ومفهوم.',
      },
    },
    {
      titleAr: 'الأرقام من 0 لـ 20',
      titleEn: 'Numbers 0 to 20',
      contentAr: `الأرقام: zero, one, two, three, four, five, six, seven, eight, nine, ten.
بعد العشرة: eleven, twelve, thirteen, fourteen, fifteen, sixteen, seventeen, eighteen, nineteen, twenty.
بنستخدمهم في: العمر (I am twenty years old)، السعر (five pounds)، التليفون.
تدريب: عدّ من 0 لـ 20 بصوت عالي، وبعدين بالعكس.`,
      contentEn: `Numbers: zero to ten. Then eleven to twenty.
We use them for age (I am twenty years old), prices (five pounds) and phone numbers.
Practise: count from 0 to 20 out loud, then count backwards.`,
      task: {
        type: 'speaking',
        promptAr: 'عدّ من 0 لـ 20 بصوت عالي، وبعدين قول عمرك برقم إنجليزي.',
        promptEn: 'Count from 0 to 20 out loud, then say your age in English.',
        correctAnswer: null,
        criteria: 'نطق الأرقام بالترتيب الصحيح وقول العمر بجملة كاملة.',
      },
    },
    {
      titleAr: 'الألوان',
      titleEn: 'Colours',
      contentAr: `الألوان: red, blue, green, yellow, black, white, orange, brown, grey, pink.
بنقول: The pen is blue. أو I like red.
السؤال: What is your favourite colour? الرد: My favourite colour is green.
تدريب: بص حواليك وسمّي 5 حاجات بلونها: The book is white.`,
      contentEn: `Colours: red, blue, green, yellow, black, white, orange, brown, grey, pink.
Say: The pen is blue. I like red.
Ask: What is your favourite colour? Answer: My favourite colour is green.
Practise: name five things around you with their colour.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب 3 جمل عن حاجات حواليك واذكر لونها: The cup is white.',
        promptEn: 'Write three sentences about things around you with their colour: The cup is white.',
        correctAnswer: null,
        criteria: 'جمل صحيحة بتركيب The + اسم + is + لون، وإملاء سليم للألوان.',
      },
    },
    {
      titleAr: 'أنا وأنت وهو: الضمائر',
      titleEn: 'I, you, he, she: pronouns',
      contentAr: `الضمائر: I (أنا), you (أنت), he (هو), she (هي), it (هو/هي لغير العاقل), we (إحنا), they (هم).
بنستخدم he للولد والراجل، she للبنت والست، it للحاجات والحيوانات.
تدريب: بص على 4 أشخاص حواليك وقول he أو she لكل واحد.`,
      contentEn: `Pronouns: I, you, he, she, it, we, they.
Use he for a man or boy, she for a woman or girl, it for things and animals.
Practise: look at four people around you and say he or she for each.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب 4 جمل بضمائر مختلفة: She is my sister. It is a cat.',
        promptEn: 'Write four sentences with different pronouns: She is my sister. It is a cat.',
        correctAnswer: null,
        criteria: 'استخدام الضمير المناسب لكل جملة، وعدم الخلط بين he و she.',
      },
    },
    {
      titleAr: 'فعل الكون: am, is, are',
      titleEn: 'The verb to be: am, is, are',
      contentAr: `أهم فعل في الإنجليزي: am / is / are.
I am. You are. He is. She is. It is. We are. They are.
أمثلة: I am a student. She is from Egypt. They are happy.
النفي: I am not tired. He is not here. بنضيف not بعد الفعل.
السؤال: Are you a student? Is she here؟
تدريب: اكتب 3 جمل عن نفسك بفعل to be.`,
      contentEn: `The most important verb: am / is / are.
I am. You are. He is. She is. It is. We are. They are.
Examples: I am a student. She is from Egypt. They are happy.
Negative: I am not tired. He is not here.
Question: Are you a student? Is she here?
Practise: write three sentences about yourself with the verb to be.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب 3 جمل عن نفسك بفعل am/is/are، وجملة واحدة بالنفي.',
        promptEn: 'Write three sentences about yourself with am/is/are, and one negative sentence.',
        correctAnswer: null,
        criteria: 'مطابقة الفعل للضمير، واستخدام not بشكل صحيح في النفي.',
      },
    },
    {
      titleAr: 'ده وده؟ this و that',
      titleEn: 'This and that',
      contentAr: `this للحاجة القريبة: This is a book. و that للحاجة البعيدة: That is a car.
السؤال: What is this? الرد: This is a pen.
الجمع: these (دول) و those (دول بعيد). These are books.
تدريب: سمّي 3 حاجات قريبة منك و3 بعيدة.`,
      contentEn: `this for something near: This is a book. that for something far: That is a car.
Ask: What is this? Answer: This is a pen.
Plural: these and those. These are books.
Practise: name three things near you and three far from you.`,
      task: {
        type: 'speaking',
        promptAr: 'بص حواليك وقول 3 جمل بـ this و3 جمل بـ that. سجّل نفسك.',
        promptEn: 'Look around and say three sentences with this and three with that. Record yourself.',
        correctAnswer: null,
        criteria: 'الفرق بين this و that في الاستخدام، وجمل كاملة مفهومة.',
      },
    },
    {
      titleAr: 'المفرد والجمع',
      titleEn: 'One and many: plurals',
      contentAr: `الجمع العادي بنضيف s: book → books، pen → pens.
لو الكلمة ختمت بـ s, sh, ch, x بنضيف es: box → boxes.
لو ختمت بحرف ساكن + y بنحوّلها ies: city → cities.
شواذ مهمة: man → men، woman → women، child → children، foot → feet.
مع الجمع بنستخدم are: The books are new.`,
      contentEn: `Regular plural: add s. book → books, pen → pens.
Words ending in s, sh, ch, x take es: box → boxes.
Consonant + y becomes ies: city → cities.
Important irregulars: man → men, woman → women, child → children, foot → feet.
With a plural we use are: The books are new.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب جمع الكلمات دي: book, box, city, man, child. وبعدين جملة واحدة بالجمع.',
        promptEn: 'Write the plural of: book, box, city, man, child. Then write one sentence with a plural.',
        correctAnswer: 'books, boxes, cities, men, children',
        criteria: 'صحة قواعد الجمع الخمسة، واستخدام are مع الجمع في الجملة.',
      },
    },
    {
      titleAr: 'أول سؤال: من؟ إيه؟ فين؟',
      titleEn: 'First questions: who, what, where',
      contentAr: `أدوات السؤال: What (إيه)، Who (مين)، Where (فين)، When (إمتى).
أمثلة: What is your name? Who is he? Where are you from? When is your birthday?
ترتيب السؤال: أداة السؤال + الفعل + الفاعل. Where are you from?
تدريب: اسأل 4 أسئلة عن شخص تعرفه.`,
      contentEn: `Question words: What, Who, Where, When.
Examples: What is your name? Who is he? Where are you from? When is your birthday?
Question order: question word + verb + subject. Where are you from?
Practise: ask four questions about someone you know.`,
      task: {
        type: 'reading',
        promptAr: "اقرأ النص القصير ده وجاوب على السؤالين: This is Ali. Ali is ten years old. He has a small cat. The cat is white and it likes milk. How old is Ali? What colour is the cat?",
        promptEn: "Read this short text and answer the two questions: This is Ali. Ali is ten years old. He has a small cat. The cat is white and it likes milk. How old is Ali? What colour is the cat?",
        correctAnswer: null,
        criteria: "قراءة صحيحة للنص، وإجابتين صحيحتين: علي عنده عشر سنين، والقطة لونها أبيض.",
      },
    },
    {
      titleAr: 'الأيام والشهور والوقت',
      titleEn: 'Days, months and telling the time',
      contentAr: `أيام الأسبوع: Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday.
الشهور: January, February, March, April, May, June, July, August, September, October, November, December.
الوقت: It is three o'clock. It is half past three (3:30). It is quarter past three (3:15).
تدريب: قول اليوم والشهر النهارده، والوقت دلوقتي.`,
      contentEn: `Days: Sunday to Saturday.
Months: January to December.
Time: It is three o'clock. Half past three (3:30). Quarter past three (3:15).
Practise: say today's day and month, and the time now.`,
      task: {
        type: 'speaking',
        promptAr: 'قول اليوم والشهر النهارده، والوقت دلوقتي، في 3 جمل. سجّل نفسك.',
        promptEn: 'Say today\'s day, the month, and the time now in three sentences. Record yourself.',
        correctAnswer: null,
        criteria: 'نطق أيام الأسبوع والشهور صح، وقول الوقت بصيغة صحيحة.',
      },
    },
    {
      titleAr: 'أول قراءة: جملة قصيرة كاملة',
      titleEn: 'First reading: a short complete sentence',
      contentAr: `اقرأ الجملة دي بصوت عالي: My name is Ali. I am twenty years old. I am from Egypt. I am a student.
كل جملة فيها: فاعل + فعل + باقي الجملة.
بعد القراءة، غطّي الجملة وحاول تكتبها من الذاكرة.
ده أهم تمرين في المستوى ده: تقرا، تفهم، وتكتب.`,
      contentEn: `Read this out loud: My name is Ali. I am twenty years old. I am from Egypt. I am a student.
Every sentence has a subject, a verb and the rest.
After reading, cover the sentence and write it from memory.
That is the most important exercise at this level: read it, understand it, write it.`,
      task: {
        type: 'listening',
        promptAr: "شغل مقطع الدرس واسمع أول دقيقة، وبعدين اكتب 3 كلمات إنجليزية سمعتها.",
        promptEn: "Play your lesson clip and listen to the first minute, then write three English words you heard.",
        correctAnswer: null,
        criteria: "ذكر كلمات موجودة فعلًا في المقطع، ومحاولة كتابة صحيحة قدر الإمكان.",
      },
    },
  ],
};
