import { INDIAN_LANGUAGE_NAMES, type UiLanguageCode } from './indianLanguages.ts';

export type AppLang = UiLanguageCode;

export const ASSET_IMAGES = {
  welcomeHero: '/src/assets/images/anbu_welcome_hero_1795921420999.jpg',
  kavya: '/src/assets/images/profile_kavya_1795921422715.jpg',
  arjun: '/src/assets/images/profile_arjun_1795921422684.jpg',
  divya: '/src/assets/images/profile_divya_1795921423774.jpg',
  karthik: '/src/assets/images/profile_karthik_1795921424063.jpg',
  meera: '/src/assets/images/profile_meera_1795921424758.jpg',
};

export type ConnectionPurposeId =
  | 'friendship'
  | 'dating'
  | 'serious'
  | 'partner'
  | 'casual'
  | 'social';

export interface ConnectionPurposeOption {
  id: ConnectionPurposeId;
  titleEn: string;
  titleTa: string;
  descEn: string;
  descTa: string;
  category: 'friendship' | 'romantic';
}

export const CONNECTION_PURPOSES: ConnectionPurposeOption[] = [
  {
    id: 'friendship',
    titleEn: 'Friendship',
    titleTa: 'நட்பு',
    descEn: 'Meet new people, make genuine friends and build meaningful connections.',
    descTa: 'புதிய நண்பர்களைச் சந்தித்து அர்த்தமுள்ள நட்பை உருவாக்குங்கள்.',
    category: 'friendship',
  },
  {
    id: 'dating',
    titleEn: 'Dating',
    titleTa: 'காதல் சந்திப்பு',
    descEn: 'Meet someone special and explore romantic connections.',
    descTa: 'சிறப்பான ஒருவரைச் சந்தித்து காதல் உணர்வை அறிந்துகொள்ளுங்கள்.',
    category: 'romantic',
  },
  {
    id: 'serious',
    titleEn: 'Serious Relationship',
    titleTa: 'ஆழமான உறவு',
    descEn: 'Find someone interested in a committed, long-term relationship.',
    descTa: 'நீண்ட கால நம்பிக்கையான உறவை விரும்பும் ஒருவரைக் கண்டறியுங்கள்.',
    category: 'romantic',
  },
  {
    id: 'partner',
    titleEn: 'Life Partner',
    titleTa: 'வாழ்க்கைத் துணை',
    descEn: 'Find a compatible person for marriage and lifelong companionship.',
    descTa: 'திருமணமும் வாழ்நாள் துணையும் தேடும் பொருத்தமான ஒருவரைச் சந்தியுங்கள்.',
    category: 'romantic',
  },
  {
    id: 'casual',
    titleEn: 'Casual Conversations',
    titleTa: 'இயல்பான உரையாடல்',
    descEn: 'Meet people, chat and discover shared interests without relationship pressure.',
    descTa: 'அழுத்தமின்றி உரையாடி பொதுவான விருப்பங்களைப் பகிருங்கள்.',
    category: 'friendship',
  },
  {
    id: 'social',
    titleEn: 'Social Connections',
    titleTa: 'சமூக இணைப்புகள்',
    descEn: 'Connect with people from different cities, states and cultures.',
    descTa: 'பல நகரங்கள், மாநிலங்கள் மற்றும் பண்பாடுகளைச் சேர்ந்தவர்களுடன் இணையுங்கள்.',
    category: 'friendship',
  },
];

export const GENDER_IDENTITIES = [
  { value: 'Man', en: 'Man', ta: 'ஆண்' },
  { value: 'Woman', en: 'Woman', ta: 'பெண்' },
  { value: 'Non-binary', en: 'Non-binary', ta: 'இருபாலினத்திற்கு அப்பாற்பட்டவர்' },
  { value: 'Prefer to self-describe', en: 'Prefer to self-describe', ta: 'சுயமாக விவரிக்க விரும்புகிறேன்' },
  { value: 'Prefer not to say', en: 'Prefer not to say', ta: 'தெரிவிக்க விரும்பவில்லை' },
] as const;

export const GENDER_PREFERENCES = [
  { value: 'Men', en: 'Men', ta: 'ஆண்கள்' },
  { value: 'Women', en: 'Women', ta: 'பெண்கள்' },
  { value: 'Everyone', en: 'Everyone', ta: 'அனைவரும்' },
] as const;

export const INDIAN_LANGUAGES = INDIAN_LANGUAGE_NAMES;

export const INDIAN_STATES = [
  'Tamil Nadu',
  'Kerala',
  'Andhra Pradesh',
  'Telangana',
  'Karnataka',
  'Puducherry',
  'Maharashtra',
  'Delhi',
  'Gujarat',
  'West Bengal',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Madhya Pradesh',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
];

export const INDIA_STATE_DISTRICTS: Record<string, string[]> = {
  'Tamil Nadu': [
    'Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tirunelveli', 'Villupuram',
    'Erode', 'Thanjavur', 'Vellore', 'Thoothukudi', 'Dindigul', 'Kanchipuram', 'Chengalpattu',
    'Tiruppur', 'Cuddalore', 'Kanyakumari', 'Karur', 'Namakkal', 'Sivaganga', 'Theni', 'Virudhunagar',
  ],
  'Kerala': [
    'Ernakulam (Kochi)', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kannur', 'Kollam',
    'Kottayam', 'Alappuzha', 'Palakkad', 'Malappuram', 'Idukki', 'Wayanad', 'Kasaragod', 'Pathanamthitta',
  ],
  'Andhra Pradesh': [
    'Visakhapatnam', 'Vijayawada (NTR)', 'Guntur', 'Tirupati', 'Kakinada', 'Nellore', 'Kurnool',
    'Rajahmundry', 'Anantapur', 'Kadapa', 'Chittoor', 'Eluru', 'Ongole', 'Srikakulam',
  ],
  'Telangana': [
    'Hyderabad', 'Rangareddy', 'Medchal-Malkajgiri', 'Warangal', 'Nizamabad', 'Khammam',
    'Karimnagar', 'Nalgonda', 'Mahabubnagar', 'Sangareddy', 'Adilabad',
  ],
  'Karnataka': [
    'Bengaluru Urban', 'Mysuru', 'Dakshina Kannada (Mangaluru)', 'Dharwad (Hubballi)', 'Belagavi',
    'Udupi', 'Shivamogga', 'Tumakuru', 'Ballari', 'Kalaburagi', 'Hassan', 'Mandya', 'Kodagu',
  ],
  'Puducherry': ['Puducherry', 'Karaikal', 'Mahe', 'Yanam'],
  'Maharashtra': [
    'Mumbai', 'Pune', 'Nagpur', 'Thane', 'Nashik', 'Chhatrapati Sambhajinagar', 'Kolhapur',
    'Solapur', 'Satara', 'Sangli', 'Raigad', 'Ratnagiri',
  ],
  'Delhi': ['New Delhi', 'Central Delhi', 'South Delhi', 'North Delhi', 'East Delhi', 'West Delhi', 'Dwarka'],
  'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar', 'Bhavnagar', 'Jamnagar', 'Junagadh', 'Kutch'],
  'West Bengal': ['Kolkata', 'Howrah', 'North 24 Parganas', 'Darjeeling', 'Siliguri', 'Paschim Bardhaman', 'Hooghly', 'Nadia'],
  'Uttar Pradesh': ['Lucknow', 'Noida (Gautam Buddha Nagar)', 'Ghaziabad', 'Varanasi', 'Prayagraj', 'Agra', 'Kanpur', 'Meerut', 'Gorakhpur'],
  'Rajasthan': ['Jaipur', 'Udaipur', 'Jodhpur', 'Kota', 'Ajmer', 'Bikaner', 'Alwar', 'Jaisalmer'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Gwalior', 'Jabalpur', 'Ujjain', 'Sagar', 'Rewa'],
  'Bihar': ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Darbhanga', 'Purnia', 'Nalanda'],
  'Punjab': ['Amritsar', 'Ludhiana', 'Jalandhar', 'Patiala', 'Mohali', 'Bathinda', 'Pathankot'],
  'Haryana': ['Gurugram', 'Faridabad', 'Panchkula', 'Ambala', 'Karnal', 'Hisar', 'Rohtak', 'Panipat'],
  'Odisha': ['Khordha (Bhubaneswar)', 'Cuttack', 'Puri', 'Ganjam', 'Sambalpur', 'Sundargarh (Rourkela)', 'Balasore'],
  'Assam': ['Kamrup Metro (Guwahati)', 'Dibrugarh', 'Jorhat', 'Cachar (Silchar)', 'Sonitpur (Tezpur)', 'Nagaon', 'Tinsukia'],
  'Jharkhand': ['Ranchi', 'East Singhbhum (Jamshedpur)', 'Dhanbad', 'Bokaro', 'Hazaribagh', 'Deoghar'],
  'Chhattisgarh': ['Raipur', 'Durg (Bhilai)', 'Bilaspur', 'Korba', 'Jagdalpur (Bastar)'],
  'Uttarakhand': ['Dehradun', 'Haridwar', 'Nainital', 'Udham Singh Nagar', 'Almora', 'Pauri Garhwal'],
  'Himachal Pradesh': ['Shimla', 'Kangra (Dharamshala)', 'Kullu', 'Mandi', 'Solan', 'Hamirpur'],
  'Goa': ['North Goa (Panaji)', 'South Goa (Margao)'],
  'Jammu and Kashmir': ['Srinagar', 'Jammu', 'Anantnag', 'Baramulla', 'Udhampur'],
  'Ladakh': ['Leh', 'Kargil'],
  'Chandigarh': ['Chandigarh'],
  'Tripura': ['West Tripura (Agartala)', 'Gomati', 'North Tripura'],
  'Manipur': ['Imphal West', 'Imphal East', 'Thoubal', 'Churachandpur'],
  'Meghalaya': ['East Khasi Hills (Shillong)', 'West Garo Hills (Tura)', 'Ri-Bhoi'],
  'Mizoram': ['Aizawl', 'Lunglei', 'Champhai'],
  'Nagaland': ['Kohima', 'Dimapur', 'Mokokchung'],
  'Arunachal Pradesh': ['Papum Pare (Itanagar)', 'Tawang', 'East Siang'],
  'Sikkim': ['Gangtok', 'Namchi', 'Gyalshing'],
  'Andaman and Nicobar Islands': ['South Andaman (Port Blair)', 'Nicobar'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 'Diu', 'Silvassa'],
  'Lakshadweep': ['Kavaratti', 'Agatti'],
};

export function getDistrictsForState(stateName: string): string[] {
  return INDIA_STATE_DISTRICTS[stateName] || [];
}

export const TAMIL_CITIES = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Trichy',
  'Salem',
  'Tirunelveli',
  'Villupuram',
  'Pondicherry',
  'Erode',
  'Thanjavur',
  'Kochi',
  'Thiruvananthapuram',
  'Hyderabad',
  'Vijayawada',
  'Visakhapatnam',
  'Bengaluru',
  'Mumbai',
  'Pune',
  'New Delhi',
  'Singapore',
  'London',
  'Toronto',
  'San Francisco',
  'Dubai',
];

export const RELATIONSHIP_INTENTIONS = [
  { value: 'Meaningful Relationship', ta: 'அர்த்தமுள்ள உறவு', en: 'Meaningful Relationship' },
  { value: 'Marriage-Minded', ta: 'திருமண நோக்கம்', en: 'Marriage-Minded' },
  { value: 'Serious Dating', ta: 'ஆழமான காதல்', en: 'Serious Dating' },
  { value: 'Getting to Know Slowly', ta: 'மெதுவாகப் புரிந்துகொள்ளல்', en: 'Getting to Know Slowly' },
  { value: 'Friendship First', ta: 'நட்பில் தொடங்கும் உறவு', en: 'Friendship First' },
];

export const TAMIL_PROFICIENCY_LEVELS = [
  'Native / Fluent (தாய்மொழி)',
  'Conversational Tamil & Tanglish',
  'Learning & Connected to Tamil Culture',
  'Bilingual (Tamil + English)',
  'Multilingual India (English + Regional)',
];

export const COMMUNICATION_STYLES = [
  'Thoughtful & Warm',
  'Playful Tanglish Banter',
  'Voice Notes & Evening Calls',
  'Deep Late-Night Conversations',
  'Direct, Calm & Honest',
];

export const INTEREST_CATALOG = [
  { slug: 'tamil-cinema', labelEn: 'Tamil Cinema', labelTa: 'தமிழ் சினிமா', category: 'culture' },
  { slug: 'ilayaraja-arr', labelEn: 'Ilaiyaraaja & A.R. Rahman', labelTa: 'இளையராஜா & ஏ.ஆர்.ஆர்', category: 'culture' },
  { slug: 'filter-coffee', labelEn: 'Filter Coffee', labelTa: 'ஃபில்டர் காபி', category: 'food' },
  { slug: 'tamil-literature', labelEn: 'Tamil Books & Poetry', labelTa: 'தமிழ் இலக்கியம்', category: 'arts' },
  { slug: 'traditional-food', labelEn: 'Chettinad & Madurai Food', labelTa: 'பாரம்பரிய உணவு', category: 'food' },
  { slug: 'festivals', labelEn: 'Pongal & Festivals', labelTa: 'பண்டிகைகள்', category: 'culture' },
  { slug: 'road-trips', labelEn: 'Western Ghats Travel', labelTa: 'பயணம் & மலைப்பகுதிகள்', category: 'travel' },
  { slug: 'carnatic-indie', labelEn: 'Carnatic & Indie Music', labelTa: 'கர்நாடக & இண்டி இசை', category: 'arts' },
  { slug: 'family-values', labelEn: 'Warm Family Values', labelTa: 'குடும்ப மதிப்புகள்', category: 'lifestyle' },
  { slug: 'modern-lifestyle', labelEn: 'Modern Urban Living', labelTa: 'நவீன வாழ்க்கை முறை', category: 'lifestyle' },
  { slug: 'local-arts', labelEn: 'Bharatanatyam & Local Arts', labelTa: 'கலை & நாட்டியம்', category: 'arts' },
  { slug: 'beach-walks', labelEn: 'Evening Beach Walks', labelTa: 'கடற்கரை நடை', category: 'lifestyle' },
  { slug: 'entrepreneurship', labelEn: 'Startups & Tech', labelTa: 'தொழில்நுட்பம் & முயற்சி', category: 'lifestyle' },
  { slug: 'photography', labelEn: 'Street Photography', labelTa: 'புகைப்படக் கலை', category: 'arts' },
];

export interface ManasuQuestion {
  key: string;
  ta: string;
  en: string;
  options: Array<{ value: string; ta: string; en: string }>;
}

export const MANASU_MATCH_QUESTIONS: ManasuQuestion[] = [
  {
    key: 'lifestyle_pace',
    ta: 'உங்களுக்குப் பிடித்த வாழ்க்கை முறை என்ன?',
    en: 'What lifestyle rhythm feels most like home to you?',
    options: [
      { value: 'calm_cozy', ta: 'அமைதியான வீடு, காபி மற்றும் புத்தகங்கள்', en: 'Calm home, filter coffee & quiet weekends' },
      { value: 'balanced_social', ta: 'குடும்பம், நண்பர்கள் மற்றும் பயணங்களின் சமநிலை', en: 'Balanced family time, friends & short trips' },
      { value: 'ambitious_urban', ta: 'வேகமான நகர வாழ்க்கை மற்றும் புதிய முயற்சிகள்', en: 'Driven city life, building & exploring' },
    ],
  },
  {
    key: 'love_priority',
    ta: 'காதலில் உங்களுக்கு மிக முக்கியமானது என்ன?',
    en: 'What matters most to you in love?',
    options: [
      { value: 'emotional_safety', ta: 'மன அமைதியும் நம்பிக்கையும்', en: 'Emotional safety and steady trust' },
      { value: 'shared_laughter', ta: 'சிரிப்பும் நட்பும் நிறைந்த தோழமை', en: 'Friendship, humor, and everyday joy' },
      { value: 'mutual_growth', ta: 'இருவரும் சேர்ந்து வளரும் ஆதரவு', en: 'Supporting each other’s dreams and growth' },
    ],
  },
  {
    key: 'partner_expectation',
    ta: 'உங்கள் வாழ்க்கைத் துணையிடம் நீங்கள் எதிர்பார்ப்பது என்ன?',
    en: 'What do you value most in a life partner?',
    options: [
      { value: 'kindness_respect', ta: 'அன்பு, மரியாதை மற்றும் பொறுமை', en: 'Kindness, respect, and emotional maturity' },
      { value: 'honest_talk', ta: 'வெளிப்படையான உரையாடல்', en: 'Open, honest communication without games' },
      { value: 'shared_roots', ta: 'தமிழ் பண்பாடும் நவீன சிந்தனையும்', en: 'Rooted warmth paired with modern outlook' },
    ],
  },
  {
    key: 'conflict_resolution',
    ta: 'கருத்து வேறுபாடு வந்தால் நீங்கள் எப்படி அணுகுவீர்கள்?',
    en: 'How do you usually navigate disagreements?',
    options: [
      { value: 'talk_immediately', ta: 'அமைதியாக உடனே பேசித் தீர்ப்பேன்', en: 'Talk it through calmly right away' },
      { value: 'cool_then_talk', ta: 'சிறிது நேரம் எடுத்துக்கொண்டு தெளிவாகப் பேசுவேன்', en: 'Take a short breather, then discuss with care' },
      { value: 'listen_first', ta: 'முதலில் அவர்கள் பக்கம் முழுமையாகக் கேட்பேன்', en: 'Listen to their perspective deeply first' },
    ],
  },
  {
    key: 'ideal_sunday',
    ta: 'ஒரு அருமையான ஞாயிற்றுக்கிழமை எப்படி இருக்கும்?',
    en: 'What does your ideal Sunday look like?',
    options: [
      { value: 'morning_coffee_music', ta: 'காலை இளையராஜா பாடல்களும் சூடான டிபனும்', en: 'Morning Ilaiyaraaja playlist & crispy dosai' },
      { value: 'long_drive', ta: 'ECR அல்லது மலைப்பாதை நீண்ட பயணம்', en: 'A scenic coastal or hill-station drive' },
      { value: 'family_lunch', ta: 'குடும்பத்துடன் மதிய விருந்தும் மாலை ஓய்வும்', en: 'Family lunch and a slow sunset walk' },
    ],
  },
  {
    key: 'love_language',
    ta: 'நீங்கள் அன்பை எப்படி வெளிப்படுத்துவீர்கள்?',
    en: 'How do you naturally express affection?',
    options: [
      { value: 'quality_time', ta: 'தரமான நேரமும் முழு கவனமும்', en: 'Undivided quality time together' },
      { value: 'acts_of_care', ta: 'சின்னச் சின்ன அக்கறையான செயல்கள்', en: 'Thoughtful small acts of everyday care' },
      { value: 'warm_words', ta: 'இனிய வார்த்தைகளும் பாராட்டும்', en: 'Warm words, notes, and encouragement' },
    ],
  },
  {
    key: 'family_involvement',
    ta: 'குடும்ப உறவுகளைப் பற்றி உங்கள் பார்வை என்ன?',
    en: 'How do you envision family in your relationship?',
    options: [
      { value: 'close_respectful', ta: 'நெருக்கமான பாசமும் ஆரோக்கியமான எல்லைகளும்', en: 'Close-knit warmth with healthy boundaries' },
      { value: 'independent_warm', ta: 'சுதந்திரமான இணையர் வாழ்க்கை, அன்பான சந்திப்புகள்', en: 'Independent couple life with joyful family visits' },
      { value: 'traditional_together', ta: 'பண்டிகைகள் அனைத்தும் குடும்பத்துடன் கொண்டாட்டம்', en: 'Big festival gatherings & strong family ties' },
    ],
  },
  {
    key: 'cinema_music_mood',
    ta: 'இசை & சினிமா ரசனை உங்களுக்கு எப்படி?',
    en: 'What is your Tamil music & cinema mood?',
    options: [
      { value: 'melody_classics', ta: '90s மெலடிகள் & மணிரத்னம் திரைப்படங்கள்', en: '90s melodies & Mani Ratnam classics' },
      { value: 'indie_new_wave', ta: 'புதிய தமிழ் சினிமா & இண்டி இசை', en: 'Contemporary Tamil indie cinema & concerts' },
      { value: 'all_round_fan', ta: 'கதை நன்றாக இருந்தால் எதுவும் பிடிக்கும்', en: 'Good storytelling across every era' },
    ],
  },
  {
    key: 'financial_values',
    ta: 'எதிர்காலத் திட்டமிடல் பற்றி உங்கள் அணுகுமுறை?',
    en: 'How do you approach future & financial planning?',
    options: [
      { value: 'steady_saver', ta: 'நிலையான சேமிப்பும் பாதுகாப்பான திட்டமும்', en: 'Steady saving and long-term security' },
      { value: 'experience_balanced', ta: 'சேமிப்போடு பயண அனுபவங்களுக்கும் முக்கியத்துவம்', en: 'Balanced saving and investing in experiences' },
      { value: 'team_decisions', ta: 'இருவரும் சேர்ந்து வெளிப்படையாகத் திட்டமிடுதல்', en: 'Transparent team planning together' },
    ],
  },
  {
    key: 'first_date_vibe',
    ta: 'முதல் சந்திப்பு எப்படி இருந்தால் பிடிக்கும்?',
    en: 'What feels most comfortable for a first meeting?',
    options: [
      { value: 'filter_coffee_cafe', ta: 'அமைதியான காபி கடை & நிதானமான பேச்சு', en: 'A quiet filter coffee cafe & unhurried talk' },
      { value: 'bookstore_gallery', ta: 'புத்தகக் கடை அல்லது கலைக்கூட உலா', en: 'A bookstore or art gallery stroll' },
      { value: 'virtual_coffee_first', ta: 'முதலில் Virtual Coffee Connect வீடியோ/குரல் உரையாடல்', en: 'A relaxed Virtual Coffee Connect first' },
    ],
  },
];

export const SAFE_COFFEE_SPOTS: Record<string, string[]> = {
  Chennai: ['Amethyst Courtyard, Royapettah', 'Writer’s Cafe, Gopalapuram', 'Kumbakonam Degree Coffee, Besant Nagar'],
  Coimbatore: ['Thennai Garden Cafe, RS Puram', 'French Door Courtyard, Race Course', 'Kovai Filter Coffee House'],
  Madurai: ['Heritage Book & Brew, KK Nagar', 'Banyan Courtyard Cafe, Anna Nagar'],
  Trichy: ['Cauvery Roastery Cafe, Thillai Nagar', 'Book & Bean Lounge, Cantonment'],
  Bengaluru: ['Third Wave Courtyard, Indiranagar', 'MTR & Lalbagh Morning Walk'],
  Default: ['Public Daytime Filter Coffee Cafe', 'Independent Bookstore Cafe', 'Virtual Video Coffee Connect (20 min)'],
};

export const FESTIVAL_PROMPTS = [
  { ta: 'என் பொங்கல் காலை எப்படி தொடங்கும்...', en: 'My Pongal morning always starts with...' },
  { ta: 'மார்கழி இசையும் சூடான காபியும்...', en: 'Margazhi sabha music & steaming filter coffee...' },
  { ta: 'தீபாவளிக்கு என் விருப்பமான பலகாரம்...', en: 'My non-negotiable Deepavali sweet is...' },
  { ta: 'கார்த்திகை தீபம் மாலை நேர நினைவு...', en: 'My favorite Karthigai Deepam evening memory...' },
];

export const TANGLISH_MAP: Record<string, string> = {
  vanakkam: 'வணக்கம்',
  anbu: 'அன்பு',
  eppadi: 'எப்படி',
  irukkinga: 'இருக்கீங்க',
  irukka: 'இருக்க',
  nalla: 'நல்லா',
  irukken: 'இருக்கேன்',
  nanri: 'நன்றி',
  romba: 'ரொம்ப',
  magizhchi: 'மகிழ்ச்சி',
  kaapi: 'காபி',
  coffee: 'காபி',
  chennai: 'சென்னை',
  madurai: 'மதுரை',
  coimbatore: 'கோவை',
  kovai: 'கோவை',
  trichy: 'திருச்சி',
  salem: 'சேலம்',
  manasu: 'மனசு',
  kadhal: 'காதல்',
  paadal: 'பாடல்',
  padam: 'படம்',
  saptacha: 'சாப்டாச்சா',
  saaptingala: 'சாப்டீங்களா',
  enna: 'என்ன',
  pandringa: 'பண்றீங்க',
  ungalukku: 'உங்களுக்கு',
  pidicha: 'பிடிச்ச',
  pidikkum: 'பிடிக்கும்',
  vaanga: 'வாங்க',
  pesalam: 'பேசலாம்',
  sandhippom: 'சந்திப்போம்',
  kaalai: 'காலை',
  maalai: 'மாலை',
  vazhthukkal: 'வாழ்த்துக்கள்',
  pongal: 'பொங்கல்',
  deepavali: 'தீபாவளி',
  mazhai: 'மழை',
  isai: 'இசை',
  puthagam: 'புத்தகம்',
  kadal: 'கடல்',
  sirippu: 'சிரிப்பு',
  nambikkai: 'நம்பிக்கை',
  thozhamai: 'தோழமை',
};

export function transliterateTanglish(input: string): string {
  return input
    .split(/(\s+)/)
    .map((token) => {
      const clean = token.toLowerCase().replace(/[^a-z]/g, '');
      const mapped = TANGLISH_MAP[clean];
      if (!mapped) return token;
      const punctuation = token.replace(/[a-zA-Z]/g, '');
      return mapped + punctuation;
    })
    .join('');
}

export const TAMIL_QUICK_PHRASES = [
  { ta: 'வணக்கம்! எப்படி இருக்கீங்க?', en: 'Hello! How are you?' },
  { ta: 'ஃபில்டர் காபி சந்திப்புக்கு வரலாமா? ☕', en: 'Up for a filter coffee connect?' },
  { ta: 'உங்க புரொஃபைல் ரொம்ப பிடிச்சிருந்தது!', en: 'Really liked your profile!' },
  { ta: 'இளையராஜா vs ஏ.ஆர்.ஆர் — உங்க ஃபேவரைட் பாடல் எது?', en: 'Ilaiyaraaja vs ARR — favorite song?' },
];

export const DEFAULT_PRICING_CONFIG = {
  free: {
    name: 'ANBU Free',
    nameTa: 'அன்பு இலவசம்',
    monthlyInr: 0,
    annualInr: 0,
    dailyLikes: 10,
    superSparksPerWeek: 0,
  },
  plus: {
    name: 'ANBU Plus',
    nameTa: 'அன்பு பிளஸ்',
    monthlyInr: 199,
    annualInr: 1799,
    dailyLikes: 100,
    superSparksPerWeek: 5,
  },
  gold: {
    name: 'ANBU Gold',
    nameTa: 'அன்பு கோல்ட்',
    monthlyInr: 399,
    annualInr: 3499,
    dailyLikes: 200,
    superSparksPerWeek: 10,
  },
};
