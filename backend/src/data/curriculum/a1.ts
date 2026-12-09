import type { SeedLevel } from './types';

export const a1: SeedLevel = {
  code: 'A1',
  titleAr: 'المبتدئ التام',
  titleEn: 'Absolute Beginner',
  descriptionAr: 'أول خطوة: الحروف، الأصوات، التحيات، والأرقام. هنا بتبدأ تتكلم جمل قصيرة عن نفسك.',
  descriptionEn: 'The first step: letters, sounds, greetings and numbers. You start speaking short sentences about yourself.',
  lessons: [
    {
      titleAr: 'الحروف والأصوات (Alphabet & Phonics)',
      titleEn: 'Alphabet & Phonics',
      contentAr: `الإنجليزي 26 حرف، لكن فيه حوالي 44 صوت. الفرق ده هو سبب معظم مشاكل النطق عند العرب.
الحروف المتحركة (vowels) خمسة: a, e, i, o, u، وكل واحد فيهم له صوت قصير وصوت طويل.
مثال: a في cat قصير، وفي cake طويل. و e في آخر الكلمة غالبًا مابتتنطقش لكنها بتطوّل الحركة اللي قبلها: like, home, name.
الحروف الساكنة اللي مش موجودة في العربي: p و v و th، ودول أهم حاجات نتدرب عليها.
تدريب: انطق cat / cut / coat بصوت عالي وراقب شكل شفايفك.
القاعدة الذهبية: اسمع الأول، وبعدين اكتب.`,
      contentEn: `English has 26 letters but about 44 sounds, and that gap is why spelling rarely matches pronunciation.
The five vowels are a, e, i, o, u. Each has a short sound and a long sound: cat vs cake.
A silent final e usually makes the vowel before it long: like, home, name.
Three consonants Arabic speakers must practise: p, v and th.
Say cat, cut and coat out loud and watch your lips change shape.
Listen first, write later.`,
      task: {
        type: 'speaking',
        promptAr: 'انطق الكلمات دي بصوت عالي: cat, cake, ship, sheep. سجّل نفسك واسمع الفرق بين الحركة القصيرة والطويلة.',
        promptEn: 'Say these words out loud: cat, cake, ship, sheep. Record yourself and listen for the short vs long vowel.',
        correctAnswer: null,
        criteria: 'وضوح نطق الحركات القصيرة والطويلة، والتفريق بين p و b، والتشجيع على المحاولة مهما كان الخطأ.',
      },
    },
    {
      titleAr: 'التحيات والتعريف بالنفس',
      titleEn: 'Greetings & Introductions',
      contentAr: `أشهر تحية: Hello / Hi. وفي الصبح: Good morning. في المساء: Good evening.
للتعريف بنفسك: My name is Ahmed. I am from Egypt. I am a student.
للسؤال: What is your name? Where are you from? What do you do?
لما حد يعرّف نفسه عليك، الرد المهذب: Nice to meet you.
وقت الوداع: Goodbye / See you later.
جرب دلوقتي: عرّف نفسك في 3 جمل بس.`,
      contentEn: `Common greetings: Hello, Hi. In the morning: Good morning. In the evening: Good evening.
Introduce yourself: My name is Ahmed. I am from Egypt. I am a student.
Ask: What is your name? Where are you from? What do you do?
When you meet someone new, say: Nice to meet you.
Say goodbye with: Goodbye, or See you later.
Try it now: introduce yourself in three sentences.`,
      task: {
        type: 'writing',
        promptAr: 'اكتب 3 جمل تعرّف فيها بنفسك: اسمك، بلدك، وشغلك أو دراستك.',
        promptEn: 'Write three sentences introducing yourself: your name, your country, and your job or study.',
        correctAnswer: null,
        criteria: 'استخدام My name is / I am from / I am a بشكل صحيح، وترتيب الكلمات في الجملة الإنجليزية.',
      },
    },
    {
      titleAr: 'الأرقام والألوان',
      titleEn: 'Numbers & Colors',
      contentAr: `الأرقام من 1 لـ 12 لازم تتحفظ زي ما هي: one, two, three... twelve.
من 13 لـ 19 بنضيف teen: thirteen, fourteen... ومن 20 لفوق بنضيف ty: twenty, thirty.
الألوان الأساسية: red, blue, green, yellow, black, white, orange, brown.
السؤال عن اللون: What color is it? والرد: It is red.
ملاحظة مهمة: اللون صفة بتتقدم الاسم: a red car، مش a car red.
تدريب: عدّ من 1 لـ 20 بصوت عالي، وبعدها سمّي 5 ألوان حواليك.`,
      contentEn: `Learn one to twelve by heart: one, two, three ... twelve.
Thirteen to nineteen end in -teen. Twenty and above end in -ty: twenty, thirty.
Basic colors: red, blue, green, yellow, black, white, orange, brown.
Ask: What color is it? Answer: It is red.
Adjectives come before the noun in English: a red car, not a car red.
Practise: count to twenty out loud, then name five colors around you.`,
      task: {
        type: 'quiz',
        promptAr: 'اختار الشكل الصحيح: "سيارة حمراء" بالإنجليزي هي (a red car / a car red / red a car)؟ واكتب رقم 15 بالحروف.',
        promptEn: 'Choose the correct form for "a red car" and write the number 15 in words.',
        correctAnswer: 'a red car; fifteen',
        criteria: 'ترتيب الصفة قبل الاسم، وكتابة الرقم fifteen بشكل صحيح.',
      },
    },
    {
      titleAr: 'الضمائر وفعل Verb to be',
      titleEn: 'Pronouns & Verb to be',
      contentAr: `الضمائر: I, you, he, she, it, we, they.
فعل to be بيتصرّف: I am / you are / he is / she is / it is / we are / they are.
النفي: I am not, he is not (isn't), they are not (aren't).
السؤال: Are you a teacher? Is she from Egypt? والإجابة القصيرة: Yes, I am / No, I'm not.
أشهر غلطة: I am agree ❌. الصح: I agree ✅ لأن agree فعل مش صفة.
تدريب: كوّن 3 جمل بـ am / is / are عن ناس تعرفهم.`,
      contentEn: `Subject pronouns: I, you, he, she, it, we, they.
Verb to be: I am, you are, he is, she is, it is, we are, they are.
Negatives: I am not, he isn't, they aren't.
Questions: Are you a teacher? Is she from Egypt? Short answers: Yes, I am. No, I'm not.
A very common mistake is "I am agree". Say "I agree": agree is a verb.
Practise: make three sentences with am, is and are about people you know.`,
      task: {
        type: 'quiz',
        promptAr: 'كمّل: "She ___ my sister." و "They ___ from Alexandria." و "I ___ a student."',
        promptEn: 'Complete: "She ___ my sister." "They ___ from Alexandria." "I ___ a student."',
        correctAnswer: 'is / are / am',
        criteria: 'تصريف فعل to be بشكل صحيح مع كل ضمير.',
      },
    },
    {
      titleAr: 'الأيام والشهور والوقت',
      titleEn: 'Days, Months & Time',
      contentAr: `أيام الأسبوع: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.
الشهور: January لحد December. لاحظ إن الشهور والأيام بحرف كبير في الإنجليزي.
السؤال عن الوقت: What time is it? الرد: It's seven o'clock / It's half past six / It's quarter to eight.
حروف الجر مع الوقت: at 7 o'clock، on Monday، in July.
تدريب: قول 3 مواعيد من يومك بالإنجليزي: I wake up at 6. I study on Sunday.`,
      contentEn: `Days: Monday through Sunday. Months: January through December. Days and months take a capital letter.
Ask the time: What time is it? Answer: It's seven o'clock, half past six, quarter to eight.
Prepositions: at 7 o'clock, on Monday, in July.
Practise: describe three times in your day. I wake up at 6. I study on Sunday.`,
      task: {
        type: 'writing',
        promptAr: "اكتب 3 جمل عن يومك باستخدام at / on / in (مثال: I study English at 8 o'clock).",
        promptEn: 'Write three sentences about your day using at, on and in.',
        correctAnswer: null,
        criteria: 'الاستخدام الصحيح لـ at مع الساعة، on مع اليوم، in مع الشهر، وكتابة الأيام بحرف كبير.',
      },
    },
    {
      titleAr: 'المفردات اليومية (طعام، أسرة، منزل)',
      titleEn: 'Everyday Vocabulary: Food, Family, Home',
      contentAr: `الأسرة: father, mother, brother, sister, son, daughter, husband, wife.
الطعام: bread, rice, chicken, meat, vegetables, fruit, water, tea, coffee.
المنزل: kitchen, bedroom, bathroom, living room, door, window, table.
عبارات نافعة: I like tea. I don't like coffee. I have two brothers.
لاحظ الفرق: I have (عندي) مش I am have.
تدريب: اكتب 5 كلمات من مطبخك بالإنجليزي وضعها في جملة.`,
      contentEn: `Family: father, mother, brother, sister, son, daughter, husband, wife.
Food: bread, rice, chicken, meat, vegetables, fruit, water, tea, coffee.
Home: kitchen, bedroom, bathroom, living room, door, window, table.
Useful sentences: I like tea. I don't like coffee. I have two brothers.
Say "I have", never "I am have".
Practise: write five words from your kitchen and use each one in a sentence.`,
      task: {
        type: 'writing',
        promptAr: "اكتب 4 جمل عن أسرتك وأكل بتحبه، مستخدمًا have / like / don't like.",
        promptEn: "Write four sentences about your family and food you like, using have, like and don't like.",
        correctAnswer: null,
        criteria: "صحة استخدام have و like و don't like، وتنوع المفردات، وبناء الجملة الأساسي.",
      },
    },
  ],
};
