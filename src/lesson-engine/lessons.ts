import { DifficultyLevel, LanguageId, Lesson } from '../shared/types';

export const LESSONS: Lesson[] = [
  // =========================================================================
  // ENGLISH LESSONS
  // =========================================================================
  {
    id: 'en-01-home-row',
    languageId: 'en',
    level: 'beginner',
    orderIndex: 1,
    title: 'Home Row Foundation',
    category: 'Home Row',
    instructions:
      'Rest your fingers gently on A S D F and J K L ;. Strike each key without looking down and return your finger to its home position.',
    targetText: 'asdf jkl; asdf jkl; fjdk slaj dkfj aass ddff jjkk ll;; fall lad ask dad sad',
    targetWpm: 20,
    targetAccuracy: 94,
  },
  {
    id: 'en-02-top-row',
    languageId: 'en',
    level: 'beginner',
    orderIndex: 2,
    title: 'Top Row Reach',
    category: 'Top Row',
    instructions:
      'Reach upward from the home row to Q W E R T and Y U I O P, returning to A S D F and J K L ; after every stroke.',
    targetText: 'qwer uiop qwer tyui root tree port quiet write power type your route',
    targetWpm: 22,
    targetAccuracy: 94,
  },
  {
    id: 'en-03-bottom-row',
    languageId: 'en',
    level: 'beginner',
    orderIndex: 3,
    title: 'Bottom Row Control',
    category: 'Bottom Row',
    instructions:
      'Curl fingers downward to reach Z X C V B and N M , . /. Keep wrists level and relaxed.',
    targetText: 'zxcv bnm, zxcv mnbv calm zinc box van next cave zone moon back move',
    targetWpm: 24,
    targetAccuracy: 94,
  },
  {
    id: 'en-04-all-letters',
    languageId: 'en',
    level: 'beginner',
    orderIndex: 4,
    title: 'Full Alphabet Integration',
    category: 'All Letters',
    instructions:
      'Combine all three letter rows smoothly using steady rhythm rather than bursts of speed.',
    targetText: 'the quick brown fox jumps over the lazy dog while bright stars shine above quiet hills',
    targetWpm: 28,
    targetAccuracy: 95,
  },
  {
    id: 'en-05-capital-letters',
    languageId: 'en',
    level: 'intermediate',
    orderIndex: 5,
    title: 'Shift Key & Capital Letters',
    category: 'Capital Letters',
    instructions:
      'Use the opposite pinky for Shift: hold Right Shift for left-hand capitals and Left Shift for right-hand capitals.',
    targetText: 'London Tokyo Dhaka Cairo Karachi New York Berlin Paris Monday Friday January August',
    targetWpm: 32,
    targetAccuracy: 95,
  },
  {
    id: 'en-06-numbers',
    languageId: 'en',
    level: 'intermediate',
    orderIndex: 6,
    title: 'Number Row Precision',
    category: 'Numbers',
    instructions:
      'Extend each finger cleanly to the top number row (1 through 0) and return immediately to home row.',
    targetText: '10 24 38 47 56 69 72 85 93 01 Room 402 at 19:30 on 25 May 2026 cost 1850',
    targetWpm: 30,
    targetAccuracy: 95,
  },
  {
    id: 'en-07-symbols',
    languageId: 'en',
    level: 'intermediate',
    orderIndex: 7,
    title: 'Punctuation & Symbols',
    category: 'Symbols',
    instructions:
      'Practice shifted punctuation and common technical symbols with accurate pinky placement.',
    targetText: 'user@domain.com #42 (50% + 25%) = $75.00; [note: "ready?"] {status: ok!}',
    targetWpm: 28,
    targetAccuracy: 93,
  },
  {
    id: 'en-08-words',
    languageId: 'en',
    level: 'intermediate',
    orderIndex: 8,
    title: 'High-Frequency Word Flow',
    category: 'Words',
    instructions:
      'Read slightly ahead of your fingers to link common English words into fluid muscle memory.',
    targetText: 'practice system keyboard language memory rhythm accuracy speed progress focus learning design',
    targetWpm: 40,
    targetAccuracy: 96,
  },
  {
    id: 'en-09-sentences',
    languageId: 'en',
    level: 'advanced',
    orderIndex: 9,
    title: 'Complete Sentence Fluency',
    category: 'Sentences',
    instructions:
      'Maintain an even cadence across spaces, commas, and terminal punctuation.',
    targetText:
      'Consistent daily practice builds lasting finger memory. Accuracy always comes before raw speed, because clean habits scale naturally.',
    targetWpm: 48,
    targetAccuracy: 96,
  },
  {
    id: 'en-10-paragraphs',
    languageId: 'en',
    level: 'advanced',
    orderIndex: 10,
    title: 'Extended Paragraph Mastery',
    category: 'Paragraphs',
    instructions:
      'Sustain posture, steady breathing, and rhythmic keystrokes across a multi-sentence editorial passage.',
    targetText:
      'Touch typing transforms the keyboard from an obstacle into a direct extension of thought. When every finger knows its home row anchor and returns automatically after each reach, your eyes stay on your ideas rather than searching for keys.',
    targetWpm: 55,
    targetAccuracy: 97,
  },

  // =========================================================================
  // BANGLA LESSONS (Phonetic + Bijoy-Style)
  // =========================================================================
  {
    id: 'bn-01-vowels',
    languageId: 'bn',
    level: 'beginner',
    orderIndex: 1,
    title: 'স্বরবর্ণ পরিচিতি (Basic Vowels)',
    category: 'Basic Characters',
    instructions:
      'Practice foundational Bangla vowels. With Bangla Phonetic, type O, a, i, I, u, U, e, oi, o, ou.',
    targetText: 'অ আ ই ঈ উ ঊ ঋ এ ঐ ও ঔ অ আ ই ঈ উ ঊ',
    targetWpm: 15,
    targetAccuracy: 92,
  },
  {
    id: 'bn-02-consonants',
    languageId: 'bn',
    level: 'beginner',
    orderIndex: 2,
    title: 'ব্যঞ্জনবর্ণ অনুশীলন (Consonants)',
    category: 'Vowels and Consonants',
    instructions:
      'Practice core Bangla consonants across the varga rows. Use Shift for aspirated or retroflex/dental pairs.',
    targetText: 'ক খ গ ঘ ঙ চ ছ জ ঝ ট ঠ ড ঢ ত থ দ ধ ন প ফ ব ভ ম য র ল শ ষ স হ',
    targetWpm: 16,
    targetAccuracy: 92,
  },
  {
    id: 'bn-03-kar-fala',
    languageId: 'bn',
    level: 'beginner',
    orderIndex: 3,
    title: 'কার ও ফলা অনুশীলন (Kar & Fala)',
    category: 'কার and ফলা',
    instructions:
      'Combine consonants with vowel signs (া ি ী ু ূ ে ৈ ো ৌ) and common fala forms.',
    targetText: 'কা কি কী কু কূ কে কৈ কো কৌ বাবা মা নদী ফুল মেঘ বই নৌকা',
    targetWpm: 18,
    targetAccuracy: 92,
  },
  {
    id: 'bn-04-phonetic-drill',
    languageId: 'bn',
    layoutId: 'bn-phonetic',
    level: 'intermediate',
    orderIndex: 4,
    title: 'ফোনেটিক টাইপিং অনুশীলন (Phonetic Drill)',
    category: 'Phonetic Exercises',
    instructions:
      'Switch to Bangla Phonetic layout and type words naturally using Romanized sound mappings.',
    targetText: 'আমার সোনার বাংলা আমি তোমায় ভালোবাসি আকাশ বাতাস নদী',
    targetWpm: 22,
    targetAccuracy: 93,
  },
  {
    id: 'bn-05-bijoy-drill',
    languageId: 'bn',
    layoutId: 'bn-bijoy-style',
    level: 'intermediate',
    orderIndex: 5,
    title: 'বিজয়-স্টাইল ফিক্সড কী অনুশীলন (Bijoy-Style Drill)',
    category: 'Bijoy Exercises',
    instructions:
      'Switch to Bangla Fixed (Bijoy-Style Configurable) layout. Use the home row keys (f d s a g h j k l) and g for hasant links.',
    targetText: 'কাম নাম দাম বাম হাত পাত রাত দিন মন জন ধন',
    targetWpm: 22,
    targetAccuracy: 93,
  },
  {
    id: 'bn-06-juktakkhor',
    languageId: 'bn',
    level: 'intermediate',
    orderIndex: 6,
    title: 'যুক্তাক্ষর অনুশীলন (Compound Letters)',
    category: 'Common যুক্তাক্ষর',
    instructions:
      'Join consonants using hasant (+) in Phonetic or (g) in Bijoy-style to form clean Bangla conjuncts.',
    targetText: 'শিক্ষা বিজ্ঞান প্রিয় সুন্দর কম্পিউটার শান্তি রাষ্ট্র বন্ধু',
    targetWpm: 24,
    targetAccuracy: 93,
  },
  {
    id: 'bn-07-words-sentences',
    languageId: 'bn',
    level: 'intermediate',
    orderIndex: 7,
    title: 'বাংলা শব্দ ও বাক্য (Words & Sentences)',
    category: 'Sentences',
    instructions:
      'Type meaningful Bangla sentences including dari (।) punctuation at the end of each clause.',
    targetText: 'প্রতিদিন নিয়মিত অনুশীলন করলে বাংলা টাইপিং দ্রুত এবং নির্ভুল হয়।',
    targetWpm: 28,
    targetAccuracy: 94,
  },
  {
    id: 'bn-08-paragraphs',
    languageId: 'bn',
    level: 'advanced',
    orderIndex: 8,
    title: 'বাংলা অনুচ্ছেদ দক্ষতা (Bangla Paragraph)',
    category: 'Paragraphs',
    instructions:
      'Complete a full Bangla paragraph combining kar, fala, reph, and compound letters smoothly.',
    targetText:
      'মাতৃভাষায় দ্রুত ও নির্ভুলভাবে লিখতে পারা একটি চমৎকার দক্ষতা। প্রতিদিন দশ মিনিট মনোযোগ দিয়ে অনুশীলন করলে কিবোর্ডের প্রতিটি অক্ষরের অবস্থান আঙুলের ডগায় চলে আসে।',
    targetWpm: 34,
    targetAccuracy: 95,
  },

  // =========================================================================
  // ARABIC LESSONS (RTL)
  // =========================================================================
  {
    id: 'ar-01-basic-letters',
    languageId: 'ar',
    level: 'beginner',
    orderIndex: 1,
    title: 'الحروف الأساسية (Basic Arabic Letters)',
    category: 'Basic Letters',
    instructions:
      'Practice Arabic home-row and primary letters from right to left using the Arabic 101 layout.',
    targetText: 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي',
    targetWpm: 15,
    targetAccuracy: 92,
  },
  {
    id: 'ar-02-letter-positions',
    languageId: 'ar',
    level: 'beginner',
    orderIndex: 2,
    title: 'مواضع الحروف (Letter Positions)',
    category: 'Letter Positions',
    instructions:
      'Observe how Arabic letters connect automatically in initial, medial, and final shapes as you type.',
    targetText: 'ببب تتت سسس ميم ككك لال علا في من على',
    targetWpm: 18,
    targetAccuracy: 93,
  },
  {
    id: 'ar-03-connected-letters',
    languageId: 'ar',
    level: 'intermediate',
    orderIndex: 3,
    title: 'الحروف المتصلة (Connected Letters)',
    category: 'Connected Letters',
    instructions:
      'Build rhythm on connected two- and three-letter Arabic roots including hamza and alef-lam.',
    targetText: 'كتب علم قرأ درس فهم عمل بيت شمس قمر بحر نهر',
    targetWpm: 22,
    targetAccuracy: 94,
  },
  {
    id: 'ar-04-words',
    languageId: 'ar',
    level: 'intermediate',
    orderIndex: 4,
    title: 'الكلمات الشائعة (Common Arabic Words)',
    category: 'Words',
    instructions:
      'Practice frequently used Arabic words and short phrases with steady finger return to home keys.',
    targetText: 'السلام عليكم صباح الخير شكرا جزيلا الكتاب المدرسة المعلم الطالب',
    targetWpm: 26,
    targetAccuracy: 94,
  },
  {
    id: 'ar-05-sentences',
    languageId: 'ar',
    level: 'advanced',
    orderIndex: 5,
    title: 'الجمل العربية (Arabic Sentences)',
    category: 'Sentences',
    instructions:
      'Type complete Arabic sentences including the Arabic comma (،) and question mark (؟).',
    targetText: 'التدريب المستمر يصنع المهارة، فهل تكتب كل يوم بثقة وهدوء؟',
    targetWpm: 30,
    targetAccuracy: 95,
  },
  {
    id: 'ar-06-paragraphs',
    languageId: 'ar',
    level: 'advanced',
    orderIndex: 6,
    title: 'فقرة متكاملة (Arabic Paragraph)',
    category: 'Paragraphs',
    instructions:
      'Maintain smooth right-to-left focus across a multi-sentence Arabic paragraph.',
    targetText:
      'تعد الكتابة السريعة باللمس مهارة عملية توفر الوقت والجهد في الدراسة والعمل. عندما يعتاد المتعلم على مواضع الحروف دون النظر إلى لوحة المفاتيح تصبح الكتابة أكثر دقة وانسيابية.',
    targetWpm: 34,
    targetAccuracy: 96,
  },

  // =========================================================================
  // URDU LESSONS (RTL)
  // =========================================================================
  {
    id: 'ur-01-basic-letters',
    languageId: 'ur',
    level: 'beginner',
    orderIndex: 1,
    title: 'بنیادی حروف تہجی (Basic Urdu Letters)',
    category: 'Basic Letters',
    instructions:
      'Practice core Urdu letters using the Urdu Phonetic layout from right to left.',
    targetText: 'ا ب پ ت ٹ ث ج چ ح خ د ڈ ذ ر ڑ ز ژ س ش ص ض ط ظ ع غ ف ق ک گ ل م ن و ہ ی ے',
    targetWpm: 15,
    targetAccuracy: 92,
  },
  {
    id: 'ur-02-variations',
    languageId: 'ur',
    level: 'beginner',
    orderIndex: 2,
    title: 'مخصوص اردو حروف (Character Variations)',
    category: 'Character Variations',
    instructions:
      'Focus on Urdu-specific letters (پ ٹ چ ڈ ڑ ژ گ ں ہ ے) using Shift keys cleanly.',
    targetText: 'پ ٹ چ ڈ ڑ ژ گ ں ہ ے آ ئ ؤ بھ پھ تھ ٹھ جھ چھ دھ ڈھ کھ گھ',
    targetWpm: 18,
    targetAccuracy: 92,
  },
  {
    id: 'ur-03-words',
    languageId: 'ur',
    level: 'intermediate',
    orderIndex: 3,
    title: 'روزمرہ الفاظ (Common Urdu Words)',
    category: 'Words',
    instructions:
      'Type familiar Urdu vocabulary smoothly while keeping eyes on the target line.',
    targetText: 'کتاب قلم مدرسہ دوست وطن محبت علم روشنی صبح شام پیغام',
    targetWpm: 24,
    targetAccuracy: 94,
  },
  {
    id: 'ur-04-sentences',
    languageId: 'ur',
    level: 'intermediate',
    orderIndex: 4,
    title: 'اردو جملے (Urdu Sentences)',
    category: 'Sentences',
    instructions:
      'Practice full Urdu sentences ending with the Urdu full stop (۔) and comma (،).',
    targetText: 'محنت اور مستقل مزاجی سے ہر مشکل کام آسان ہو جاتا ہے۔',
    targetWpm: 28,
    targetAccuracy: 94,
  },
  {
    id: 'ur-05-paragraphs',
    languageId: 'ur',
    level: 'advanced',
    orderIndex: 5,
    title: 'اردو پیراگراف (Urdu Paragraph)',
    category: 'Paragraphs',
    instructions:
      'Develop sustained speed and accuracy across a complete Urdu paragraph.',
    targetText:
      'اردو ٹائپنگ سیکھنے کے لیے روزانہ تھوڑا وقت نکالنا بہت مفید ہے۔ جب آپ کی انگلیاں کی بورڈ کے حروف کو پہچان لیتی ہیں تو لکھنے کی رفتار خود بخود بڑھ جاتی ہے۔',
    targetWpm: 32,
    targetAccuracy: 95,
  },
];

export function getLessonsByLanguage(languageId: LanguageId): Lesson[] {
  return LESSONS.filter((l) => l.languageId === languageId).sort(
    (a, b) => a.orderIndex - b.orderIndex
  );
}

export function getLessonsByLanguageAndLevel(
  languageId: LanguageId,
  level: DifficultyLevel
): Lesson[] {
  return getLessonsByLanguage(languageId).filter((l) => l.level === level);
}
