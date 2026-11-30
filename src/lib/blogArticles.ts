export type BlogCategory = 'love' | 'friendship' | 'long_term' | 'culture' | 'communication';

export interface BlogUiLabels {
  keyTakeawaysHeading: string;
  safetyTipsHeading: string;
  closingHeading: string;
  backToStories: string;
  discussInAi: string;
  readFullStory: string;
}

export interface BlogArticleContent {
  title: string;
  subtitle: string;
  categoryLabel: string;
  readTimeLabel: string;
  authorLabel: string;
  summary: string;
  sections: Array<{ heading: string; body: string }>;
  keyTakeaways: string[];
  safetyTips: string[];
  closingSummary: string;
  uiLabels: BlogUiLabels;
}

export interface BlogArticle {
  id: string;
  category: BlogCategory;
  categoryLabelEn: string;
  author: string;
  publishedDate: string;
  coverImage: string;
  en: BlogArticleContent;
  ta?: BlogArticleContent;
}

export const DEFAULT_EN_UI_LABELS: BlogUiLabels = {
  keyTakeawaysHeading: 'Key Takeaways',
  safetyTipsHeading: 'Safety & Respect Tips',
  closingHeading: 'Closing Thought',
  backToStories: 'Back to All Stories',
  discussInAi: 'Discuss in ANBU AI Dost',
  readFullStory: 'Read Full Story',
};

export const DEFAULT_TA_UI_LABELS: BlogUiLabels = {
  keyTakeawaysHeading: 'முக்கியக் குறிப்புகள்',
  safetyTipsHeading: 'பாதுகாப்பு மற்றும் மரியாதை குறிப்புகள்',
  closingHeading: 'நிறைவுச் சிந்தனை',
  backToStories: 'அனைத்து கட்டுரைகளுக்கும் திரும்பு',
  discussInAi: 'ANBU AI தோஸ்துடன் பேசுங்கள்',
  readFullStory: 'முழு கட்டுரையைப் படியுங்கள்',
};

export const BLOG_CATEGORIES: Array<{ id: 'all' | BlogCategory; labelEn: string }> = [
  { id: 'all', labelEn: 'All Stories' },
  { id: 'love', labelEn: 'Love Life' },
  { id: 'friendship', labelEn: 'Friendship' },
  { id: 'long_term', labelEn: 'Long-Term Relationship' },
  { id: 'communication', labelEn: 'Trust & Communication' },
  { id: 'culture', labelEn: 'Language & Culture' },
];

export const ANBU_BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'love-beyond-small-talk',
    category: 'love',
    categoryLabelEn: 'Love Life',
    author: 'ANBU Editorial · Chennai & Bengaluru',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/anbu_welcome_hero_1795921420999.jpg',
    en: {
      title: 'Beyond "Hi, Had Dinner?": How to Spark Real Chemistry on Your First Conversations',
      subtitle: 'Why genuine curiosity and warmth beat rehearsed pickup lines every single time.',
      categoryLabel: 'Love Life',
      readTimeLabel: '4 min read',
      authorLabel: 'By ANBU Editorial · Chennai & Bengaluru',
      summary:
        'Great love stories rarely begin with generic small talk. Learn how thoughtful questions, emotional presence, and shared cultural moments turn an online match into a memorable first coffee.',
      sections: [
        {
          heading: '1. Notice the Small Details They Shared',
          body: 'When someone takes the time to mention Ilaiyaraaja melodies, coastal monsoon drives, or Sunday filter coffee in their profile, they are handing you an open invitation. Referring to a specific detail shows that you actually saw them as a person rather than swiping on autopilot.',
        },
        {
          heading: '2. Ask Questions That Invite Stories, Not One-Word Answers',
          body: 'Instead of asking "Do you like travel?", try "What is one place in India where you immediately felt at peace?" Story-based questions naturally reveal values, humor, and life rhythm without feeling like an interview.',
        },
        {
          heading: '3. Keep the Pace Warm and Pressure-Free',
          body: 'Real chemistry needs breathing room. Respond with warmth, respect busy workdays, and move to a short voice note or daytime coffee meet once both of you feel comfortable and safe.',
        },
      ],
      keyTakeaways: [
        'Start with one genuine observation from their profile or voice intro.',
        'Share a small story of your own so the conversation feels mutual.',
        'Respect pace and emotional comfort before planning a first meet.',
      ],
      safetyTips: [
        'Keep early conversations inside ANBU until trust feels natural and mutual.',
        'Choose a bright, public daytime cafe for your first coffee meet and inform a trusted friend.',
        'Never share financial details, OTPs, or home addresses with a new match.',
      ],
      closingSummary:
        'When you show up with curiosity, kindness, and zero pretense, even a simple first message can open the door to a deeply meaningful connection.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
    ta: {
      title: '“சாப்பிட்டீங்களா?” தாண்டி: முதல் உரையாடலிலேயே மனதைத் தொடும் அன்பை உருவாக்குவது எப்படி?',
      subtitle: 'செயற்கையான வார்த்தைகளை விட உண்மையான அக்கறையும் இயல்பான உரையாடலுமே மனதை இணைக்கும்.',
      categoryLabel: 'காதல் வாழ்க்கை',
      readTimeLabel: '4 நிமிட வாசிப்பு',
      authorLabel: 'ANBU ஆசிரியர் குழு · சென்னை & பெங்களூரு',
      summary:
        'அழகான காதல் கதைகள் பொதுவான சம்பிரதாய கேள்விகளால் தொடங்குவதில்லை. அன்பான கேள்விகள், கவனமாகக் கேட்கும் பண்பு மற்றும் பகிரப்பட்ட நினைவுகள் ஒரு எளிய அறிமுகத்தை ஆழமான உறவாக மாற்றும்.',
      sections: [
        {
          heading: '1. அவர்களின் சுயவிவரத்தில் உள்ள சின்ன விவரங்களைக் கவனியுங்கள்',
          body: 'இளையராஜா பாடல்கள், மழைக்கால பயணம் அல்லது ஞாயிறு ஃபில்டர் காபி என்று ஒருவர் பகிர்ந்திருந்தால், அது உரையாடலுக்கான அழகான தொடக்கம். அதைப் பற்றிப் பேசும்போது நீங்கள் அவர்களை உண்மையாக மதிப்பதை உணர்வார்கள்.',
        },
        {
          heading: '2. ஒரு வார்த்தை பதில் அல்ல, கதை சொல்லும் கேள்விகளைக் கேளுங்கள்',
          body: '“உங்களுக்கு பயணம் பிடிக்குமா?” என்று கேட்பதற்குப் பதிலாக “மனதிற்கு மிகவும் அமைதி தந்த ஒரு ஊர் எது?” என்று கேட்டுப் பாருங்கள். இது இயல்பாகவே அவர்களின் மனநிலை மற்றும் வாழ்க்கை ரசனையைப் பகிர வைக்கும்.',
        },
        {
          heading: '3. அழுத்தமின்றி அன்பான வேகத்தில் பழகுங்கள்',
          body: 'உண்மையான நெருக்கம் அவசரத்தில் உருவாகாது. இருவரின் நேரத்தையும் மரியாதை செய்து, நம்பிக்கை வளர்ந்த பிறகு சிறிய குரல் செய்தி அல்லது பகல் நேர காபி சந்திப்பைத் திட்டமிடுங்கள்.',
        },
      ],
      keyTakeaways: [
        'அவர்களின் விருப்பம் அல்லது குரல் அறிமுகத்தில் இருந்து உரையாடலைத் தொடங்குங்கள்.',
        'கேள்வி மட்டுமே கேட்காமல் உங்கள் அனுபவத்தையும் இயல்பாகப் பகிருங்கள்.',
        'இருவருக்கும் பாதுகாப்பும் வசதியும் உணரும்போது மட்டுமே சந்திப்பைத் திட்டமிடுங்கள்.',
      ],
      safetyTips: [
        'நம்பிக்கை வளரும் வரை ஆரம்ப உரையாடல்களை ANBU செயலியிலேயே தொடருங்கள்.',
        'முதல் சந்திப்பை பகல் நேர பொது காபி கடையில் வைத்து, நம்பிக்கையான நண்பரிடம் தெரியப்படுத்துங்கள்.',
        'பணம், OTP அல்லது தனிப்பட்ட முகவரியை புதிய நபர்களுடன் பகிர வேண்டாம்.',
      ],
      closingSummary:
        'உண்மையான அக்கறையுடனும் இயல்பான அன்புடனும் தொடங்கும் ஒரு சின்ன உரையாடலே வாழ்நாள் உறவுக்கான அழகான தொடக்கமாக மாறும்.',
      uiLabels: DEFAULT_TA_UI_LABELS,
    },
  },
  {
    id: 'adult-friendship-india',
    category: 'friendship',
    categoryLabelEn: 'Friendship',
    author: 'ANBU Community Circle',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/profile_kavya_1795921422715.jpg',
    en: {
      title: 'Making Genuine Friends After College: Finding Your Tribe in a New Indian City',
      subtitle: 'Moving to Bengaluru, Chennai, Mumbai, Hyderabad, or Delhi does not have to feel lonely.',
      categoryLabel: 'Friendship',
      readTimeLabel: '5 min read',
      authorLabel: 'By ANBU Community Circle',
      summary:
        'After college, friendships stop happening automatically. Discover how intentional friendship matching, shared hobbies, and low-pressure meetups help you build a trusted circle anywhere in India.',
      sections: [
        {
          heading: '1. Be Clear That You Are Looking for Friendship',
          body: 'One of the biggest gifts of intentional platforms is clarity. When you select Friendship or Social Connections as your purpose, everyone starts on the same honest page — no awkward mixed signals, just warm companionship.',
        },
        {
          heading: '2. Bond Over Rituals, Not Just Texting',
          body: 'Friendships grow faster around repeated low-pressure rituals: a Saturday morning filter coffee walk, badminton court rallies, a book swap, or catching a regional movie in your mother tongue.',
        },
        {
          heading: '3. Show Up Consistently for the Small Moments',
          body: 'You do not need twenty acquaintances — three friends who remember your big presentation, share home-cooked snacks during festivals, and listen without judgment can transform an entire city into home.',
        },
      ],
      keyTakeaways: [
        'State your Friendship intention clearly so expectations stay comfortable.',
        'Turn shared interests (food, books, sports, cinema) into weekend meetups.',
        'Consistency and kindness turn new acquaintances into lifelong friends.',
      ],
      safetyTips: [
        'Meet new friends in public spaces such as cafes, parks, libraries, or sports courts.',
        'Arrange your own transportation for initial hangouts so you always feel in control.',
        'Respect personal boundaries and use ANBU block/report tools anytime something feels off.',
      ],
      closingSummary:
        'Every great adult friendship starts with one brave hello and a shared moment of genuine warmth.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
    ta: {
      title: 'கல்லூரிக்குப் பிறகு உண்மையான நட்பு: புதிய நகரத்தில் உங்கள் மனதுக்கு நெருக்கமான நண்பர்களைக் கண்டறிவது எப்படி?',
      subtitle: 'சென்னை, பெங்களூரு, மும்பை அல்லது ஹைதராபாத் போன்ற புதிய நகரங்கள் தனிமையாக இருக்க வேண்டியதில்லை.',
      categoryLabel: 'நட்பு',
      readTimeLabel: '5 நிமிட வாசிப்பு',
      authorLabel: 'ANBU சமூக வட்டம்',
      summary:
        'கல்லூரி நாட்களுக்குப் பிறகு நட்பு தானாக உருவாகாது. தெளிவான நோக்கம், பொதுவான விருப்பங்கள் மற்றும் இயல்பான சந்திப்புகள் மூலம் எந்த நகரத்திலும் நம்பிக்கையான நட்பு வட்டத்தை உருவாக்கலாம்.',
      sections: [
        {
          heading: '1. நட்பு என்ற நோக்கத்தைத் தெளிவாகப் பகிருங்கள்',
          body: 'நட்பு அல்லது சமூக இணைப்பு என்று தெளிவாகத் தேர்ந்தெடுக்கும்போது இருவருக்கும் குழப்பமில்லாத, பாதுகாப்பான மற்றும் இயல்பான உரையாடல் உருவாகும்.',
        },
        {
          heading: '2. சின்னச் சின்ன வார இறுதி நிகழ்வுகளில் இணையுங்கள்',
          body: 'காலை நடைப்பயிற்சி, பேட்மிண்டன், புத்தகப் பகிர்வு அல்லது தாய்மொழித் திரைப்படம் பார்ப்பது போன்ற எளிய நிகழ்வுகள் நட்பை வேகமாக ஆழமாக்கும்.',
        },
        {
          heading: '3. சிறிய தருணங்களிலும் அக்கறை காட்டுங்கள்',
          body: 'பண்டிகை நாட்களில் வாழ்த்து சொல்வது, முக்கிய நாட்களை நினைவில் கொள்வது போன்ற சிறிய அன்புச் செயல்களே ஒரு புதிய நகரத்தை சொந்த ஊராக உணர வைக்கும்.',
        },
      ],
      keyTakeaways: [
        'நட்பு என்ற உங்கள் விருப்பத்தைத் தெளிவாகக் குறிப்பிடுங்கள்.',
        'பொதுவான கலை, உணவு, விளையாட்டு விருப்பங்கள் வழியாக நண்பர்களைச் சந்தியுங்கள்.',
        'தொடர்ச்சியான அன்பும் நம்பிக்கையும் சிறந்த நட்பை உருவாக்கும்.',
      ],
      safetyTips: [
        'புதிய நண்பர்களை காபி கடை, பூங்கா அல்லது விளையாட்டு மைதானம் போன்ற பொது இடங்களில் சந்தியுங்கள்.',
        'ஆரம்ப சந்திப்புகளுக்கு உங்கள் சொந்தப் பயண ஏற்பாட்டைப் பயன்படுத்துங்கள்.',
        'தனிப்பட்ட எல்லைகளை மதித்து, அசௌகரியம் இருந்தால் ANBU பாதுகாப்பு கருவிகளைப் பயன்படுத்துங்கள்.',
      ],
      closingSummary:
        'நல்ல நட்பு என்பது அன்பான ஒரு அறிமுகமும், சிறிய தருணங்களில் காட்டும் உண்மையான அக்கறையுமே.',
      uiLabels: DEFAULT_TA_UI_LABELS,
    },
  },
  {
    id: 'long-term-relationship-habits',
    category: 'long_term',
    categoryLabelEn: 'Long-Term Relationship',
    author: 'ANBU Relationship Lab',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/profile_meera_1795921424758.jpg',
    en: {
      title: 'From First Coffee to Lifelong Partner: 7 Quiet Habits of Lasting Relationships',
      subtitle: 'Grand gestures fade, but everyday respect, humor, and shared purpose build a lifetime together.',
      categoryLabel: 'Long-Term Relationship',
      readTimeLabel: '6 min read',
      authorLabel: 'By ANBU Relationship Lab',
      summary:
        'Whether you are dating seriously or looking for a life partner, long-term happiness comes down to how two people handle ordinary Tuesdays, family expectations, and honest disagreements.',
      sections: [
        {
          heading: '1. Fight the Problem, Never Each Other',
          body: 'Every couple disagrees about schedules, finances, or priorities. Strong partners pause before reacting defensively and ask: "How can we solve this together as a team?"',
        },
        {
          heading: '2. Align on Life Rhythm Early',
          body: 'Talk openly about career dreams, city flexibility, family closeness, financial habits, and personal space. You do not have to agree on everything immediately — you only need honesty and willingness to meet halfway.',
        },
        {
          heading: '3. Protect Everyday Appreciation',
          body: 'Saying thank you for the tea they made, celebrating small wins, and checking in gently during stressful weeks keeps love warm long after the honeymoon phase.',
        },
        {
          heading: '4. Keep Friendship at the Center of Romance',
          body: 'Long-term partners who still laugh together, tease gently, and stay curious about each other’s inner world stay deeply connected through every decade of life.',
        },
      ],
      keyTakeaways: [
        'Treat disagreements as "us vs. the problem", never "me vs. you".',
        'Discuss values, career goals, and family expectations warmly and early.',
        'Daily gratitude and friendship are the true foundation of lifelong love.',
      ],
      safetyTips: [
        'Take time to know someone across different moods and real-life situations before rushing major commitments.',
        'Maintain healthy financial independence and transparent communication.',
        'Respect each other’s family, dignity, and personal boundaries at every stage.',
      ],
      closingSummary:
        'Lasting love is built quietly every day through patience, teamwork, laughter, and mutual respect.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
    ta: {
      title: 'முதல் சந்திப்பிலிருந்து வாழ்நாள் துணை வரை: நீடித்த உறவுகளின் 7 அழகான பழக்கங்கள்',
      subtitle: 'பெரிய ஆடம்பரங்களை விட தினசரி மரியாதை, சிரிப்பு மற்றும் புரிதலே வாழ்க்கை முழுவதும் அன்பைக் காக்கும்.',
      categoryLabel: 'நீண்ட கால உறவு',
      readTimeLabel: '6 நிமிட வாசிப்பு',
      authorLabel: 'ANBU உறவு ஆராய்ச்சி குழு',
      summary:
        'ஆழமான காதலோ அல்லது திருமண வாழ்க்கைத் துணையோ, நீண்ட கால மகிழ்ச்சி என்பது சாதாரண நாட்களையும் கருத்து வேறுபாடுகளையும் இருவரும் எவ்வாறு அன்போடு கையாளுகிறோம் என்பதில் உள்ளது.',
      sections: [
        {
          heading: '1. ஒருவரையொருவர் அல்ல, பிரச்சனையை சேர்ந்து எதிர்கொள்ளுங்கள்',
          body: 'எந்த உறவிலும் கருத்து வேறுபாடு இயல்பு. கோபத்தில் காயப்படுத்தாமல் “இதை நாம் இருவரும் சேர்ந்து எப்படிச் சரிசெய்யலாம்?” என்று பேசுவது உறவை பலப்படுத்தும்.',
        },
        {
          heading: '2. வாழ்க்கை இலக்குகளை மனந்திறந்து பேசுங்கள்',
          body: 'தொழில் கனவுகள், வசிக்கும் நகரம், குடும்ப மதிப்புகள் மற்றும் தனிப்பட்ட நேரம் பற்றி ஆரம்பத்திலேயே நேர்மையாகப் பேசுவது நீண்ட கால நம்பிக்கையை உருவாக்கும்.',
        },
        {
          heading: '3. தினசரி சின்ன நன்றிகளை மறக்காதீர்கள்',
          body: 'ஒரு கோப்பை காபி, சோர்வான நாளில் ஒரு அன்பான வார்த்தை — இந்த சின்ன பாராட்டுகள்தான் வருடங்கள் கடந்தாலும் காதலைப் புதிதாக வைத்திருக்கும்.',
        },
        {
          heading: '4. காதலுக்குள் நட்பை எப்போதும் உயிர்ப்போடு வைத்திருங்கள்',
          body: 'நண்பர்களைப் போல சிரித்துப் பேசும் தம்பதிகள் எந்தச் சூழ்நிலையையும் எளிதாகக் கடந்து செல்வார்கள்.',
        },
      ],
      keyTakeaways: [
        'கருத்து வேறுபாடுகளில் இருவரும் ஒரே அணியாகச் செயல்படுங்கள்.',
        'குடும்பம், தொழில் மற்றும் வாழ்க்கை மதிப்புகளை வெளிப்படையாகப் பகிருங்கள்.',
        'தினசரி மரியாதையும் நட்புமே நீண்ட கால உறவின் ஆணிவேர்.',
      ],
      safetyTips: [
        'பெரிய முடிவுகளை எடுப்பதற்கு முன் ஒருவரையொருவர் நிதானமாகப் புரிந்துகொள்ள நேரம் எடுத்துக்கொள்ளுங்கள்.',
        'நிதி விவகாரங்களிலும் வாழ்க்கைத் திட்டங்களிலும் வெளிப்படைத்தன்மையைப் பேணுங்கள்.',
        'ஒவ்வொரு கட்டத்திலும் இருவரின் குடும்பத்தையும் சுயமரியாதையையும் பாதுகாக்குங்கள்.',
      ],
      closingSummary:
        'பொறுமை, புரிதல், சிரிப்பு மற்றும் மரியாதையே ஒரு உறவை வாழ்நாள் முழுவதும் இனிமையாக வைத்திருக்கும்.',
      uiLabels: DEFAULT_TA_UI_LABELS,
    },
  },
  {
    id: 'mother-tongue-connection',
    category: 'culture',
    categoryLabelEn: 'Language & Culture',
    author: 'ANBU Native Connect Team',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/profile_divya_1795921423774.jpg',
    en: {
      title: 'Why Speaking in Your Mother Tongue Deepens Emotional Connection',
      subtitle: 'From Tamil and Telugu to Malayalam, Kannada, Hindi, Bengali, Marathi, and beyond — home sounds like your language.',
      categoryLabel: 'Language & Culture',
      readTimeLabel: '4 min read',
      authorLabel: 'By ANBU Native Connect Team',
      summary:
        'You can work in English all day, yet certain jokes, songs, comfort foods, and feelings only truly land in your native language. Here is why native-language connection feels instantly comforting.',
      sections: [
        {
          heading: '1. Humor and Affection Travel Faster in Your Native Script',
          body: 'A single affectionate phrase in Tamil, Malayalam, Telugu, Kannada, Hindi, Bengali, Punjabi, or Marathi carries decades of warmth, cinema memories, and family storytelling that needs no translation.',
        },
        {
          heading: '2. Language Connects People Beyond State Borders',
          body: 'A Tamil speaker in Bengaluru, a Malayali architect in Mumbai, or a Bengali designer in Chennai often craves someone who understands both modern metro life and the comfort of home. Language unites hearts regardless of PIN code.',
        },
        {
          heading: '3. Celebrating Both Native Roots and Cross-Cultural Love',
          body: 'Prioritizing your mother tongue never means closing doors. Many beautiful Indian relationships blend two languages, two cuisines, and two festival calendars with curiosity and respect.',
        },
      ],
      keyTakeaways: [
        'Mother-tongue comfort makes humor, vulnerability, and warmth effortless.',
        'Native speakers live across every Indian city and around the world.',
        'Sharing your favorite songs and phrases is a joyful bridge between cultures.',
      ],
      safetyTips: [
        'Celebrate cultural roots without stereotyping or judging anyone by region or background.',
        'Respect each person’s comfort level when switching between English and native languages.',
        'Build trust through consistent actions, not just shared hometown familiarity.',
      ],
      closingSummary:
        'Whether you bond over the same mother tongue or joyfully learn each other’s language, empathy is always the heart of connection.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
  },
  {
    id: 'emotional-safety-green-flags',
    category: 'communication',
    categoryLabelEn: 'Trust & Communication',
    author: 'ANBU Safety & Care Desk',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/profile_arjun_1795921422684.jpg',
    en: {
      title: '7 Green Flags of Emotionally Safe Dating (And Boundaries Worth Keeping)',
      subtitle: 'Healthy love feels calm, respectful, and clear — never anxious or rushed.',
      categoryLabel: 'Trust & Communication',
      readTimeLabel: '5 min read',
      authorLabel: 'By ANBU Safety & Care Desk',
      summary:
        'How do you know someone is genuinely trustworthy? Look for consistency, respect for boundaries, emotional honesty, and zero pressure — both online and in person.',
      sections: [
        {
          heading: '1. They Respect Your "No" Without Sulking or Pressure',
          body: 'Whether you are not ready to share your phone number yet or want to meet in a public cafe during the day, a trustworthy person respects your boundary immediately and warmly.',
        },
        {
          heading: '2. Their Words and Actions Match',
          body: 'Consistency is the quietest green flag. If they say they will call after work or plan a weekend coffee, they follow through or communicate honestly if plans change.',
        },
        {
          heading: '3. Protecting Your Privacy Until Trust Is Earned',
          body: 'Keep early chats inside the app, never share financial details or OTPs, tell a trusted friend before a first meetup, and trust your instincts if anything feels rushed or inconsistent.',
        },
      ],
      keyTakeaways: [
        'Emotional safety feels steady, clear, and respectful — never stressful.',
        'Healthy partners welcome boundaries around pace, privacy, and meeting publicly.',
        'Never share money, OTPs, or private addresses with someone you just met online.',
      ],
      safetyTips: [
        'Use ANBU’s free Report and Block controls immediately if anyone pressures you for money or personal documents.',
        'For emergencies in India, remember 112 (Emergency), 181 (Women Helpline), and 1930 (Cyber Crime Helpline).',
        'Share your live meetup location with a trusted friend or family member before meeting in person.',
      ],
      closingSummary:
        'You deserve relationships where safety, clarity, and kindness come naturally from day one.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
  },
  {
    id: 'first-coffee-date-india',
    category: 'love',
    categoryLabelEn: 'Love Life',
    author: 'ANBU Editorial · South & Metro India',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/blog_filter_coffee_date_1796000530818.jpg',
    en: {
      title: 'The Art of the First Filter Coffee Date: Relaxed, Warm, and Unhurried',
      subtitle: 'Why a 60-minute daytime cafe meet beats formal dinners for sparking real comfort.',
      categoryLabel: 'Love Life',
      readTimeLabel: '4 min read',
      authorLabel: 'By ANBU Editorial · South & Metro India',
      summary:
        'First meetings do not need grand venues or nervous small talk. Discover how a bright neighborhood filter coffee or chai meetup lets both of you relax, listen deeply, and feel genuine chemistry.',
      sections: [
        {
          heading: '1. Choose a Bright, Comfortable Public Spot',
          body: 'Pick a lively, well-lit daytime cafe or classic tiffin spot where you can hear each other without shouting. Familiar, welcoming spaces immediately lower first-meeting nerves and keep the mood light.',
        },
        {
          heading: '2. Keep the Plan Simple and Open-Ended',
          body: 'Agree on a 45 to 60 minute coffee window. Knowing there is a friendly end time removes pressure — and if the conversation flows effortlessly, you can always extend it with a short bookstore stroll.',
        },
        {
          heading: '3. Listen With Presence Instead of Rehearsing Answers',
          body: 'Put your phone face down on silent, notice what makes their eyes light up when they talk about home or hobbies, and share honestly about what brings you joy in everyday life.',
        },
      ],
      keyTakeaways: [
        'Daytime filter coffee or chai dates are low-pressure, affordable, and naturally warm.',
        'Being genuinely present matters far more than trying to impress.',
        'Follow up with a kind, honest message the same evening so neither person is left guessing.',
      ],
      safetyTips: [
        'Always meet in a busy public venue for the first few dates and arrange your own travel.',
        'Tell a trusted friend or family member the cafe name and expected return time.',
        'Keep personal documents, home address, and financial info private until deep trust is earned.',
      ],
      closingSummary:
        'Some of the finest love stories start over two brass tumblers of hot filter coffee and an easy, unhurried laugh.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
  },
  {
    id: 'introducing-partner-indian-family',
    category: 'long_term',
    categoryLabelEn: 'Long-Term Relationship',
    author: 'ANBU Family & Harmony Desk',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/blog_indian_festivals_lamps_1796000530337.jpg',
    en: {
      title: 'Introducing Your Partner to Indian Parents With Grace, Honesty, and Confidence',
      subtitle: 'Bridging modern love and family warmth without unnecessary stress or secrecy.',
      categoryLabel: 'Long-Term Relationship',
      readTimeLabel: '6 min read',
      authorLabel: 'By ANBU Family & Harmony Desk',
      summary:
        'In India, bringing someone home is a meaningful milestone. Learn how to align as a couple first, share your partner’s strengths warmly with parents, and build respectful family bridges.',
      sections: [
        {
          heading: '1. Get Clear Together Before Talking to Family',
          body: 'Before introducing your partner to parents, discuss your shared vision for the next few years — work, city, lifestyle, and mutual values. Quiet confidence as a team helps families feel reassured.',
        },
        {
          heading: '2. Lead With Character, Kindness, and Shared Values',
          body: 'Parents mostly want to know that you will be respected, cared for, and happy. Talk about how your partner treats people, handles stress, and supports your dreams rather than rushing straight into logistics.',
        },
        {
          heading: '3. Give Everyone Time to Warm Up',
          body: 'Not every family warms up in a single afternoon, and that is okay. Keep the first meeting relaxed — tea, snacks, and genuine curiosity go much further than a formal interrogation.',
        },
      ],
      keyTakeaways: [
        'Align privately as partners before inviting family opinions.',
        'Highlight kindness, respect, and emotional stability when introducing each other.',
        'Patience and calm boundaries help love and family harmony grow together.',
      ],
      safetyTips: [
        'Never feel pressured to rush family introductions before you personally feel safe and certain.',
        'Protect each other’s dignity in every family conversation without harshness.',
        'Seek balanced advice from trusted elders or mentors if family expectations feel overwhelming.',
      ],
      closingSummary:
        'When love is grounded in mutual respect and patience, families often become your warmest cheerleaders.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
  },
  {
    id: 'voice-notes-deep-connection',
    category: 'communication',
    categoryLabelEn: 'Trust & Communication',
    author: 'ANBU Voice Vibe Team',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/profile_karthik_1795921424063.jpg',
    en: {
      title: 'Why a 20-Second Voice Note Builds More Trust Than 100 Text Messages',
      subtitle: 'Warmth, laughter, and sincerity shine effortlessly when you hear a real human voice.',
      categoryLabel: 'Trust & Communication',
      readTimeLabel: '4 min read',
      authorLabel: 'By ANBU Voice Vibe Team',
      summary:
        'Text messages often hide tone and leave room for overthinking. Here is how short, natural voice notes bring human warmth, authenticity, and ease into modern conversations.',
      sections: [
        {
          heading: '1. Tone Removes Misunderstandings Instantly',
          body: 'A playful joke that might look flat in text sounds warm and lighthearted in a 15-second voice note. Hearing a friendly smile in someone’s voice helps both people relax immediately.',
        },
        {
          heading: '2. Keep It Short, Natural, and Conversational',
          body: 'You do not need a studio mic or a scripted speech. Share a quick reaction to their favorite song, describe the rain outside your window, or greet them warmly in your mother tongue.',
        },
        {
          heading: '3. Respect Listening Time and Consent',
          body: 'Before sending a longer voice message, make sure they enjoy audio notes too — especially during office hours. Short, thoughtful clips are a joy to replay during an evening break.',
        },
      ],
      keyTakeaways: [
        'A brief voice note reveals warmth and authenticity much faster than endless texting.',
        'Aim for 15–30 seconds so it feels effortless to listen and reply.',
        'Use voice greetings to share the real rhythm of your native language.',
      ],
      safetyTips: [
        'Keep voice notes inside ANBU’s secure chat until you are comfortable moving off-app.',
        'Avoid mentioning private workplace badges, home street names, or banking details in audio clips.',
        'Never record or share someone else’s voice messages outside the chat without their permission.',
      ],
      closingSummary:
        'Sometimes all it takes is hearing a genuine laugh to realize a conversation is truly special.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
  },
  {
    id: 'long-distance-love-india',
    category: 'long_term',
    categoryLabelEn: 'Long-Term Relationship',
    author: 'ANBU Relationship Lab',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/blog_evening_walk_friendship_1796000530461.jpg',
    en: {
      title: 'Making Long-Distance Love Thrive Across Indian Cities and Time Zones',
      subtitle: 'Whether you are in Chennai and Bengaluru or Kochi and London, intention beats kilometers.',
      categoryLabel: 'Long-Term Relationship',
      readTimeLabel: '5 min read',
      authorLabel: 'By ANBU Relationship Lab',
      summary:
        'Careers and studies often place wonderful people in different cities. Learn practical rituals, honest communication habits, and visit-planning rhythms that keep long-distance love strong.',
      sections: [
        {
          heading: '1. Create Small Daily Rituals Instead of Constant Texting',
          body: 'You do not need to text every five minutes to feel close. A reliable 15-minute evening call, sharing a photo of your lunch, or watching a movie together on Sunday creates steady emotional closeness.',
        },
        {
          heading: '2. Always Know When Your Next Visit Is',
          body: 'Distance feels much lighter when there is a date on the calendar. Even a weekend train trip or festival visit gives both of you something joyful to count down toward.',
        },
        {
          heading: '3. Talk Honestly About the Long-Term Plan',
          body: 'Healthy long-distance couples openly discuss how and when they hope to live in the same city. Clarity turns distance into a temporary chapter rather than an endless question mark.',
        },
      ],
      keyTakeaways: [
        'Predictable, warm check-ins beat anxious all-day texting.',
        'Share everyday life moments — music, meals, walks — not just major news.',
        'Keep an honest timeline for closing the distance together.',
      ],
      safetyTips: [
        'Never send money, gifts, or travel funds to someone you have never met in person.',
        'Verify identity comfortably through live video calls before planning intercity travel.',
        'Book your own hotel and transport when visiting a new city to meet someone for the first time.',
      ],
      closingSummary:
        'Distance tests convenience, never genuine care — when both hearts show up consistently, miles shrink.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
  },
  {
    id: 'healthy-friendship-boundaries',
    category: 'friendship',
    categoryLabelEn: 'Friendship',
    author: 'ANBU Community Circle',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/blog_evening_walk_friendship_1796000530461.jpg',
    en: {
      title: 'Loyal, Drama-Free Adult Friendships: 5 Habits of People Everyone Trusts',
      subtitle: 'How mutual respect, honest boundaries, and zero gossip turn acquaintances into chosen family.',
      categoryLabel: 'Friendship',
      readTimeLabel: '4 min read',
      authorLabel: 'By ANBU Community Circle',
      summary:
        'Good friends make hard weeks lighter and celebrations sweeter. Discover the simple everyday habits that attract emotionally mature, loyal friendships in adulthood.',
      sections: [
        {
          heading: '1. Celebrate Your Friends’ Wins Without Comparison',
          body: 'True friends cheer loudly for your promotion, new home, or personal breakthrough. When you genuinely celebrate others, you naturally draw warm, secure people into your circle.',
        },
        {
          heading: '2. Respect Busy Seasons Without Taking Score',
          body: 'Adult life brings work deadlines, family duties, and quiet weeks. Trusted friends understand that a delayed reply does not mean less care — and pick up warmly right where you left off.',
        },
        {
          heading: '3. Guard Secrets and Speak Kindly Behind Closed Doors',
          body: 'Nothing builds trust faster than knowing someone speaks respectfully about you even when you are not in the room. Protecting each other’s privacy keeps friendships peaceful for decades.',
        },
      ],
      keyTakeaways: [
        'Cheer sincerely for your friends and avoid silent competition.',
        'Allow breathing room during busy work and family seasons.',
        'Confidentiality and kindness are the cornerstones of lasting friendship.',
      ],
      safetyTips: [
        'Healthy friendships never pressure you into uncomfortable spending or risky situations.',
        'Trust your intuition if a new acquaintance pushes boundaries or asks for financial favors.',
        'Use ANBU’s privacy and block controls anytime a connection feels disrespectful.',
      ],
      closingSummary:
        'A circle of two or three deeply trustworthy friends is one of adulthood’s greatest treasures.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
  },
  {
    id: 'healing-after-heartbreak',
    category: 'love',
    categoryLabelEn: 'Love Life',
    author: 'ANBU Mindful Love Desk',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/anbu_welcome_hero_1795921420999.jpg',
    en: {
      title: 'Opening Your Heart Again After Heartbreak: Gentle Signs You Are Ready',
      subtitle: 'Healing is not about forgetting the past — it is about welcoming the future without fear.',
      categoryLabel: 'Love Life',
      readTimeLabel: '5 min read',
      authorLabel: 'By ANBU Mindful Love Desk',
      summary:
        'Returning to dating after a painful ending takes courage. Learn how to honor your healing timeline, carry wisdom instead of bitterness, and meet someone new with calm clarity.',
      sections: [
        {
          heading: '1. Notice When Curiosity Replaces Comparison',
          body: 'One of the clearest signs of readiness is meeting someone new and seeing them for who they genuinely are, rather than measuring them against an old chapter.',
        },
        {
          heading: '2. Know Your Non-Negotiables Without Building Walls',
          body: 'Past experiences teach you what truly matters — kindness, emotional consistency, and shared effort. Use those lessons as a gentle compass rather than armor that blocks good people out.',
        },
        {
          heading: '3. Go Slowly and Enjoy Getting to Know Someone',
          body: 'You do not have to rush into instant intensity. Taking a steady, unhurried pace lets genuine trust grow naturally while protecting your peace of mind.',
        },
      ],
      keyTakeaways: [
        'Take all the time you need — emotional readiness cannot be rushed.',
        'Carry self-knowledge forward, not cynicism.',
        'Healthy new love feels calm, respectful, and grounding.',
      ],
      safetyTips: [
        'Use ANBU’s Pause Mode whenever you want a quiet break to recharge without losing your account.',
        'Avoid sharing sensitive past vulnerabilities until someone has proven consistent kindness.',
        'Lean on trusted friends or a licensed counselor whenever heartbreak feels heavy.',
      ],
      closingSummary:
        'Your past taught you how deeply you can care — and your next chapter deserves someone who treasures that heart.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
  },
  {
    id: 'festivals-food-shared-traditions',
    category: 'culture',
    categoryLabelEn: 'Language & Culture',
    author: 'ANBU Native Connect Team',
    publishedDate: 'Nov 2026',
    coverImage: '/src/assets/images/blog_indian_festivals_lamps_1796000530337.jpg',
    en: {
      title: 'From Pongal and Onam to Diwali and Ugadi: How Shared Traditions Deepen Love',
      subtitle: 'Cooking festive meals, lighting lamps, and learning each other’s family stories create joyful roots.',
      categoryLabel: 'Language & Culture',
      readTimeLabel: '5 min read',
      authorLabel: 'By ANBU Native Connect Team',
      summary:
        'Indian festivals are full of warmth, music, and nostalgia. Whether you share the same regional roots or blend two vibrant cultures, celebrating together builds unforgettable couple traditions.',
      sections: [
        {
          heading: '1. Food Is India’s Sweetest Love Language',
          body: 'Sharing your grandmother’s payasam recipe, trying authentic Hyderabadi biryani, or rolling festive laddoos together turns ordinary weekends into cherished memories.',
        },
        {
          heading: '2. Learn the Stories Behind Each Other’s Celebrations',
          body: 'Ask what Pongal mornings, Onam sadya, Deepavali crackers, Ugadi pachadi, or Eid sewaiyan meant in their childhood. Every tradition carries tender family memories worth hearing.',
        },
        {
          heading: '3. Invent One New Tradition That Belongs Just to Both of You',
          body: 'Alongside family customs, create a ritual uniquely yours — a sunrise temple or park walk, donating meals together on anniversaries, or writing each other a handwritten note every New Year.',
        },
      ],
      keyTakeaways: [
        'Sharing hometown dishes and childhood festival memories builds instant warmth.',
        'Curiosity about each other’s culture shows deep respect.',
        'Creating small couple rituals strengthens belonging year after year.',
      ],
      safetyTips: [
        'Celebrate cultural pride with openness and zero prejudice toward any community or language.',
        'Discuss holiday travel and family schedules openly so celebrations stay joyful, not stressful.',
        'Respect each person’s personal comfort with religious or cultural observances.',
      ],
      closingSummary:
        'When two people honor where they come from and joyfully build new traditions together, every season feels like home.',
      uiLabels: DEFAULT_EN_UI_LABELS,
    },
  },
];
