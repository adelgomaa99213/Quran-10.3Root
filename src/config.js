// ملف الإعدادات المركزي: كل الروابط الخارجية هنا ليسهل تعديلها.
export const APP_NAME = 'مصحف التجويد المحفظ';
export const DEV_SITE = 'https://adelgomaasaad.lovable.app/';
export const DEV_WHATSAPP = 'https://wa.me/201005868298';

// صور المصحف الملوّن: تُنزّل أثناء البناء فقط، ولا يوجد احتياطي نصي أو خط عثماني.
export const MUSHAF_IMAGE_EDITION = 'mokhawatmi-tajweed-740x1150-v1';
export const MUSHAF_IMAGE_PATH = './mushaf/{page}.webp';
export const MUSHAF_IMAGE_SOURCE = 'https://github.com/MoKhawatmi/tajweed-mushaf-verse-maps/tree/master/Quran%20Pages%20Images';

// التفسير
export const TAFSIR_BASE = 'https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@v1/tafsir';
export const ASBAB_SLUG_OVERRIDE = '';       // ضع slug إصدار أسباب النزول هنا إن عرفته (يتجاوز البحث التلقائي)
export const FALLBACK_TAFSIR_SLUGS = ['ar-tafsir-muyassar', 'ar-tafseer-al-saddi', 'ar-tafsir-ibn-kathir', 'ar-tafsir-al-tabari', 'ar-tafsir-al-wasit', 'ar-tafsir-al-jami-al-wajiz'];

// أسماء المفسّرين بالعربية (حسب slug ثم حسب كلمات مفتاحية). ما لا نتيقّن من مؤلفه نتركه فارغاً بدل التخمين.
export const MUFASSIR_BY_SLUG = {
  'ar-tafsir-muyassar': { title: 'التفسير الميسر', author: 'نخبة من علماء التفسير — مجمع الملك فهد لطباعة المصحف الشريف' },
  'ar-tafseer-al-saddi': { title: 'تفسير السعدي (تيسير الكريم الرحمن)', author: 'عبد الرحمن بن ناصر السعدي' },
  'ar-tafsir-ibn-kathir': { title: 'تفسير ابن كثير (تفسير القرآن العظيم)', author: 'إسماعيل بن عمر بن كثير الدمشقي' },
  'ar-tafsir-al-tabari': { title: 'تفسير الطبري (جامع البيان)', author: 'محمد بن جرير الطبري' },
  'ar-tafsir-al-wasit': { title: 'التفسير الوسيط', author: '' },
  'ar-tafsir-al-jami-al-wajiz': { title: 'الجامع الوجيز', author: '' }
};
export const MUFASSIR_KEYWORDS = [
  [/jalalayn|jalalain/i, 'تفسير الجلالين', 'جلال الدين المحلي وجلال الدين السيوطي'],
  [/qurtub/i, 'تفسير القرطبي (الجامع لأحكام القرآن)', 'أبو عبد الله محمد بن أحمد القرطبي'],
  [/baghaw/i, 'تفسير البغوي (معالم التنزيل)', 'الحسين بن مسعود البغوي'],
  [/mukhtasar/i, 'المختصر في تفسير القرآن الكريم', 'مركز تفسير للدراسات القرآنية'],
  [/zamakhshar|kashaf|kashshaf/i, 'الكشاف', 'محمود بن عمر الزمخشري'],
  [/razi/i, 'مفاتيح الغيب (التفسير الكبير)', 'فخر الدين الرازي'],
  [/baydawi|baidawi/i, 'أنوار التنزيل وأسرار التأويل', 'ناصر الدين البيضاوي'],
  [/tahrir|ashur/i, 'التحرير والتنوير', 'محمد الطاهر ابن عاشور'],
  [/shawkani|fath/i, 'فتح القدير', 'محمد بن علي الشوكاني'],
  [/wahid|asbab|nuzul|nozul/i, 'أسباب النزول', 'أبو الحسن علي بن أحمد الواحدي']
];
export const ASBAB_REGEX = /wahid|asbab|nuzul|nozul|اسباب|أسباب|واحدي/i;

// الصوت
export const RECITERS = {
  'العفاسي': 'Alafasy_128kbps', 'الحصري': 'Husary_128kbps', 'الحصري (مجوّد)': 'Husary_128kbps_Mujawwad',
  'عبد الباسط (مرتل)': 'Abdul_Basit_Murattal_192kbps', 'المنشاوي (مرتل)': 'Minshawy_Murattal_128kbps',
  'السديس': 'Abdurrahmaan_As-Sudais_192kbps', 'الشريم': 'Saood_ash-Shuraym_128kbps', 'ماهر المعيقلي': 'Maher_AlMuaiqly_128kbps',
  'الحذيفي': 'Hudhaify_128kbps', 'أيمن سويد': 'Ayman_Sowaid_64kbps', 'الغامدي': 'Ghamadi_40kbps',
  'هاني الرفاعي': 'Hani_Rifai_192kbps', 'أبو بكر الشاطري': 'Abu_Bakr_Ash-Shaatree_128kbps'
};
export const audioUrl = (folder, s, a) => `https://everyayah.com/data/${folder}/${String(s).padStart(3, '0')}${String(a).padStart(3, '0')}.mp3`;
