import { DifficultyLevel, LanguageId } from '../shared/types';

export const GAME_WORD_BANKS: Record<LanguageId, Record<DifficultyLevel, string[]>> = {
  en: {
    beginner: [
      'cat', 'dog', 'sun', 'map', 'pen', 'cup', 'hat', 'red', 'box', 'run',
      'ask', 'sad', 'lad', 'jam', 'key', 'sky', 'fly', 'top', 'row', 'win',
    ],
    intermediate: [
      'keyboard', 'practice', 'language', 'accuracy', 'rhythm', 'desktop',
      'offline', 'library', 'profile', 'progress', 'monitor', 'teacher',
      'journey', 'express', 'storage', 'horizon',
    ],
    advanced: [
      'architecture', 'synchronization', 'multilingual', 'productivity',
      'configuration', 'performance', 'certificate', 'punctuation',
      'implementation', 'optimization', 'visualization', 'consistency',
    ],
  },
  bn: {
    beginner: [
      'আম', 'জাম', 'কলম', 'বই', 'নদী', 'ফুল', 'মেঘ', 'আলো', 'মন', 'দিন',
      'রাত', 'হাত', 'পাখি', 'বাড়ি', 'জল', 'গাছ',
    ],
    intermediate: [
      'বাংলা', 'শিক্ষা', 'আকাশ', 'বাতাস', 'কবিতা', 'সময়', 'সকাল', 'সন্ধ্যা',
      'বিদ্যালয়', 'অভ্যাস', 'সফলতা', 'কিবোর্ড',
    ],
    advanced: [
      'কম্পিউটার', 'স্বাধীনতা', 'বিশ্ববিদ্যালয়', 'প্রযুক্তি', 'অনুশীলন',
      'বিজ্ঞান', 'সৃজনশীলতা', 'আন্তর্জাতিক', 'পরিশ্রম', 'সমৃদ্ধি',
    ],
  },
  ar: {
    beginner: [
      'بيت', 'قلم', 'باب', 'شمس', 'قمر', 'ماء', 'نور', 'علم', 'حب', 'يد',
      'يوم', 'بحر', 'نهر', 'سماء',
    ],
    intermediate: [
      'كتاب', 'مدرسة', 'معلم', 'طالب', 'صباح', 'مساء', 'الوطن', 'الصبر',
      'الحكمة', 'القراءة', 'الكتابة', 'النجاح',
    ],
    advanced: [
      'التكنولوجيا', 'المستقبل', 'الاستمرارية', 'الاحترافية', 'البرمجة',
      'المعرفة', 'المسؤولية', 'الإبداع', 'التخطيط', 'التطوير',
    ],
  },
  ur: {
    beginner: [
      'دل', 'گھر', 'پانی', 'چاند', 'سورج', 'پھول', 'ہوا', 'نام', 'کام', 'شام',
      'صبح', 'دوست', 'وطن', 'علم',
    ],
    intermediate: [
      'کتاب', 'قلم', 'مدرسہ', 'محبت', 'روشنی', 'سفر', 'منزل', 'خوشی',
      'پیغام', 'تعلیم', 'کامیابی', 'وقت',
    ],
    advanced: [
      'خوبصورتی', 'ذمہ داری', 'استقامت', 'ترقی', 'تخلیقی', 'کوشش',
      'معلومات', 'رہنمائی', 'مشق', 'خوداعتمادی',
    ],
  },
};

export const SPEED_TEST_PASSAGES: Record<LanguageId, string[]> = {
  en: [
    'Touch typing is a foundational digital skill that rewards calm focus and rhythmic accuracy. When each finger rests on the home row and reaches cleanly for neighboring keys, typing becomes effortless and sustainable for hours of creative or technical work.',
    'Offline tools give learners complete privacy and dependability without needing a network connection. Building speed is simply a matter of steady daily practice, honest error tracking, and letting muscle memory develop naturally over time.',
  ],
  bn: [
    'বাংলা ভাষায় নির্ভুলভাবে টাইপ করা একটি আনন্দদায়ক ও প্রয়োজনীয় দক্ষতা। নিয়মিত অনুশীলনের মাধ্যমে ফোনেটিক অথবা বিজয়-স্টাইল যেকোনো লেআউটেই দ্রুত গতি অর্জন করা সম্ভব। প্রথমে সঠিক অক্ষর চেনার ওপর গুরুত্ব দিলে গতি আপনাআপনিই বৃদ্ধি পায়।',
    'প্রতিদিন অল্প সময় ধরে মনোযোগ দিয়ে অনুশীলন করলে হাতের আঙুলগুলো কিবোর্ডের অবস্থান সহজেই মনে রাখতে পারে। ভুল কম হলে নেট স্পিড বাড়ে এবং লেখার ছন্দ বজায় থাকে।',
  ],
  ar: [
    'تعد الكتابة باللمس باللغة العربية مهارة مهمة في الدراسة والعمل اليومي. عندما يتدرب المتعلم على لوحة المفاتيح القياسية بانتظام دون النظر إلى الحروف، تزداد السرعة وتتحسن الدقة بشكل ملحوظ مع مرور الوقت.',
    'الهدوء والتركيز هما أساس الإتقان في الطباعة السريعة. ابدأ بالسرعة المريحة لك وحافظ على وضع اليدين الصحيح على صف الارتكاز لتصل إلى نتائج متقدمة.',
  ],
  ur: [
    'اردو زبان میں تیز اور درست ٹائپنگ سیکھنا تحریری کام کو بہت آسان بنا دیتا ہے۔ روزانہ باقاعدگی سے مشق کرنے سے نہ صرف رفتار بہتر ہوتی ہے بلکہ املا کی غلطیاں بھی کم ہو جاتی ہیں۔',
    'کسی بھی ہنر میں مہارت حاصل کرنے کے لیے صبر اور تسلسل ضروری ہے۔ اپنی بنیادی رفتار کو مضبوط بنائیں اور ہر حرف کی درست جگہ یاد رکھیں۔',
  ],
};

export const GAME_SENTENCES: Record<LanguageId, string[]> = {
  en: [
    'Every expert typist started by learning the home row one key at a time.',
    'Clean posture and relaxed wrists prevent fatigue during long sessions.',
    'Accuracy creates confidence, and confidence unlocks lasting typing speed.',
    'Keep your eyes on the screen and trust your fingers to find their targets.',
  ],
  bn: [
    'নিয়মিত অনুশীলন আপনাকে দ্রুত ও নির্ভুল বাংলা টাইপিস্ট হিসেবে গড়ে তোলে।',
    'সঠিক আঙুলের ব্যবহার টাইপিংয়ের গতি ও স্বাচ্ছন্দ্য বহুগুণ বাড়িয়ে দেয়।',
    'তাড়াহুড়ো না করে প্রতিটি যুক্তাক্ষর ও কার চিহ্ন সঠিকভাবে টাইপ করুন।',
  ],
  ar: [
    'الممارسة اليومية المنتظمة هي الطريق الأسرع لإتقان الكتابة العربية.',
    'حافظ على استقامة ظهرك وراحة يديك أثناء التدريب المستمر.',
    'الدقة في الحروف المتصلة ترفع سرعة الكتابة الصافية تلقائياً.',
  ],
  ur: [
    'روزانہ کی مشق اردو ٹائپنگ میں روانی اور درستگی پیدا کرتی ہے۔',
    'کی بورڈ پر دیکھے بغیر لکھنا وقت بچانے کا بہترین طریقہ ہے۔',
    'صحیح حروف کا انتخاب رفتار سے زیادہ اہمیت رکھتا ہے۔',
  ],
};
