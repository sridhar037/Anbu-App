export interface IndianLanguageOption {
  code: string;
  englishName: string;
  nativeName: string;
  scheduled: boolean; // Constitutionally scheduled (8th Schedule of India)
  popular: boolean;
  script: string;
  greeting: string;
  sampleCities?: string[];
}

/**
 * Complete extensible Indian Language Database:
 * - All 22 Constitutionally Scheduled Indian Languages (8th Schedule)
 * - English + 10 widely spoken regional Indian languages
 */
export const INDIAN_LANGUAGE_CATALOG: IndianLanguageOption[] = [
  // 22 Scheduled Indian Languages
  {
    code: 'ta',
    englishName: 'Tamil',
    nativeName: 'தமிழ்',
    scheduled: true,
    popular: true,
    script: 'Tamil',
    greeting: 'வணக்கம்',
    sampleCities: ['Chennai', 'Coimbatore', 'Madurai', 'Trichy', 'Salem', 'Villupuram', 'Tirunelveli'],
  },
  {
    code: 'ml',
    englishName: 'Malayalam',
    nativeName: 'മലയാളം',
    scheduled: true,
    popular: true,
    script: 'Malayalam',
    greeting: 'നമസ്കാരം',
    sampleCities: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kannur'],
  },
  {
    code: 'te',
    englishName: 'Telugu',
    nativeName: 'తెలుగు',
    scheduled: true,
    popular: true,
    script: 'Telugu',
    greeting: 'నమస్కారం',
    sampleCities: ['Hyderabad', 'Vijayawada', 'Visakhapatnam', 'Guntur', 'Tirupati'],
  },
  {
    code: 'kn',
    englishName: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    scheduled: true,
    popular: true,
    script: 'Kannada',
    greeting: 'ನಮಸ್ಕಾರ',
    sampleCities: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'],
  },
  {
    code: 'hi',
    englishName: 'Hindi',
    nativeName: 'हिन्दी',
    scheduled: true,
    popular: true,
    script: 'Devanagari',
    greeting: 'नमस्ते',
    sampleCities: ['New Delhi', 'Lucknow', 'Jaipur', 'Indore', 'Patna', 'Dehradun'],
  },
  {
    code: 'bn',
    englishName: 'Bengali',
    nativeName: 'বাংলা',
    scheduled: true,
    popular: true,
    script: 'Bengali',
    greeting: 'নমস্কার',
    sampleCities: ['Kolkata', 'Siliguri', 'Agartala'],
  },
  {
    code: 'mr',
    englishName: 'Marathi',
    nativeName: 'मराठी',
    scheduled: true,
    popular: true,
    script: 'Devanagari',
    greeting: 'नमस्कार',
    sampleCities: ['Mumbai', 'Pune', 'Nagpur', 'Nashik'],
  },
  {
    code: 'gu',
    englishName: 'Gujarati',
    nativeName: 'ગુજરાતી',
    scheduled: true,
    popular: true,
    script: 'Gujarati',
    greeting: 'નમસ્તે',
    sampleCities: ['Ahmedabad', 'Surat', 'Vadodara'],
  },
  {
    code: 'pa',
    englishName: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    scheduled: true,
    popular: true,
    script: 'Gurmukhi',
    greeting: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ',
    sampleCities: ['Chandigarh', 'Amritsar', 'Ludhiana'],
  },
  {
    code: 'or',
    englishName: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    scheduled: true,
    popular: false,
    script: 'Odia',
    greeting: 'ନମସ୍କାର',
    sampleCities: ['Bhubaneswar', 'Cuttack'],
  },
  {
    code: 'as',
    englishName: 'Assamese',
    nativeName: 'অসমীয়া',
    scheduled: true,
    popular: false,
    script: 'Bengali-Assamese',
    greeting: 'নমস্কাৰ',
    sampleCities: ['Guwahati', 'Dibrugarh'],
  },
  {
    code: 'ur',
    englishName: 'Urdu',
    nativeName: 'اردو',
    scheduled: true,
    popular: true,
    script: 'Perso-Arabic',
    greeting: 'آداب',
    sampleCities: ['Hyderabad', 'Lucknow', 'New Delhi', 'Bhopal'],
  },
  {
    code: 'ks',
    englishName: 'Kashmiri',
    nativeName: 'कश्मीरी',
    scheduled: true,
    popular: false,
    script: 'Devanagari',
    greeting: 'आदाब / नमस्कार',
  },
  {
    code: 'kok',
    englishName: 'Konkani',
    nativeName: 'कोंकणी',
    scheduled: true,
    popular: false,
    script: 'Devanagari',
    greeting: 'नमस्कार',
  },
  {
    code: 'mni',
    englishName: 'Manipuri (Meitei)',
    nativeName: 'মণিপুরী',
    scheduled: true,
    popular: false,
    script: 'Bengali / Meitei',
    greeting: 'খুরুমজরি',
  },
  {
    code: 'ne',
    englishName: 'Nepali',
    nativeName: 'नेपाली',
    scheduled: true,
    popular: false,
    script: 'Devanagari',
    greeting: 'नमस्ते',
  },
  {
    code: 'sa',
    englishName: 'Sanskrit',
    nativeName: 'संस्कृतम्',
    scheduled: true,
    popular: false,
    script: 'Devanagari',
    greeting: 'नमस्ते',
  },
  {
    code: 'sd',
    englishName: 'Sindhi',
    nativeName: 'सिंधी',
    scheduled: true,
    popular: false,
    script: 'Devanagari',
    greeting: 'झूलेलाल / नमस्ते',
  },
  {
    code: 'doi',
    englishName: 'Dogri',
    nativeName: 'डोगरी',
    scheduled: true,
    popular: false,
    script: 'Devanagari',
    greeting: 'नमस्ते',
  },
  {
    code: 'mai',
    englishName: 'Maithili',
    nativeName: 'मैथिली',
    scheduled: true,
    popular: false,
    script: 'Devanagari',
    greeting: 'प्रणाम',
  },
  {
    code: 'sat',
    englishName: 'Santali',
    nativeName: 'संताली',
    scheduled: true,
    popular: false,
    script: 'Devanagari / Ol Chiki',
    greeting: 'जोहार',
  },
  {
    code: 'brx',
    englishName: 'Bodo',
    nativeName: 'बोडो',
    scheduled: true,
    popular: false,
    script: 'Devanagari',
    greeting: 'खुलुमबाय',
  },

  // English + Widely Spoken Regional Indian Languages
  {
    code: 'en',
    englishName: 'English',
    nativeName: 'English',
    scheduled: false,
    popular: true,
    script: 'Latin',
    greeting: 'Hello',
  },
  {
    code: 'bho',
    englishName: 'Bhojpuri',
    nativeName: 'भोजपुरी',
    scheduled: false,
    popular: false,
    script: 'Devanagari',
    greeting: 'प्रणाम',
  },
  {
    code: 'raj',
    englishName: 'Rajasthani',
    nativeName: 'राजस्थानी',
    scheduled: false,
    popular: false,
    script: 'Devanagari',
    greeting: 'खम्मा घणी',
  },
  {
    code: 'bgc',
    englishName: 'Haryanvi',
    nativeName: 'हरियाणवी',
    scheduled: false,
    popular: false,
    script: 'Devanagari',
    greeting: 'राम राम',
  },
  {
    code: 'hne',
    englishName: 'Chhattisgarhi',
    nativeName: 'छत्तीसगढ़ी',
    scheduled: false,
    popular: false,
    script: 'Devanagari',
    greeting: 'जय जोहार',
  },
  {
    code: 'tcy',
    englishName: 'Tulu',
    nativeName: 'ತುಳು',
    scheduled: false,
    popular: false,
    script: 'Kannada',
    greeting: 'ನಮಸ್ಕಾರ',
  },
  {
    code: 'kha',
    englishName: 'Khasi',
    nativeName: 'Khasi',
    scheduled: false,
    popular: false,
    script: 'Latin',
    greeting: 'Khublei',
  },
  {
    code: 'grt',
    englishName: 'Garo',
    nativeName: 'A·chik (Garo)',
    scheduled: false,
    popular: false,
    script: 'Latin',
    greeting: 'Nampileng',
  },
  {
    code: 'lus',
    englishName: 'Mizo',
    nativeName: 'Mizo ṭawng',
    scheduled: false,
    popular: false,
    script: 'Latin',
    greeting: 'Chibai',
  },
  {
    code: 'trp',
    englishName: 'Kokborok',
    nativeName: 'ককবরক (Kokborok)',
    scheduled: false,
    popular: false,
    script: 'Bengali / Latin',
    greeting: 'Khulumkha',
  },
];

export const INDIAN_LANGUAGE_NAMES: string[] = INDIAN_LANGUAGE_CATALOG.map((l) => l.englishName);

export function getLanguageMeta(nameOrCode: string | null | undefined): IndianLanguageOption | undefined {
  if (!nameOrCode) return undefined;
  const q = nameOrCode.trim().toLowerCase();
  return INDIAN_LANGUAGE_CATALOG.find(
    (l) =>
      l.englishName.toLowerCase() === q ||
      l.code.toLowerCase() === q ||
      l.nativeName.toLowerCase() === q ||
      (q === 'manipuri' && l.code === 'mni')
  );
}

export function formatLanguageWithScript(nameOrCode: string | null | undefined): string {
  const meta = getLanguageMeta(nameOrCode);
  if (!meta) return nameOrCode || 'Tamil';
  if (meta.nativeName === meta.englishName) return meta.englishName;
  return `${meta.nativeName} · ${meta.englishName}`;
}

export type UiLanguageCode =
  | 'en'
  | 'bilingual'
  | 'ta'
  | 'ml'
  | 'te'
  | 'kn'
  | 'hi'
  | 'bn'
  | 'mr'
  | 'gu'
  | 'pa'
  | 'or'
  | 'as'
  | 'ur'
  | 'ne'
  | 'sa'
  | 'kok'
  | 'ks'
  | 'mni'
  | 'sd'
  | 'doi'
  | 'mai'
  | 'sat'
  | 'brx';

export const UI_INTERFACE_LANGUAGES: Array<{ code: UiLanguageCode; nativeName: string; englishName: string }> = [
  { code: 'en', nativeName: 'English', englishName: 'English' },
  { code: 'bilingual', nativeName: 'தமிழ் + English', englishName: 'Tamil + English' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati' },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', englishName: 'Punjabi' },
  { code: 'or', nativeName: 'ଓଡ଼ିଆ', englishName: 'Odia' },
  { code: 'as', nativeName: 'অসমীয়া', englishName: 'Assamese' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu' },
  { code: 'ks', nativeName: 'कश्मीरी', englishName: 'Kashmiri' },
  { code: 'kok', nativeName: 'कोंकणी', englishName: 'Konkani' },
  { code: 'mni', nativeName: 'মণিপুরী', englishName: 'Manipuri (Meitei)' },
  { code: 'ne', nativeName: 'नेपाली', englishName: 'Nepali' },
  { code: 'sa', nativeName: 'संस्कृतम्', englishName: 'Sanskrit' },
  { code: 'sd', nativeName: 'सिंधी', englishName: 'Sindhi' },
  { code: 'doi', nativeName: 'डोगरी', englishName: 'Dogri' },
  { code: 'mai', nativeName: 'मैथिली', englishName: 'Maithili' },
  { code: 'sat', nativeName: 'संताली', englishName: 'Santali' },
  { code: 'brx', nativeName: 'बोडो', englishName: 'Bodo' },
];

export interface UiDictionary {
  nav_discover: string;
  nav_connections: string;
  nav_messages: string;
  nav_moments: string;
  nav_ai_chat: string;
  nav_blog: string;
  nav_profile: string;
  nav_upgrade: string;
  nav_admin: string;
  lang_heading: string;
  lang_subtitle: string;
  lang_interface_label: string;
  lang_mother_tongue: string;
  lang_spoken: string;
  lang_preferred: string;
  lang_search_placeholder: string;
  lang_popular: string;
  lang_all: string;
  btn_continue: string;
  btn_back: string;
  btn_save: string;
  btn_sign_in: string;
  btn_create_profile: string;
  welcome_headline: string;
  welcome_sub: string;
  discover_title: string;
  discover_native_connect: string;
  discover_native_only_toggle: string;
  discover_filters: string;
  discover_preferences: string;
  discover_empty_title: string;
  profile_mother_tongue: string;
  profile_speaks: string;
  profile_looking_for: string;
  profile_language_connection: string;
  chat_title: string;
  chat_placeholder: string;
  ai_chat_title: string;
  ai_chat_subtitle: string;
  ai_chat_placeholder: string;
  blog_title: string;
  blog_subtitle: string;
  blog_read_in: string;
  notifications_title: string;
  subscriptions_title: string;
  settings_title: string;
  help_title: string;
}

const EN_DICT: UiDictionary = {
  nav_discover: 'Discover',
  nav_connections: 'Connections',
  nav_messages: 'Messages',
  nav_moments: 'Moments',
  nav_ai_chat: 'AI Chat',
  nav_blog: 'Blog',
  nav_profile: 'Profile',
  nav_upgrade: 'Upgrade',
  nav_admin: 'Admin',
  lang_heading: 'Which language connects your heart?',
  lang_subtitle: 'Choose your native language and discover people who speak your language.',
  lang_interface_label: 'App Interface Language',
  lang_mother_tongue: 'Mother Tongue',
  lang_spoken: 'Languages You Speak',
  lang_preferred: 'Preferred Matching Language',
  lang_search_placeholder: 'Search any Indian language (e.g. Tamil, Telugu, Hindi, Malayalam...)',
  lang_popular: 'Popular Indian Languages',
  lang_all: 'All 22 Scheduled & Regional Languages',
  btn_continue: 'Continue',
  btn_back: 'Back',
  btn_save: 'Save Preferences',
  btn_sign_in: 'Sign In',
  btn_create_profile: 'Create Your ANBU Profile',
  welcome_headline: 'Where Indian warmth meets thoughtful modern love.',
  welcome_sub: 'Connect in your mother tongue across India and the global diaspora — built for genuine friendship, dating, and life partners.',
  discover_title: 'Discover',
  discover_native_connect: 'ANBU NATIVE CONNECT',
  discover_native_only_toggle: 'Only show profiles that speak my preferred language.',
  discover_filters: 'Filters',
  discover_preferences: 'Search Preferences',
  discover_empty_title: 'No matching profiles in this language or region view yet',
  profile_mother_tongue: 'Mother Tongue',
  profile_speaks: 'Speaks',
  profile_looking_for: 'Looking For',
  profile_language_connection: 'Language Connection',
  chat_title: 'Messages',
  chat_placeholder: 'Write a warm message...',
  ai_chat_title: 'ANBU AI Dost · Ask Anything',
  ai_chat_subtitle: 'Ask about love, friendship, long-term relationships, lifestyle, or ANBU features — natively in any Indian language.',
  ai_chat_placeholder: 'Ask anything in your language...',
  blog_title: 'ANBU Stories & Relationship Blog',
  blog_subtitle: 'Read thoughtful guides on love life, friendship, and long-term relationships in your chosen Indian language.',
  blog_read_in: 'Read in language',
  notifications_title: 'Notifications',
  subscriptions_title: 'ANBU Membership Plans',
  settings_title: 'Settings & Profile',
  help_title: 'Help & Support',
};

const PARTIAL_TRANSLATIONS: Partial<Record<UiLanguageCode, Partial<UiDictionary>>> = {
  ta: {
    nav_discover: 'கண்டுபிடி',
    nav_connections: 'இணைப்புகள்',
    nav_messages: 'செய்திகள்',
    nav_moments: 'தருணங்கள்',
    nav_ai_chat: 'AI உரையாடல்',
    nav_blog: 'கட்டுரைகள்',
    nav_profile: 'சுயவிவரம்',
    nav_upgrade: 'மேம்படுத்து',
    nav_admin: 'நிர்வாகம்',
    ai_chat_title: 'அன்பு AI தோழன் · எதையும் கேளுங்கள்',
    ai_chat_subtitle: 'காதல், நட்பு, நீண்ட கால உறவு, வாழ்க்கை முறை அல்லது ANBU அம்சங்கள் பற்றி உங்கள் தாய்மொழியில் கேளுங்கள்.',
    ai_chat_placeholder: 'உங்கள் மொழியில் எதையும் கேளுங்கள்...',
    blog_title: 'அன்பு கதைகள் & உறவு கட்டுரைகள்',
    blog_subtitle: 'காதல் வாழ்க்கை, நட்பு மற்றும் நீண்ட கால உறவுகள் பற்றிய கட்டுரைகளை உங்கள் மொழியில் படியுங்கள்.',
    blog_read_in: 'படிக்கும் மொழி',
    lang_heading: 'உங்கள் மனதை இணைக்கும் மொழி எது?',
    lang_subtitle: 'உங்கள் தாய்மொழியைத் தேர்ந்தெடுத்து, உங்கள் மொழி பேசும் நபர்களைக் கண்டறியுங்கள்.',
    lang_interface_label: 'செயலி மொழி',
    lang_mother_tongue: 'தாய்மொழி (Mother Tongue)',
    lang_spoken: 'நீங்கள் பேசும் மொழிகள்',
    lang_preferred: 'விருப்பமான பொருத்த மொழி',
    lang_search_placeholder: 'மொழியைத் தேடுங்கள் (தமிழ், தெலுங்கு, மலையாளம், இந்தி...)',
    lang_popular: 'பிரபலமான இந்திய மொழிகள்',
    lang_all: 'அனைத்து 22 அட்டவணை & பிராந்திய மொழிகள்',
    btn_continue: 'தொடரவும்',
    btn_back: 'பின்செல்',
    btn_save: 'விருப்பங்களைச் சேமி',
    btn_sign_in: 'உள்நுழை',
    btn_create_profile: 'உங்கள் ANBU சுயவிவரத்தை உருவாக்குங்கள்',
    welcome_headline: 'உன் மனசுக்குப் பிடித்த ஒருவரை கண்டுபிடி.',
    welcome_sub: 'இந்தியா முழுவதும் மற்றும் உலகெங்கும் உள்ள உங்கள் தாய்மொழி பேசும் நண்பர்கள் மற்றும் துணையைக் கண்டறியுங்கள்.',
    discover_title: 'கண்டுபிடி',
    discover_native_connect: 'அன்பு தாய்மொழி இணைப்பு',
    discover_native_only_toggle: 'என் விருப்ப மொழியைப் பேசும் சுயவிவரங்களை மட்டும் காட்டு.',
    discover_filters: 'வடிகட்டிகள்',
    discover_preferences: 'தேடல் விருப்பங்கள்',
    discover_empty_title: 'இந்த மொழி வடிகட்டியில் தற்போது சுயவிவரங்கள் இல்லை',
    profile_mother_tongue: 'தாய்மொழி',
    profile_speaks: 'பேசும் மொழிகள்',
    profile_looking_for: 'தேடுவது',
    profile_language_connection: 'மொழி இணைப்பு',
    chat_title: 'செய்திகள்',
    chat_placeholder: 'இனிய செய்தி எழுதுங்கள்...',
    notifications_title: 'அறிவிப்புகள்',
    subscriptions_title: 'ANBU உறுப்பினர் திட்டங்கள்',
    settings_title: 'அமைப்புகள் & சுயவிவரம்',
    help_title: 'உதவி & ஆதரவு',
  },
  ml: {
    nav_discover: 'കണ്ടെത്തുക',
    nav_connections: 'ബന്ധങ്ങൾ',
    nav_messages: 'സന്ദേശങ്ങൾ',
    nav_moments: 'നിമിഷങ്ങൾ',
    nav_profile: 'പ്രൊഫൈൽ',
    nav_upgrade: 'അപ്‌ഗ്രേഡ്',
    lang_heading: 'നിങ്ങളുടെ ഹൃദയത്തെ ബന്ധിപ്പിക്കുന്ന ഭാഷ ഏതാണ്?',
    lang_subtitle: 'നിങ്ങളുടെ മാതൃഭാഷ തിരഞ്ഞെടുത്ത്, നിങ്ങളുടെ ഭാഷ സംസാരിക്കുന്നവരെ കണ്ടെത്തൂ.',
    lang_interface_label: 'ആപ്പ് ഭാഷ',
    lang_mother_tongue: 'മാതൃഭാഷ (Mother Tongue)',
    lang_spoken: 'നിങ്ങൾ സംസാരിക്കുന്ന ഭാഷകൾ',
    lang_preferred: 'അനുയോജ്യമായ മാച്ചിംഗ് ഭാഷ',
    lang_search_placeholder: 'ഇന്ത്യൻ ഭാഷ തിരയുക (മലയാളം, തമിഴ്, തെലുങ്ക്, ഹിന്ദി...)',
    lang_popular: 'ജനപ്രിയ ഇന്ത്യൻ ഭാഷകൾ',
    lang_all: 'എല്ലാ 22 ഷെഡ്യൂൾഡ് & പ്രാദേശിക ഭാഷകൾ',
    btn_continue: 'തുടരുക',
    btn_back: 'തിരികെ',
    btn_save: 'സേവ് ചെയ്യുക',
    btn_sign_in: 'സൈൻ ഇൻ',
    btn_create_profile: 'ANBU പ്രൊഫൈൽ സൃഷ്ടിക്കുക',
    welcome_headline: 'നിങ്ങളുടെ ഭാഷയിൽ ഹൃദ്യമായ ബന്ധങ്ങൾ കണ്ടെത്തൂ.',
    discover_title: 'കണ്ടെത്തുക',
    discover_native_connect: 'ANBU മാതൃഭാഷാ കണക്റ്റ്',
    discover_native_only_toggle: 'എന്റെ ഇഷ്ട ഭാഷ സംസാരിക്കുന്ന പ്രൊഫൈലുകൾ മാത്രം കാണിക്കുക.',
    discover_filters: 'ഫിൽട്ടറുകൾ',
    discover_preferences: 'തിരയൽ മുൻഗണനകൾ',
    profile_mother_tongue: 'മാതൃഭാഷ',
    profile_speaks: 'സംസാരിക്കുന്ന ഭാഷകൾ',
    profile_looking_for: 'തിരയുന്നത്',
    profile_language_connection: 'ഭാഷാ ബന്ധം',
    chat_title: 'സന്ദേശങ്ങൾ',
    notifications_title: 'അറിയിപ്പുകൾ',
    subscriptions_title: 'ANBU അംഗത്വ പ്ലാനുകൾ',
    settings_title: 'ക്രമീകരണങ്ങൾ',
    help_title: 'സഹായവും പിന്തുണയും',
  },
  te: {
    nav_discover: 'కనుగొనండి',
    nav_connections: 'కనెక్షన్లు',
    nav_messages: 'సందేశాలు',
    nav_moments: 'క్షణాలు',
    nav_profile: 'ప్రొఫైల్',
    nav_upgrade: 'అప్‌గ్రేడ్',
    lang_heading: 'మీ హృదయాన్ని కలిపే భాష ఏది?',
    lang_subtitle: 'మీ మాతృభాషను ఎంచుకుని, మీ భాష మాట్లాడే వ్యక్తులను కనుగొనండి.',
    lang_interface_label: 'యాప్ భాష',
    lang_mother_tongue: 'మాతృభాష (Mother Tongue)',
    lang_spoken: 'మీరు మాట్లాడే భాషలు',
    lang_preferred: 'ఇష్టమైన మ్యాచింగ్ భాష',
    lang_search_placeholder: 'భారతీయ భాషను వెతకండి (తెలుగు, తమిళం, హిందీ, కన్నడ...)',
    lang_popular: 'ప్రముఖ భారతీయ భాషలు',
    lang_all: 'అన్ని 22 షెడ్యూల్డ్ & ప్రాంతీయ భాషలు',
    btn_continue: 'కొనసాగించండి',
    btn_back: 'వెనక్కి',
    btn_save: 'సేవ్ చేయండి',
    btn_sign_in: 'సైన్ ఇన్',
    btn_create_profile: 'మీ ANBU ప్రొఫైల్ సృష్టించండి',
    welcome_headline: 'మీ మాతృభాషలో మనసుకు నచ్చిన బంధాన్ని కనుగొనండి.',
    discover_title: 'కనుగొనండి',
    discover_native_connect: 'ANBU మాతృభాష కనెక్ట్',
    discover_native_only_toggle: 'నేను ఎంచుకున్న భాష మాట్లాడే ప్రొఫైల్‌లను మాత్రమే చూపించు.',
    discover_filters: 'ఫిల్టర్లు',
    discover_preferences: 'శోధన ప్రాధాన్యతలు',
    profile_mother_tongue: 'మాతృభాష',
    profile_speaks: 'మాట్లాడే భాషలు',
    profile_looking_for: 'వెతుకుతున్నది',
    profile_language_connection: 'భాషా బంధం',
    chat_title: 'సందేశాలు',
    notifications_title: 'నోటిఫికేషన్లు',
    subscriptions_title: 'ANBU సభ్యత్వ ప్లాన్లు',
    settings_title: 'సెట్టింగ్స్',
    help_title: 'సహాయం & మద్దతు',
  },
  kn: {
    nav_discover: 'ಹುಡುಕಿ',
    nav_connections: 'ಸಂಪರ್ಕಗಳು',
    nav_messages: 'ಸಂದೇಶಗಳು',
    nav_moments: 'ಕ್ಷಣಗಳು',
    nav_profile: 'ಪ್ರೊಫೈಲ್',
    nav_upgrade: 'ಅಪ್‌ಗ್ರೇಡ್',
    lang_heading: 'ನಿಮ್ಮ ಹೃದಯವನ್ನು ಜೋಡಿಸುವ ಭಾಷೆ ಯಾವುದು?',
    lang_subtitle: 'ನಿಮ್ಮ ಮಾತೃಭಾಷೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ಮತ್ತು ನಿಮ್ಮ ಭಾಷೆ ಮಾತನಾಡುವವರನ್ನು ಭೇಟಿ ಮಾಡಿ.',
    lang_interface_label: 'ಆ್ಯಪ್ ಭಾಷೆ',
    lang_mother_tongue: 'ಮಾತೃಭಾಷೆ (Mother Tongue)',
    lang_spoken: 'ನೀವು ಮಾತನಾಡುವ ಭಾಷೆಗಳು',
    lang_preferred: 'ಆದ್ಯತೆಯ ಮ್ಯಾಚಿಂಗ್ ಭಾಷೆ',
    lang_search_placeholder: 'ಭಾರತೀಯ ಭಾಷೆಯನ್ನು ಹುಡುಕಿ (ಕನ್ನಡ, ತಮಿಳು, ತೆಲುಗು, ಹಿಂದಿ...)',
    lang_popular: 'ಜನಪ್ರಿಯ ಭಾರತೀಯ ಭಾಷೆಗಳು',
    lang_all: 'ಎಲ್ಲಾ 22 ಅನುಸೂಚಿತ & ಪ್ರಾದೇಶಿಕ ಭಾಷೆಗಳು',
    btn_continue: 'ಮುಂದುವರಿಸಿ',
    btn_back: 'ಹಿಂದೆ',
    btn_save: 'ಉಳಿಸಿ',
    btn_sign_in: 'ಸೈನ್ ಇನ್',
    btn_create_profile: 'ನಿಮ್ಮ ANBU ಪ್ರೊಫೈಲ್ ರಚಿಸಿ',
    welcome_headline: 'ನಿಮ್ಮ ಮಾತೃಭಾಷೆಯಲ್ಲಿ ಮನಸ್ಸಿಗೆ ಹತ್ತಿರವಾದ ಸಂಬಂಧ ಹುಡುಕಿ.',
    discover_title: 'ಹುಡುಕಿ',
    discover_native_connect: 'ANBU ಮಾತೃಭಾಷಾ ಕನೆಕ್ಟ್',
    discover_native_only_toggle: 'ನನ್ನ ಆದ್ಯತೆಯ ಭಾಷೆ ಮಾತನಾಡುವ ಪ್ರೊಫೈಲ್‌ಗಳನ್ನು ಮಾತ್ರ ತೋರಿಸಿ.',
    discover_filters: 'ಫಿಲ್ಟರ್‌ಗಳು',
    discover_preferences: 'ಹುಡುಕಾಟ ಆದ್ಯತೆಗಳು',
    profile_mother_tongue: 'ಮಾತೃಭಾಷೆ',
    profile_speaks: 'ಮಾತನಾಡುವ ಭಾಷೆಗಳು',
    profile_looking_for: 'ಹುಡುಕುತ್ತಿರುವುದು',
    profile_language_connection: 'ಭಾಷಾ ಸಂಪರ್ಕ',
    chat_title: 'ಸಂದೇಶಗಳು',
    notifications_title: 'ಸೂಚನೆಗಳು',
    subscriptions_title: 'ANBU ಸದಸ್ಯತ್ವ ಯೋಜನೆಗಳು',
    settings_title: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    help_title: 'ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ',
  },
  hi: {
    nav_discover: 'खोजें',
    nav_connections: 'कनेक्शन',
    nav_messages: 'संदेश',
    nav_moments: 'पल',
    nav_profile: 'प्रोफ़ाइल',
    nav_upgrade: 'अपग्रेड',
    lang_heading: 'कौन सी भाषा आपके दिल को जोड़ती है?',
    lang_subtitle: 'अपनी मातृभाषा चुनें और अपनी भाषा बोलने वाले लोगों से जुड़ें।',
    lang_interface_label: 'ऐप इंटरफ़ेस भाषा',
    lang_mother_tongue: 'मातृभाषा (Mother Tongue)',
    lang_spoken: 'आप जो भाषाएँ बोलते हैं',
    lang_preferred: 'पसंदीदा मैचिंग भाषा',
    lang_search_placeholder: 'कोई भी भारतीय भाषा खोजें (हिन्दी, तमिल, तेलुगु, बांग्ला...)',
    lang_popular: 'लोकप्रिय भारतीय भाषाएँ',
    lang_all: 'सभी 22 अनुसूचित और क्षेत्रीय भाषाएँ',
    btn_continue: 'आगे बढ़ें',
    btn_back: 'पीछे',
    btn_save: 'प्राथमिकताएँ सहेजें',
    btn_sign_in: 'साइन इन करें',
    btn_create_profile: 'अपना ANBU प्रोफ़ाइल बनाएँ',
    welcome_headline: 'अपनी भाषा और संस्कृति में सच्चे रिश्तों की शुरुआत।',
    discover_title: 'खोजें',
    discover_native_connect: 'ANBU मातृभाषा कनेक्ट',
    discover_native_only_toggle: 'केवल मेरी पसंदीदा भाषा बोलने वाले प्रोफ़ाइल दिखाएँ।',
    discover_filters: 'फ़िल्टर',
    discover_preferences: 'खोज प्राथमिकताएँ',
    profile_mother_tongue: 'मातृभाषा',
    profile_speaks: 'भाषाएँ',
    profile_looking_for: 'तलाश',
    profile_language_connection: 'भाषा कनेक्शन',
    chat_title: 'संदेश',
    notifications_title: 'सूचनाएँ',
    subscriptions_title: 'ANBU सदस्यता प्लान',
    settings_title: 'सेटिंग्स और प्रोफ़ाइल',
    help_title: 'सहायता और समर्थन',
  },
  bn: {
    nav_discover: 'খুঁজুন',
    nav_connections: 'সংযোগ',
    nav_messages: 'বার্তা',
    nav_moments: 'মুহূর্ত',
    nav_profile: 'প্রোফাইল',
    nav_upgrade: 'আপগ্রেড',
    lang_heading: 'কোন ভাষা আপনার হৃদয়কে সংযুক্ত করে?',
    lang_subtitle: 'আপনার মাতৃভাষা বেছে নিন এবং আপনার ভাষায় কথা বলা মানুষদের খুঁজে পান।',
    lang_interface_label: 'অ্যাপের ভাষা',
    lang_mother_tongue: 'মাতৃভাষা (Mother Tongue)',
    lang_spoken: 'আপনি যে ভাষাগুলো বলেন',
    lang_preferred: 'পছন্দের ম্যাচিং ভাষা',
    lang_popular: 'জনপ্রিয় ভারতীয় ভাষা',
    lang_all: 'সমস্ত ২২টি তফসিলভুক্ত ও আঞ্চলিক ভাষা',
    btn_continue: 'চালিয়ে যান',
    btn_back: 'পিছনে',
    btn_save: 'সংরক্ষণ করুন',
    btn_sign_in: 'সাইন ইন',
    discover_title: 'খুঁজুন',
    discover_native_only_toggle: 'শুধুমাত্র আমার পছন্দের ভাষা বলা প্রোফাইল দেখান।',
    profile_mother_tongue: 'মাতৃভাষা',
    profile_speaks: 'বলেন',
    profile_looking_for: 'খুঁজছেন',
    profile_language_connection: 'ভাষার সংযোগ',
    chat_title: 'বার্তা',
    settings_title: 'সেটিংস ও প্রোফাইল',
    help_title: 'সহায়তা ও সমর্থন',
  },
  mr: {
    nav_discover: 'शोधा',
    nav_connections: 'जोडण्या',
    nav_messages: 'संदेश',
    nav_moments: 'क्षण',
    nav_profile: 'प्रोफाइल',
    lang_heading: 'कोणती भाषा तुमचे मन जोडते?',
    lang_subtitle: 'तुमची मातृभाषा निवडा आणि तुमच्या भाषेतील लोकांशी जुळवून घ्या.',
    lang_interface_label: 'अ‍ॅप भाषा',
    lang_mother_tongue: 'मातृभाषा (Mother Tongue)',
    lang_spoken: 'तुम्ही बोलणाऱ्या भाषा',
    lang_preferred: 'पसंतीची मॅचिंग भाषा',
    btn_continue: 'पुढे जा',
    btn_back: 'मागे',
    btn_save: 'जतन करा',
    discover_title: 'शोधा',
    discover_native_only_toggle: 'फक्त माझी पसंतीची भाषा बोलणारे प्रोफाइल दाखवा.',
    profile_mother_tongue: 'मातृभाषा',
    profile_speaks: 'भाषा',
    profile_looking_for: 'शोधत आहे',
    profile_language_connection: 'भाषा नाते',
    chat_title: 'संदेश',
    settings_title: 'सेटिंग्ज',
    help_title: 'मदत व सहाय्य',
  },
  gu: {
    nav_discover: 'શોધો',
    nav_connections: 'જોડાણો',
    nav_messages: 'સંદેશાઓ',
    nav_moments: 'પળો',
    nav_profile: 'પ્રોફાઇલ',
    lang_heading: 'કઈ ભાષા તમારા હૃદયને જોડે છે?',
    lang_subtitle: 'તમારી માતૃભાષા પસંદ કરો અને તમારી ભાષા બોલતા લોકોને શોધો.',
    lang_interface_label: 'એપ ભાષા',
    lang_mother_tongue: 'માતૃભાષા (Mother Tongue)',
    lang_spoken: 'તમે બોલો છો તે ભાષાઓ',
    lang_preferred: 'પસંદગીની મેચિંગ ભાષા',
    btn_continue: 'આગળ વધો',
    btn_back: 'પાછળ',
    btn_save: 'સાચવો',
    discover_title: 'શોધો',
    discover_native_only_toggle: 'માત્ર મારી પસંદગીની ભાષા બોલતી પ્રોફાઇલ બતાવો.',
    profile_mother_tongue: 'માતૃભાષા',
    profile_speaks: 'ભાષાઓ',
    profile_looking_for: 'શોધ',
    profile_language_connection: 'ભાષા જોડાણ',
  },
  pa: {
    nav_discover: 'ਖੋਜੋ',
    nav_connections: 'ਜੁੜਾਅ',
    nav_messages: 'ਸੁਨੇਹੇ',
    nav_moments: 'ਪਲ',
    nav_profile: 'ਪ੍ਰੋਫਾਈਲ',
    lang_heading: 'ਕਿਹੜੀ ਭਾਸ਼ਾ ਤੁਹਾਡੇ ਦਿਲ ਨੂੰ ਜੋੜਦੀ ਹੈ?',
    lang_subtitle: 'ਆਪਣੀ ਮਾਤ-ਭਾਸ਼ਾ ਚੁਣੋ ਅਤੇ ਆਪਣੀ ਭਾਸ਼ਾ ਬੋਲਣ ਵਾਲੇ ਲੋਕਾਂ ਨੂੰ ਮਿਲੋ।',
    lang_interface_label: 'ਐਪ ਭਾਸ਼ਾ',
    lang_mother_tongue: 'ਮਾਤ-ਭਾਸ਼ਾ (Mother Tongue)',
    lang_spoken: 'ਤੁਸੀਂ ਬੋਲਣ ਵਾਲੀਆਂ ਭਾਸ਼ਾਵਾਂ',
    lang_preferred: 'ਪਸੰਦੀਦਾ ਮੈਚਿੰਗ ਭਾਸ਼ਾ',
    btn_continue: 'ਅੱਗੇ ਵਧੋ',
    btn_back: 'ਪਿੱਛੇ',
    btn_save: 'ਸੇਵ ਕਰੋ',
    discover_title: 'ਖੋਜੋ',
    discover_native_only_toggle: 'ਸਿਰਫ਼ ਮੇਰੀ ਪਸੰਦੀਦਾ ਭਾਸ਼ਾ ਬੋਲਣ ਵਾਲੇ ਪ੍ਰੋਫਾਈਲ ਦਿਖਾਓ।',
    profile_mother_tongue: 'ਮਾਤ-ਭਾਸ਼ਾ',
    profile_speaks: 'ਭਾਸ਼ਾਵਾਂ',
    profile_language_connection: 'ਭਾਸ਼ਾ ਸਾਂਝ',
  },
  or: {
    nav_discover: 'ଖୋଜନ୍ତୁ',
    nav_connections: 'ସମ୍ପର୍କ',
    nav_messages: 'ସନ୍ଦେଶ',
    nav_profile: 'ପ୍ରୋଫାଇଲ୍',
    lang_heading: 'କେଉଁ ଭାଷା ଆପଣଙ୍କ ହୃଦୟକୁ ଯୋଡ଼େ?',
    lang_subtitle: 'ଆପଣଙ୍କ ମାତୃଭାଷା ବାଛନ୍ତୁ ଏବଂ ଆପଣଙ୍କ ଭାଷା କହୁଥିବା ଲୋକଙ୍କୁ ଭେଟନ୍ତୁ।',
    btn_continue: 'ଆଗକୁ ବଢ଼ନ୍ତୁ',
    btn_back: 'ପଛକୁ',
    profile_mother_tongue: 'ମାତୃଭାଷା',
  },
  as: {
    nav_discover: 'সন্ধান কৰক',
    nav_connections: 'সংযোগ',
    nav_messages: 'বাৰ্তা',
    nav_profile: 'প্ৰ’ফাইল',
    lang_heading: 'কোন ভাষাই আপোনাৰ হৃদয়ক সংযোগ কৰে?',
    lang_subtitle: 'আপোনাৰ মাতৃভাষা বাছনি কৰক আৰু আপোনাৰ ভাষা কোৱা লোকসকলক বিচাৰি উলিয়াওক।',
    btn_continue: 'আগবাঢ়ক',
    btn_back: 'পিছলৈ',
    profile_mother_tongue: 'মাতৃভাষা',
  },
  ur: {
    nav_discover: 'تلاش کریں',
    nav_connections: 'رابطے',
    nav_messages: 'پیغامات',
    nav_profile: 'پروفائل',
    lang_heading: 'کون سی زبان آپ کے دل کو جوڑتی ہے؟',
    lang_subtitle: 'اپنی مادری زبان منتخب کریں اور اپنی زبان بولنے والے لوگوں سے ملیں۔',
    btn_continue: 'جاری رکھیں',
    btn_back: 'واپس',
    profile_mother_tongue: 'مادری زبان',
  },
  ne: {
    nav_discover: 'खोज्नुहोस्',
    nav_messages: 'सन्देशहरू',
    nav_profile: 'प्रोफाइल',
    lang_heading: 'कुन भाषाले तपाईंको मुटु जोड्छ?',
    btn_continue: 'जारी राख्नुहोस्',
    btn_back: 'पछाडि',
  },
  sa: {
    nav_discover: 'अन्वेषणम्',
    nav_messages: 'सन्देशाः',
    nav_profile: 'परिचयः',
    lang_heading: 'का भाषा भवतः हृदयं संयोजयति?',
    btn_continue: 'अग्रसरतु',
    btn_back: 'पृष्ठतः',
  },
  kok: {
    lang_heading: 'खंयची भास तुमचें काळीज जोडटा?',
    btn_continue: 'मुखार वच',
    btn_back: 'फाटीं',
  },
  mai: {
    lang_heading: 'कोन भाषा अहाँक हृदय के जोड़ैत अछि?',
    btn_continue: 'आगू बढ़ू',
    btn_back: 'पाछाँ',
  },
};

export function translateUi(langCode: string, key: keyof UiDictionary): string {
  const normalized = (langCode || 'en').toLowerCase() as UiLanguageCode;
  if (normalized === 'bilingual') {
    const taVal = PARTIAL_TRANSLATIONS.ta?.[key];
    const enVal = EN_DICT[key];
    if (taVal && taVal !== enVal && enVal.length <= 28) {
      return `${enVal} · ${taVal}`;
    }
    return enVal;
  }
  return PARTIAL_TRANSLATIONS[normalized]?.[key] || EN_DICT[key];
}
