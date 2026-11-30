import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  users,
  profiles,
  profilePhotos,
  interests,
  profileInterests,
  personalityAnswers,
  moments,
  appSettings,
  likes,
  matches,
  messages,
  subscriptions,
  privacySettings,
  preferences,
  userConsents,
} from './schema.ts';
import {
  ASSET_IMAGES,
  INTEREST_CATALOG,
  DEFAULT_PRICING_CONFIG,
} from '../lib/constants.ts';
import { DEFAULT_ANBU_WEIGHTS } from '../lib/anbuMatch.ts';

let seedPromise: Promise<void> | null = null;

const DEMO_MEMBERS = [
  {
    uid: 'demo_kavya_chennai',
    email: 'demo.kavya@anbu.local',
    dob: '1999-05-14',
    isVerified: true,
    displayName: 'Kavya Subramanian',
    genderIdentity: 'Woman',
    showGenderIdentity: true,
    datingPreferences: ['Men', 'Everyone'],
    connectionPurposes: ['friendship', 'dating', 'serious'],
    city: 'Chennai',
    state: 'Tamil Nadu',
    approxRegion: 'Tamil Nadu',
    approxDistanceKm: 8,
    preferredLanguage: 'Tamil',
    preferredLanguages: ['Tamil', 'English'],
    preferredStates: ['Tamil Nadu', 'Puducherry', 'Karnataka'],
    crossStateMatching: true,
    tamilProficiency: 'Native / Fluent (தாய்மொழி)',
    nativeDistrict: 'Thanjavur',
    education: 'M.Des, IIT Madras',
    profession: 'Product Designer',
    relationshipIntention: 'Meaningful Relationship',
    lifestyle: {
      diet: 'Vegetarian',
      smoking: 'Non-smoker',
      drinking: 'Never',
      fitness: 'Morning Yoga & Beach Walks',
      familyValues: 'Close-knit & Modern',
    },
    communicationStyle: 'Thoughtful & Warm',
    culturalPreferences: {
      festivals: ['Pongal', 'Margazhi Music Season', 'Karthigai Deepam'],
      tamilCinema: 'Mani Ratnam & Vetri Maaran films',
      musicTaste: 'Ilaiyaraaja 90s melodies & Indie Tamil',
      foodLover: 'Mylapore filter coffee & crispy ven pongal',
    },
    bio: 'Designing calm digital spaces by day, hunting hidden Tamil bookstores in Mylapore by weekend. Looking for someone who loves long conversations over brass tumbler filter coffee and believes kindness is the best romance.',
    voiceTranscript:
      'Vanakkam! I am Kavya from Chennai. My ideal Sunday starts with fresh filter coffee, an old Ilaiyaraaja melody, and a slow walk near Besant Nagar beach.',
    festivalPrompt: 'என் பொங்கல் காலை அம்மா செய்யும் சர்க்கரைப் பொங்கலும் மார்கழி கோலமும் இல்லாமல் தொடங்காது.',
    playlistUrl: 'https://open.spotify.com/playlist/anbu-chennai-melodies',
    photo: ASSET_IMAGES.kavya,
    interestSlugs: ['filter-coffee', 'tamil-literature', 'ilayaraja-arr', 'beach-walks', 'local-arts', 'family-values'],
    answers: {
      lifestyle_pace: ['calm_cozy', 'Calm home, filter coffee & quiet weekends'],
      love_priority: ['emotional_safety', 'Emotional safety and steady trust'],
      partner_expectation: ['kindness_respect', 'Kindness, respect, and emotional maturity'],
      conflict_resolution: ['talk_immediately', 'Talk it through calmly right away'],
      ideal_sunday: ['morning_coffee_music', 'Morning Ilaiyaraaja playlist & crispy dosai'],
      love_language: ['quality_time', 'Undivided quality time together'],
      family_involvement: ['close_respectful', 'Close-knit warmth with healthy boundaries'],
      cinema_music_mood: ['melody_classics', '90s melodies & Mani Ratnam classics'],
      financial_values: ['experience_balanced', 'Balanced saving and investing in experiences'],
      first_date_vibe: ['filter_coffee_cafe', 'A quiet filter coffee cafe & unhurried talk'],
    } as Record<string, [string, string]>,
    moment: {
      category: 'Filter Coffee',
      promptTa: 'மழை மாலை & காபி',
      promptEn: 'Rainy evening & coffee',
      caption: 'Found a quiet corner bookstore in Alwarpet with steaming degree coffee and Kalki’s Ponniyin Selvan.',
      imageUrl: ASSET_IMAGES.welcomeHero,
    },
  },
  {
    uid: 'demo_arjun_coimbatore',
    email: 'demo.arjun@anbu.local',
    dob: '1997-11-22',
    isVerified: true,
    displayName: 'Arjun Karthikeyan',
    genderIdentity: 'Man',
    showGenderIdentity: true,
    datingPreferences: ['Women', 'Everyone'],
    connectionPurposes: ['dating', 'serious', 'partner'],
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    approxRegion: 'Tamil Nadu',
    approxDistanceKm: 24,
    preferredLanguage: 'Tamil',
    preferredLanguages: ['Tamil', 'English'],
    preferredStates: ['Tamil Nadu', 'Kerala', 'Karnataka'],
    crossStateMatching: true,
    tamilProficiency: 'Native / Fluent (தாய்மொழி)',
    nativeDistrict: 'Coimbatore',
    education: 'B.E. Mechanical, PSG Tech',
    profession: 'Clean-Tech Founder',
    relationshipIntention: 'Marriage-Minded',
    lifestyle: {
      diet: 'Eggetarian',
      smoking: 'Non-smoker',
      drinking: 'Occasionally',
      fitness: 'Valparai Cycling & Trekking',
      familyValues: 'Warm & Respectful',
    },
    communicationStyle: 'Playful Tanglish Banter',
    culturalPreferences: {
      festivals: ['Pongal', 'Deepavali'],
      tamilCinema: '90s comedies & thoughtful dramas',
      musicTaste: 'A.R. Rahman acoustics & Carnatic fusion',
      foodLover: 'Kovai arisi paruppu sadham & filter kaapi',
    },
    bio: 'Kongu Tamil hospitality meets weekend Western Ghats drives. Building sustainable agri-tech in Coimbatore and looking for a grounded partner to share laughs, family festivals, and honest conversations.',
    voiceTranscript:
      'Vanakkam! Naan Arjun, Kovai-la irundhu. Weekend aana Valparai drive illa oru nalla garden cafe-la filter coffee dhaan en stress buster.',
    festivalPrompt: 'பொங்கல் அன்று ஊரில் குடும்பத்தோடு சேர்ந்து சமைப்பதும் மாலை இசையும் தான் மிகப் பெரிய சந்தோஷம்.',
    playlistUrl: 'https://open.spotify.com/playlist/anbu-kovai-drives',
    photo: ASSET_IMAGES.arjun,
    interestSlugs: ['road-trips', 'filter-coffee', 'entrepreneurship', 'family-values', 'tamil-cinema', 'ilayaraja-arr'],
    answers: {
      lifestyle_pace: ['balanced_social', 'Balanced family time, friends & short trips'],
      love_priority: ['shared_laughter', 'Friendship, humor, and everyday joy'],
      partner_expectation: ['shared_roots', 'Rooted warmth paired with modern outlook'],
      conflict_resolution: ['cool_then_talk', 'Take a short breather, then discuss with care'],
      ideal_sunday: ['long_drive', 'A scenic coastal or hill-station drive'],
      love_language: ['acts_of_care', 'Thoughtful small acts of everyday care'],
      family_involvement: ['close_respectful', 'Close-knit warmth with healthy boundaries'],
      cinema_music_mood: ['all_round_fan', 'Good storytelling across every era'],
      financial_values: ['team_decisions', 'Transparent team planning together'],
      first_date_vibe: ['filter_coffee_cafe', 'A quiet filter coffee cafe & unhurried talk'],
    } as Record<string, [string, string]>,
    moment: {
      category: 'Travel',
      promptTa: 'மலைப்பாதை காலை பயணம்',
      promptEn: 'Western Ghats morning ride',
      caption: '6 AM mist near Pollachi coconut groves followed by hot idli and chutney. Nothing beats Kongu mornings.',
      imageUrl: ASSET_IMAGES.arjun,
    },
  },
  {
    uid: 'demo_divya_chennai',
    email: 'demo.divya@anbu.local',
    dob: '2000-08-03',
    isVerified: true,
    displayName: 'Divya Natarajan',
    genderIdentity: 'Woman',
    showGenderIdentity: true,
    datingPreferences: ['Men', 'Everyone'],
    connectionPurposes: ['friendship', 'dating', 'casual', 'social'],
    city: 'Chennai',
    state: 'Tamil Nadu',
    approxRegion: 'Tamil Nadu',
    approxDistanceKm: 14,
    preferredLanguage: 'Tamil',
    preferredLanguages: ['Tamil', 'English'],
    preferredStates: ['Tamil Nadu', 'Karnataka'],
    crossStateMatching: true,
    tamilProficiency: 'Bilingual (Tamil + English)',
    nativeDistrict: 'Madurai',
    education: 'M.Sc Data Science',
    profession: 'AI & Healthcare Researcher',
    relationshipIntention: 'Serious Dating',
    lifestyle: {
      diet: 'Non-Vegetarian',
      smoking: 'Non-smoker',
      drinking: 'Socially',
      fitness: 'Running & Classical Dance',
      familyValues: 'Independent & Warm',
    },
    communicationStyle: 'Voice Notes & Evening Calls',
    culturalPreferences: {
      festivals: ['Chithirai Thiruvizha', 'Deepavali', 'Pongal'],
      tamilCinema: 'New-wave Tamil cinema & short films',
      musicTaste: 'Pradeep Kumar, A.R. Rahman & Indie Tamil',
      foodLover: 'Madurai jigarthanda & bun parotta',
    },
    bio: 'Madurai roots, Chennai sea breeze. I geek out on healthcare AI during the week and perform Bharatanatyam or chase sunset skies on weekends. Bonus points if you can trade Tanglish memes and deep book recommendations.',
    voiceTranscript:
      'Hi! I am Divya. Born in Madurai, living in Chennai now. If you love Pradeep Kumar songs during rainy evenings, we already have plenty to talk about.',
    festivalPrompt: 'மதுரை சித்திரைத் திருவிழா நினைவுகளும் மாலை மல்லிகை வாசமும் எப்போதும் மனசில் இருக்கும்.',
    playlistUrl: 'https://open.spotify.com/playlist/anbu-marina-sunset',
    photo: ASSET_IMAGES.divya,
    interestSlugs: ['beach-walks', 'tamil-cinema', 'carnatic-indie', 'traditional-food', 'modern-lifestyle', 'photography'],
    answers: {
      lifestyle_pace: ['balanced_social', 'Balanced family time, friends & short trips'],
      love_priority: ['mutual_growth', 'Supporting each other’s dreams and growth'],
      partner_expectation: ['honest_talk', 'Open, honest communication without games'],
      conflict_resolution: ['listen_first', 'Listen to their perspective deeply first'],
      ideal_sunday: ['morning_coffee_music', 'Morning Ilaiyaraaja playlist & crispy dosai'],
      love_language: ['warm_words', 'Warm words, notes, and encouragement'],
      family_involvement: ['independent_warm', 'Independent couple life with joyful family visits'],
      cinema_music_mood: ['indie_new_wave', 'Contemporary Tamil indie cinema & concerts'],
      financial_values: ['experience_balanced', 'Balanced saving and investing in experiences'],
      first_date_vibe: ['virtual_coffee_first', 'A relaxed Virtual Coffee Connect first'],
    } as Record<string, [string, string]>,
    moment: {
      category: 'Tamil Cinema',
      promptTa: 'கடற்கரை மாலைப் பொழுது',
      promptEn: 'Coastal golden hour',
      caption: 'Marina breeze + Pradeep Kumar playlist in my ears. Tell me the Tamil movie scene you can rewatch anytime!',
      imageUrl: ASSET_IMAGES.divya,
    },
  },
  {
    uid: 'demo_karthik_madurai',
    email: 'demo.karthik@anbu.local',
    dob: '1996-03-19',
    isVerified: true,
    displayName: 'Karthik Sundaram',
    genderIdentity: 'Man',
    showGenderIdentity: true,
    datingPreferences: ['Women', 'Everyone'],
    connectionPurposes: ['serious', 'partner', 'friendship'],
    city: 'Madurai',
    state: 'Tamil Nadu',
    approxRegion: 'Tamil Nadu',
    approxDistanceKm: 42,
    preferredLanguage: 'Tamil',
    preferredLanguages: ['Tamil', 'English'],
    preferredStates: ['Tamil Nadu'],
    crossStateMatching: true,
    tamilProficiency: 'Native / Fluent (தாய்மொழி)',
    nativeDistrict: 'Madurai',
    education: 'M.Arch, Anna University',
    profession: 'Heritage & Sustainable Architect',
    relationshipIntention: 'Meaningful Relationship',
    lifestyle: {
      diet: 'Vegetarian',
      smoking: 'Non-smoker',
      drinking: 'Never',
      fitness: 'Swimming & Morning Walks',
      familyValues: 'Close-knit & Warm',
    },
    communicationStyle: 'Deep Late-Night Conversations',
    culturalPreferences: {
      festivals: ['Pongal', 'Karthigai Deepam', 'Chithirai Festival'],
      tamilCinema: 'Bala, Mani Ratnam & Tamil documentaries',
      musicTaste: 'Ilaiyaraaja & Carnatic Violin',
      foodLover: 'Chettinad kavuni arisi & Madurai idli',
    },
    bio: 'Restoring courtyards and designing breathable modern Tamil homes. I read Bharathiyar, cook a surprisingly solid sambar, and value calm, emotionally honest partnerships.',
    voiceTranscript:
      'Vanakkam! Naan Karthik, architect from Madurai. Old courtyard houses, Tamil poetry, and genuine human stories inspire everything I do.',
    festivalPrompt: 'கார்த்திகை தீபம் அன்று முற்றத்தில் ஏற்றும் அகல் விளக்குகள் தான் என் விருப்பமான காட்சி.',
    playlistUrl: 'https://open.spotify.com/playlist/anbu-madurai-courtyard',
    photo: ASSET_IMAGES.karthik,
    interestSlugs: ['tamil-literature', 'local-arts', 'festivals', 'traditional-food', 'photography', 'family-values'],
    answers: {
      lifestyle_pace: ['calm_cozy', 'Calm home, filter coffee & quiet weekends'],
      love_priority: ['emotional_safety', 'Emotional safety and steady trust'],
      partner_expectation: ['kindness_respect', 'Kindness, respect, and emotional maturity'],
      conflict_resolution: ['talk_immediately', 'Talk it through calmly right away'],
      ideal_sunday: ['family_lunch', 'Family lunch and a slow sunset walk'],
      love_language: ['acts_of_care', 'Thoughtful small acts of everyday care'],
      family_involvement: ['traditional_together', 'Big festival gatherings & strong family ties'],
      cinema_music_mood: ['melody_classics', '90s melodies & Mani Ratnam classics'],
      financial_values: ['steady_saver', 'Steady saving and long-term security'],
      first_date_vibe: ['bookstore_gallery', 'A bookstore or art gallery stroll'],
    } as Record<string, [string, string]>,
    moment: {
      category: 'Books & Poetry',
      promptTa: 'பாரதியார் வரிகள்',
      promptEn: 'Favourite Tamil verse',
      caption: 'Restoring a 100-year-old Athangudi tile courtyard this week. What Tamil book changed your perspective?',
      imageUrl: ASSET_IMAGES.karthik,
    },
  },
  {
    uid: 'demo_meera_pondicherry',
    email: 'demo.meera@anbu.local',
    dob: '1998-09-28',
    isVerified: true,
    displayName: 'Meera Venkat',
    genderIdentity: 'Woman',
    showGenderIdentity: true,
    datingPreferences: ['Men', 'Everyone'],
    connectionPurposes: ['friendship', 'serious', 'partner', 'social'],
    city: 'Pondicherry',
    state: 'Puducherry',
    approxRegion: 'Tamil Nadu & Puducherry',
    approxDistanceKm: 65,
    preferredLanguage: 'Tamil',
    preferredLanguages: ['Tamil', 'English'],
    preferredStates: ['Puducherry', 'Tamil Nadu'],
    crossStateMatching: true,
    tamilProficiency: 'Native / Fluent (தாய்மொழி)',
    nativeDistrict: 'Trichy',
    education: 'MA Curatorial Studies',
    profession: 'Art Curator & Ceramicist',
    relationshipIntention: 'Marriage-Minded',
    lifestyle: {
      diet: 'Vegetarian',
      smoking: 'Non-smoker',
      drinking: 'Never',
      fitness: 'Cycling & Yoga',
      familyValues: 'Warm & Creative',
    },
    communicationStyle: 'Thoughtful & Warm',
    culturalPreferences: {
      festivals: ['Margazhi Season', 'Pongal', 'Navaratri'],
      tamilCinema: 'Classic & contemporary poetic storytelling',
      musicTaste: 'Carnatic vocals, Ilaiyaraaja & acoustic guitar',
      foodLover: 'Traditional Tanjore thali & artisan coffee',
    },
    bio: 'Curating contemporary South Indian art in White Town, Pondicherry, with deep Trichy family roots. Hoping to meet someone warm, curious, and ready to build a peaceful life filled with art, travel, and laughter.',
    voiceTranscript:
      'Vanakkam! I am Meera. Cycling past bougainvillea lanes in Pondicherry with Tamil melodies playing is my favorite part of the day.',
    festivalPrompt: 'மார்கழி மாதக் காலையில் இசையும் கோலமும் போடுவது மனசுக்கு மிக அமைதி தரும்.',
    playlistUrl: 'https://open.spotify.com/playlist/anbu-pondy-courtyard',
    photo: ASSET_IMAGES.meera,
    interestSlugs: ['local-arts', 'carnatic-indie', 'festivals', 'filter-coffee', 'road-trips', 'tamil-literature'],
    answers: {
      lifestyle_pace: ['calm_cozy', 'Calm home, filter coffee & quiet weekends'],
      love_priority: ['emotional_safety', 'Emotional safety and steady trust'],
      partner_expectation: ['shared_roots', 'Rooted warmth paired with modern outlook'],
      conflict_resolution: ['cool_then_talk', 'Take a short breather, then discuss with care'],
      ideal_sunday: ['morning_coffee_music', 'Morning Ilaiyaraaja playlist & crispy dosai'],
      love_language: ['quality_time', 'Undivided quality time together'],
      family_involvement: ['close_respectful', 'Close-knit warmth with healthy boundaries'],
      cinema_music_mood: ['melody_classics', '90s melodies & Mani Ratnam classics'],
      financial_values: ['team_decisions', 'Transparent team planning together'],
      first_date_vibe: ['bookstore_gallery', 'A bookstore or art gallery stroll'],
    } as Record<string, [string, string]>,
    moment: {
      category: 'Music',
      promptTa: 'மார்கழி இசை & கலை',
      promptEn: 'Art & Margazhi mornings',
      caption: 'Opening our winter craft showcase in Pondicherry! Drop your go-to peaceful Tamil song below.',
      imageUrl: ASSET_IMAGES.meera,
    },
  },
  {
    uid: 'demo_ananya_kochi',
    email: 'demo.ananya@anbu.local',
    dob: '1999-10-12',
    isVerified: true,
    displayName: 'Ananya Menon',
    genderIdentity: 'Woman',
    showGenderIdentity: true,
    datingPreferences: ['Men', 'Everyone'],
    connectionPurposes: ['friendship', 'dating', 'social'],
    city: 'Kochi',
    state: 'Kerala',
    approxRegion: 'Kerala',
    approxDistanceKm: 180,
    preferredLanguage: 'Malayalam',
    preferredLanguages: ['Malayalam', 'Tamil', 'English'],
    preferredStates: ['Kerala', 'Tamil Nadu'],
    crossStateMatching: true,
    tamilProficiency: 'Multilingual India (English + Regional)',
    nativeDistrict: 'Ernakulam',
    education: 'M.A. Film & Media, CUSAT',
    profession: 'Documentary Producer',
    relationshipIntention: 'Friendship First',
    lifestyle: {
      diet: 'Non-Vegetarian',
      smoking: 'Non-smoker',
      drinking: 'Socially',
      fitness: 'Fort Kochi Cycling & Kayaking',
      familyValues: 'Warm & Modern',
    },
    communicationStyle: 'Thoughtful & Warm',
    culturalPreferences: {
      festivals: ['Onam', 'Vishu', 'Pongal'],
      tamilCinema: 'Malayalam & Tamil indie storytelling',
      musicTaste: 'A.R. Rahman, Sushin Shyam & Indie acoustics',
      foodLover: 'Malabar sulaimani tea & filter coffee',
    },
    bio: 'Storyteller based in Fort Kochi who loves monsoon cafe conversations, indie cinema across Kerala and Tamil Nadu, and meeting kind people for genuine friendship and meaningful dating.',
    voiceTranscript:
      'Namaskaram & Vanakkam! I am Ananya from Kochi. Always happy to swap film recommendations and discover cozy coffee spots.',
    festivalPrompt: 'Onam sadya with friends and rainy evening coastal drives are my happiest rituals.',
    playlistUrl: 'https://open.spotify.com/playlist/anbu-kochi-monsoon',
    photo: ASSET_IMAGES.divya,
    interestSlugs: ['tamil-cinema', 'filter-coffee', 'road-trips', 'photography', 'modern-lifestyle'],
    answers: {
      lifestyle_pace: ['balanced_social', 'Balanced family time, friends & short trips'],
      love_priority: ['shared_laughter', 'Friendship, humor, and everyday joy'],
      partner_expectation: ['honest_talk', 'Open, honest communication without games'],
      first_date_vibe: ['filter_coffee_cafe', 'A quiet filter coffee cafe & unhurried talk'],
    } as Record<string, [string, string]>,
    moment: {
      category: 'Travel',
      promptTa: 'கொச்சி மாலை மழை',
      promptEn: 'Kochi monsoon cafes',
      caption: 'Monsoon rain over Fort Kochi harbor with hot sulaimani and indie playlists. Hello from Kerala!',
      imageUrl: ASSET_IMAGES.welcomeHero,
    },
  },
  {
    uid: 'demo_rohan_vijayawada',
    email: 'demo.rohan@anbu.local',
    dob: '1997-04-08',
    isVerified: true,
    displayName: 'Rohan Reddy',
    genderIdentity: 'Man',
    showGenderIdentity: true,
    datingPreferences: ['Women', 'Everyone'],
    connectionPurposes: ['serious', 'partner'],
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    approxRegion: 'Andhra Pradesh',
    approxDistanceKm: 210,
    preferredLanguage: 'Telugu',
    preferredLanguages: ['Telugu', 'Tamil', 'English'],
    preferredStates: ['Andhra Pradesh', 'Telangana', 'Tamil Nadu'],
    crossStateMatching: true,
    tamilProficiency: 'Multilingual India (English + Regional)',
    nativeDistrict: 'Krishna',
    education: 'B.Tech, NIT Warangal',
    profession: 'Staff Product Engineer',
    relationshipIntention: 'Marriage-Minded',
    lifestyle: {
      diet: 'Vegetarian',
      smoking: 'Non-smoker',
      drinking: 'Never',
      fitness: 'Badminton & Morning Runs',
      familyValues: 'Close-knit & Respectful',
    },
    communicationStyle: 'Direct, Calm & Honest',
    culturalPreferences: {
      festivals: ['Sankranti', 'Ugadi', 'Deepavali'],
      tamilCinema: 'Telugu & Tamil classic dramas',
      musicTaste: 'Ilaiyaraaja, M.M. Keeravani & A.R. Rahman',
      foodLover: 'Andhra pesarattu & piping hot filter coffee',
    },
    bio: 'Grounded engineer splitting time between Vijayawada and Hyderabad. Looking for a warm, sincere serious relationship that grows naturally into a lifelong partnership.',
    voiceTranscript:
      'Namaskaram! I am Rohan from Andhra Pradesh. Value calm conversations, family warmth, and building a joyful life together.',
    festivalPrompt: 'Sankranti mornings with family and classic Ilaiyaraaja melodies never get old.',
    playlistUrl: 'https://open.spotify.com/playlist/anbu-andhra-classics',
    photo: ASSET_IMAGES.arjun,
    interestSlugs: ['family-values', 'ilayaraja-arr', 'filter-coffee', 'entrepreneurship', 'road-trips'],
    answers: {
      lifestyle_pace: ['calm_cozy', 'Calm home, filter coffee & quiet weekends'],
      love_priority: ['emotional_safety', 'Emotional safety and steady trust'],
      partner_expectation: ['kindness_respect', 'Kindness, respect, and emotional maturity'],
      family_involvement: ['close_respectful', 'Close-knit warmth with healthy boundaries'],
    } as Record<string, [string, string]>,
    moment: {
      category: 'Filter Coffee',
      promptTa: 'காலை காபி & இசை',
      promptEn: 'Morning filter coffee',
      caption: 'Early badminton match followed by crisp pesarattu and strong South Indian coffee.',
      imageUrl: ASSET_IMAGES.arjun,
    },
  },
  {
    uid: 'demo_sneha_hyderabad',
    email: 'demo.sneha@anbu.local',
    dob: '1998-07-21',
    isVerified: true,
    displayName: 'Sneha Rao',
    genderIdentity: 'Woman',
    showGenderIdentity: true,
    datingPreferences: ['Men', 'Everyone'],
    connectionPurposes: ['serious', 'partner', 'dating'],
    city: 'Hyderabad',
    state: 'Telangana',
    approxRegion: 'Telangana',
    approxDistanceKm: 240,
    preferredLanguage: 'Telugu',
    preferredLanguages: ['Telugu', 'Tamil', 'English'],
    preferredStates: ['Telangana', 'Andhra Pradesh', 'Tamil Nadu'],
    crossStateMatching: true,
    tamilProficiency: 'Multilingual India (English + Regional)',
    nativeDistrict: 'Hyderabad',
    education: 'MBA, ISB Hyderabad',
    profession: 'Sustainability Strategist',
    relationshipIntention: 'Serious Dating',
    lifestyle: {
      diet: 'Vegetarian',
      smoking: 'Non-smoker',
      drinking: 'Never',
      fitness: 'Pilates & Trail Walks',
      familyValues: 'Close-knit & Modern',
    },
    communicationStyle: 'Thoughtful & Warm',
    culturalPreferences: {
      festivals: ['Ugadi', 'Deepavali', 'Sankranti'],
      tamilCinema: 'Mani Ratnam & contemporary South Indian cinema',
      musicTaste: 'Carnatic fusion & acoustic melodies',
      foodLover: 'Jubilee Hills artisan coffee & home-cooked meals',
    },
    bio: 'Working on climate impact in Hyderabad, originally from a bilingual Telugu-Tamil household. Hoping to meet a thoughtful partner who values honesty, curiosity, and shared laughter.',
    voiceTranscript:
      'Hello! I am Sneha from Hyderabad. Looking forward to unhurried conversations and meaningful connections across South India.',
    festivalPrompt: 'Ugadi pachadi and deep family conversations around the dining table.',
    playlistUrl: 'https://open.spotify.com/playlist/anbu-hyderabad-evening',
    photo: ASSET_IMAGES.meera,
    interestSlugs: ['family-values', 'filter-coffee', 'local-arts', 'modern-lifestyle', 'road-trips'],
    answers: {
      lifestyle_pace: ['balanced_social', 'Balanced family time, friends & short trips'],
      love_priority: ['emotional_safety', 'Emotional safety and steady trust'],
      partner_expectation: ['kindness_respect', 'Kindness, respect, and emotional maturity'],
      first_date_vibe: ['filter_coffee_cafe', 'A quiet filter coffee cafe & unhurried talk'],
    } as Record<string, [string, string]>,
    moment: {
      category: 'Music',
      promptTa: 'மாலை இசை',
      promptEn: 'Evening melodies',
      caption: 'Golden hour at KBR Park with acoustic Carnatic fusion playing in the background.',
      imageUrl: ASSET_IMAGES.meera,
    },
  },
];

async function runSeed() {
  try {
    // 1. Seed Interests Catalog
    for (const item of INTEREST_CATALOG) {
      await db
        .insert(interests)
        .values({
          slug: item.slug,
          labelEn: item.labelEn,
          labelTa: item.labelTa,
          category: item.category,
        })
        .onConflictDoNothing({ target: interests.slug });
    }

    const allInterests = await db.select().from(interests);
    const interestBySlug = new Map(allInterests.map((i) => [i.slug, i.id]));

    // 2. Seed Default Configurable App Settings
    await db
      .insert(appSettings)
      .values([
        {
          key: 'anbu_weights',
          valueJson: DEFAULT_ANBU_WEIGHTS as unknown as Record<string, unknown>,
        },
        {
          key: 'pricing_config',
          valueJson: DEFAULT_PRICING_CONFIG as unknown as Record<string, unknown>,
        },
      ])
      .onConflictDoNothing({ target: appSettings.key });

    // 3. Seed Demo Mode Profiles (explicitly marked isDemo = true)
    for (const member of DEMO_MEMBERS) {
      const existing = await db.select().from(users).where(eq(users.uid, member.uid));
      let userId: number;
      if (existing.length > 0) {
        userId = existing[0].id;
        // Backfill newly introduced connection purpose, state & language fields on existing demo profiles
        await db
          .update(profiles)
          .set({
            showGenderIdentity: member.showGenderIdentity,
            datingPreferences: member.datingPreferences,
            connectionPurposes: member.connectionPurposes,
            state: member.state,
            preferredLanguage: member.preferredLanguage,
            motherTongue: member.preferredLanguage,
            languagesSpoken: member.preferredLanguages,
          })
          .where(eq(profiles.userId, userId));
        await db
          .insert(preferences)
          .values({
            userId,
            minAge: 21,
            maxAge: 38,
            maxDistanceKm: 500,
            connectionPurposes: member.connectionPurposes,
            preferredGenders: member.datingPreferences,
            preferredStates: member.preferredStates,
            preferredLanguages: member.preferredLanguages,
            crossStateMatching: member.crossStateMatching,
          })
          .onConflictDoUpdate({
            target: preferences.userId,
            set: {
              connectionPurposes: member.connectionPurposes,
              preferredGenders: member.datingPreferences,
              preferredStates: member.preferredStates,
              preferredLanguages: member.preferredLanguages,
              crossStateMatching: member.crossStateMatching,
            },
          });
      } else {
        const inserted = await db
          .insert(users)
          .values({
            uid: member.uid,
            email: member.email,
            role: 'user',
            dateOfBirth: member.dob,
            isAgeConfirmed: true,
            isVerified: member.isVerified,
            isDemo: true,
            languagePref: 'bilingual',
          })
          .returning();
        userId = inserted[0].id;

        await db.insert(profiles).values({
          userId,
          displayName: member.displayName,
          genderIdentity: member.genderIdentity,
          showGenderIdentity: member.showGenderIdentity,
          datingPreferences: member.datingPreferences,
          connectionPurposes: member.connectionPurposes,
          city: member.city,
          state: member.state,
          approxRegion: member.approxRegion,
          approxDistanceKm: member.approxDistanceKm,
          preferredLanguage: member.preferredLanguage,
          motherTongue: member.preferredLanguage,
          languagesSpoken: member.preferredLanguages,
          tamilProficiency: member.tamilProficiency,
          nativeDistrict: member.nativeDistrict,
          education: member.education,
          profession: member.profession,
          relationshipIntention: member.relationshipIntention,
          lifestyle: member.lifestyle,
          communicationStyle: member.communicationStyle,
          culturalPreferences: member.culturalPreferences,
          bio: member.bio,
          voiceTranscript: member.voiceTranscript,
          voiceConsent: true,
          festivalPrompt: member.festivalPrompt,
          playlistUrl: member.playlistUrl,
          completenessScore: 95,
        });

        await db.insert(profilePhotos).values({
          userId,
          url: member.photo,
          sortOrder: 0,
          isPrimary: true,
          moderationStatus: 'approved',
        });

        await db
          .insert(preferences)
          .values({
            userId,
            minAge: 21,
            maxAge: 38,
            maxDistanceKm: 500,
            connectionPurposes: member.connectionPurposes,
            preferredGenders: member.datingPreferences,
            preferredStates: member.preferredStates,
            preferredLanguages: member.preferredLanguages,
            crossStateMatching: member.crossStateMatching,
          })
          .onConflictDoNothing();
        await db.insert(subscriptions).values({ userId, tier: 'free', status: 'active' }).onConflictDoNothing();
        await db.insert(privacySettings).values({ userId, showOnlineStatus: true }).onConflictDoNothing();
        await db
          .insert(userConsents)
          .values([
            { userId, consentType: 'dpdp_privacy', granted: true },
            { userId, consentType: 'ai_processing', granted: true },
            { userId, consentType: 'voice_display', granted: true },
            { userId, consentType: 'terms_18_plus', granted: true },
          ])
          .onConflictDoNothing();

        for (const slug of member.interestSlugs) {
          const interestId = interestBySlug.get(slug);
          if (interestId) {
            await db.insert(profileInterests).values({ userId, interestId }).onConflictDoNothing();
          }
        }

        for (const [qKey, [val, label]] of Object.entries(member.answers)) {
          await db
            .insert(personalityAnswers)
            .values({ userId, questionKey: qKey, answerValue: val, answerLabel: label })
            .onConflictDoNothing();
        }

        await db.insert(moments).values({
          userId,
          category: member.moment.category,
          promptTa: member.moment.promptTa,
          promptEn: member.moment.promptEn,
          caption: member.moment.caption,
          imageUrl: member.moment.imageUrl,
          likesCount: 14,
        });
      }
    }
  } catch (error) {
    console.error('Demo seed initialization error:', error);
  }
}

export function ensureSeedData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed();
  }
  return seedPromise;
}

export async function ensureDemoInteractionsForUser(userId: number): Promise<void> {
  try {
    const existingMatches = await db.select().from(matches).where(eq(matches.userAId, userId));
    const existingLikesToMe = await db.select().from(likes).where(eq(likes.toUserId, userId));
    if (existingMatches.length > 0 || existingLikesToMe.length > 0) {
      return;
    }

    const demoUsers = await db.select().from(users).where(eq(users.isDemo, true));
    if (demoUsers.length < 3) return;

    const kavya = demoUsers.find((u) => u.uid === 'demo_kavya_chennai') || demoUsers[0];
    const arjun = demoUsers.find((u) => u.uid === 'demo_arjun_coimbatore') || demoUsers[1];
    const meera = demoUsers.find((u) => u.uid === 'demo_meera_pondicherry') || demoUsers[2];

    if (kavya.id === userId) return;

    // Seed 1 mutual demo match so Messages & Coffee Connect can be experienced immediately
    const insertedMatch = await db
      .insert(matches)
      .values({
        userAId: userId,
        userBId: kavya.id,
        compatibilityScore: 91,
        compatibilityBreakdown: {
          relationshipIntentions: 96,
          sharedValuesLifestyle: 89,
          interestsHobbies: 92,
          communicationStyle: 94,
          locationDistance: 96,
          languagePreferences: 95,
          mutualInteraction: 88,
        },
        status: 'active',
      })
      .returning();

    if (insertedMatch[0]) {
      await db.insert(messages).values({
        matchId: insertedMatch[0].id,
        senderId: kavya.id,
        content: 'வணக்கம்! (Demo Match) Your AnbuMatch profile really stood out — filter coffee or evening beach walk, which wins?',
        messageType: 'text',
      });
    }

    // Seed 2 incoming demo likes (1 normal + 1 Secret Spark with appreciation note)
    await db
      .insert(likes)
      .values([
        {
          fromUserId: arjun.id,
          toUserId: userId,
          likeType: 'secret_spark',
          appreciationNote: 'Loved your Tamil music & coffee taste — would be wonderful to connect!',
        },
        {
          fromUserId: meera.id,
          toUserId: userId,
          likeType: 'like',
        },
      ])
      .onConflictDoNothing();
  } catch (error) {
    console.error('Demo interaction setup failed:', error);
  }
}
