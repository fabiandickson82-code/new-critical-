import { Timestamp } from 'firebase/firestore';

export type LanguageCode = 'en' | 'sw' | 'fr';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  locale: string;
  greeting: string;
  regionHint: string;
}

export const LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    locale: 'en-TZ',
    greeting: 'Welcome to CRITICAL',
    regionHint: 'East Africa & International',
  },
  {
    code: 'sw',
    label: 'Kiswahili',
    nativeLabel: 'Kiswahili',
    locale: 'sw-TZ',
    greeting: 'Karibu CRITICAL',
    regionHint: 'Tanzania & Afrika Mashariki',
  },
  {
    code: 'fr',
    label: 'French',
    nativeLabel: 'Français',
    locale: 'fr-FR',
    greeting: 'Bienvenue sur CRITICAL',
    regionHint: 'Afrique francophone & Est',
  },
];

export const LOCALE_MAP: Record<LanguageCode, string> = {
  en: 'en-TZ',
  sw: 'sw-TZ',
  fr: 'fr-FR',
};

export type AppErrorCode =
  | 'VALIDATION_POST_LENGTH'
  | 'VALIDATION_VIDEO_TITLE'
  | 'VALIDATION_LISTING_FIELDS'
  | 'VALIDATION_COMMUNITY_FIELDS'
  | 'VALIDATION_MESSAGE_EMPTY'
  | 'VALIDATION_SERVICE_FIELDS'
  | 'AI_EMPTY_RESPONSE'
  | 'AI_KEY_MISSING'
  | 'AI_KEY_INVALID'
  | 'AI_QUOTA_EXCEEDED'
  | 'AI_PROVIDER_ERROR'
  | 'AI_NETWORK_ERROR'
  | 'AI_UNREACHABLE'
  | 'AI_INVALID_MESSAGE'
  | 'AUTH_SIGNIN_FAILED'
  | 'AUTH_SIGNOUT_FAILED'
  | 'AUTH_REQUIRED'
  | 'AUTH_INVALID_TOKEN'
  | 'AUTH_EMAIL_UNVERIFIED'
  | 'AI_RATE_LIMITED'
  | 'PROFILE_SAVE_FAILED'
  | 'PERMISSION_DENIED'
  | 'GENERIC_ERROR';

export interface TranslationDictionary {
  brandName: string;
  tagline: string;
  positioning: string;
  skip: string;
  back: string;
  next: string;
  getStarted: string;
  chooseLanguage: string;
  languageSelectTitle: string;
  languageSelectSubtitle: string;
  onboardingKicker: string;
  onboardingStepLabel: string;
  splashAriaLabel: string;
  navAriaPrimary: string;
  navAriaMobile: string;
  brandHomeAria: string;
  heroImageAlt: string;
  onboardingSlides: {
    title: string;
    description: string;
  }[];
  nav: {
    home: string;
    videos: string;
    market: string;
    chat: string;
    profile: string;
  };
  common: {
    on: string;
    off: string;
    close: string;
    back: string;
    userAvatarAlt: string;
    reducedMotionActive: string;
  };
  ai: {
    buttonLabel: string;
    title: string;
    subtitle: string;
    replyLanguageLabel: string;
    closeAria: string;
    placeholder: string;
    send: string;
    thinking: string;
    quickPrompts: string[];
    errorFallback: string;
    errorKeyMissing: string;
    errorInvalidMessage: string;
    signInRequired: string;
  };
  auth: {
    signIn: string;
    signOut: string;
    signedInAs: string;
    syncNotice: string;
    verifiedRequired: string;
    guestLabel: string;
    signInFailed: string;
    signOutFailed: string;
  };
  home: {
    heroHeadline: string;
    heroSub: string;
    digitalServicesTitle: string;
    digitalServicesNote: string;
    serviceTypes: {
      mobile_money: string;
      utility_bill: string;
      transit_pass: string;
      airtime: string;
    };
    serviceStatuses: {
      pending: string;
      completed: string;
    };
    recipientLabel: string;
    recipientPlaceholder: string;
    amountLabel: string;
    referenceLabel: string;
    referencePlaceholder: string;
    submitService: string;
    serviceSuccess: string;
    communityFeedTitle: string;
    newPostBtn: string;
    postTitlePlaceholder: string;
    postBodyPlaceholder: string;
    postCategory: string;
    publishPost: string;
    emptyFeed: string;
    loadStarterBtn: string;
    loadingFeed: string;
    likeAction: string;
    recentRequests: string;
    noRequests: string;
    categories: {
      all: string;
      community: string;
      innovation: string;
      commerce: string;
      mobility: string;
    };
  };
  videos: {
    title: string;
    subtitle: string;
    uploadBtn: string;
    empty: string;
    loading: string;
    durationLabel: string;
    durationSuffix: string;
    viewsLabel: string;
    watchLabel: string;
    closeVideoAria: string;
    coverPresetLabel: string;
    titlePlaceholder: string;
    cityPlaceholder: string;
    publishVideo: string;
    categories: {
      all: string;
      creators: string;
      tech: string;
      culture: string;
      business: string;
    };
  };
  market: {
    title: string;
    subtitle: string;
    sellBtn: string;
    empty: string;
    loading: string;
    reserveBtn: string;
    reservedLabel: string;
    soldLabel: string;
    availableLabel: string;
    markSoldBtn: string;
    titlePlaceholder: string;
    descPlaceholder: string;
    pricePlaceholder: string;
    cityPlaceholder: string;
    publishListing: string;
    reserveSuccess: string;
    categories: {
      all: string;
      fashion: string;
      food: string;
      electronics: string;
      services: string;
    };
  };
  chat: {
    title: string;
    subtitle: string;
    newCommunityBtn: string;
    communityNamePlaceholder: string;
    communityTopicPlaceholder: string;
    createChannel: string;
    selectPrompt: string;
    backToChannelsAria: string;
    messagePlaceholder: string;
    sendMessage: string;
    emptyCommunities: string;
    emptyMessages: string;
    membersLabel: string;
  };
  profile: {
    title: string;
    accountSection: string;
    preferencesSection: string;
    languageSection: string;
    languageHint: string;
    cityLabel: string;
    bioLabel: string;
    bioPlaceholder: string;
    saveProfile: string;
    savingProfile: string;
    profileSaved: string;
    modeLabel: string;
    lightMode: string;
    darkMode: string;
    autoRotateLabel: string;
    autoRotateHint: string;
    fixedThemeLabel: string;
    activeThemeLabel: string;
    replayOnboarding: string;
    integrationStatusTitle: string;
    integrationItems: string[];
  };
  states: {
    loading: string;
    errorRetry: string;
    signInPrompt: string;
    errorBoundaryTitle: string;
    errorBoundaryReload: string;
    unexpectedError: string;
  };
  errors: Record<AppErrorCode, string>;
}

const en: TranslationDictionary = {
  brandName: 'CRITICAL',
  tagline: 'One App. Endless Possibilities.',
  positioning: 'Built in Tanzania for East Africa and beyond',
  skip: 'Skip',
  back: 'Back',
  next: 'Continue',
  getStarted: 'Enter CRITICAL',
  chooseLanguage: 'Choose your language',
  languageSelectTitle: 'Choose your language',
  languageSelectSubtitle:
    'Select how CRITICAL speaks to you. You can switch between English, Kiswahili, and French at any time without losing your data.',
  onboardingKicker: 'African Super App',
  onboardingStepLabel: 'Step',
  splashAriaLabel: 'CRITICAL Splash Screen',
  navAriaPrimary: 'Primary Navigation',
  navAriaMobile: 'Mobile Bottom Navigation',
  brandHomeAria: 'CRITICAL Home',
  heroImageAlt: 'Dar es Salaam waterfront skyline at golden hour',
  onboardingSlides: [
    {
      title: 'Connect with people',
      description:
        'Follow creators, neighbours, and founders across Dar es Salaam, Arusha, Zanzibar, and Nairobi.',
    },
    {
      title: 'Discover and share videos',
      description:
        'Watch mobile-ready short stories, local tech spotlights, and cultural reels built for fast viewing.',
    },
    {
      title: 'Buy and sell products',
      description:
        'Shop artisan crafts, specialty coffee, electronics, and local services in Tanzanian Shillings.',
    },
    {
      title: 'Chat and build communities',
      description:
        'Join active city channels, coordinate events, and collaborate in real-time community rooms.',
    },
    {
      title: 'Access digital services',
      description:
        'Record mobile money transfers, utility token requests, airtime top-ups, and transit passes in one place.',
    },
    {
      title: 'Use the AI assistant',
      description:
        'Ask CRITICAL AI in English, Kiswahili, or French for pricing, translations, or daily business help.',
    },
  ],
  nav: {
    home: 'Home',
    videos: 'Videos',
    market: 'Market',
    chat: 'Chat',
    profile: 'Profile',
  },
  common: {
    on: 'ON',
    off: 'OFF',
    close: 'Close',
    back: 'Back',
    userAvatarAlt: 'Account profile photo',
    reducedMotionActive: 'Reduced Motion active',
  },
  ai: {
    buttonLabel: 'AI Assistant',
    title: 'CRITICAL AI Assistant',
    subtitle: 'Multilingual assistant for East Africa',
    replyLanguageLabel: 'Reply language',
    closeAria: 'Close AI Assistant',
    placeholder: 'Ask in English, Kiswahili, or French...',
    send: 'Send',
    thinking: 'Thinking...',
    quickPrompts: [
      'Translate "Karibu sokoni" to French and English',
      'How should I price roasted Kilimanjaro coffee for local retail?',
      'Suggest 3 community topics for tech builders in Dar es Salaam',
    ],
    errorFallback: 'Unable to reach CRITICAL AI right now. Please try again in a moment.',
    errorKeyMissing: 'AI Assistant requires GEMINI_API_KEY in Settings > Secrets.',
    errorInvalidMessage: 'Please enter a message between 1 and 2,000 characters.',
    signInRequired: 'Sign in with a verified Google account to chat with CRITICAL AI.',
  },
  auth: {
    signIn: 'Sign in with Google',
    signOut: 'Sign out',
    signedInAs: 'Signed in as',
    syncNotice:
      'Sign in with Google to save your theme, language, posts, listings, and chats to your account.',
    verifiedRequired: 'Verified Google account required to publish.',
    guestLabel: 'Exploring as Guest',
    signInFailed: 'Unable to sign in with Google. Please try again.',
    signOutFailed: 'Unable to sign out right now.',
  },
  home: {
    heroHeadline: 'Everything East Africa moves on, in one place.',
    heroSub:
      'Connect across Tanzania, explore local creators, trade goods, and launch digital services.',
    digitalServicesTitle: 'Digital Services',
    digitalServicesNote:
      'Gateway sandbox — live telco PSP credentials not yet configured; requests save to your account history.',
    serviceTypes: {
      mobile_money: 'Mobile Money',
      utility_bill: 'LUKU / Utilities',
      transit_pass: 'BRT Transit',
      airtime: 'Airtime Top-up',
    },
    serviceStatuses: {
      pending: 'Pending',
      completed: 'Completed',
    },
    recipientLabel: 'Recipient or Meter / Plate',
    recipientPlaceholder: '+255 7XX XXX XXX / 43012948102',
    amountLabel: 'Amount (TZS)',
    referenceLabel: 'Note / Reference',
    referencePlaceholder: 'Dar Studio',
    submitService: 'Record Request',
    serviceSuccess: 'Service request saved to your account.',
    communityFeedTitle: 'Community Feed',
    newPostBtn: 'Share Post',
    postTitlePlaceholder: 'Headline (e.g. Weekend market in Kariakoo)',
    postBodyPlaceholder: 'Share an update, opportunity, or tip with East Africa...',
    postCategory: 'Category',
    publishPost: 'Publish Post',
    emptyFeed: 'No community posts published yet.',
    loadStarterBtn: 'Load East Africa Starter Content',
    loadingFeed: 'Loading live community feed...',
    likeAction: 'Appreciate',
    recentRequests: 'Your Service Activity',
    noRequests: 'No service requests recorded yet.',
    categories: {
      all: 'All',
      community: 'Community',
      innovation: 'Innovation',
      commerce: 'Commerce',
      mobility: 'Mobility',
    },
  },
  videos: {
    title: 'Discover Videos',
    subtitle: 'Stories, craft, and technology across Tanzania and East Africa.',
    uploadBtn: 'Add Video',
    empty: 'No videos available in this category yet.',
    loading: 'Loading videos...',
    durationLabel: 'Duration (seconds)',
    durationSuffix: 'sec',
    viewsLabel: 'views',
    watchLabel: 'Watch Story',
    closeVideoAria: 'Close video',
    coverPresetLabel: 'Cover Preset',
    titlePlaceholder: 'Video title',
    cityPlaceholder: 'City (e.g. Arusha)',
    publishVideo: 'Publish Video',
    categories: {
      all: 'All',
      creators: 'Creators',
      tech: 'Tech',
      culture: 'Culture',
      business: 'Business',
    },
  },
  market: {
    title: 'East Africa Market',
    subtitle: 'Verified local goods and services priced transparently in TZS.',
    sellBtn: 'Sell Item',
    empty: 'No listings found in this category.',
    loading: 'Loading marketplace listings...',
    reserveBtn: 'Reserve Item',
    reservedLabel: 'Reserved',
    soldLabel: 'Sold',
    availableLabel: 'Available',
    markSoldBtn: 'Mark Sold',
    titlePlaceholder: 'Product name',
    descPlaceholder: 'Describe condition, origin, and pickup/delivery options...',
    pricePlaceholder: 'Price in TZS (e.g. 45000)',
    cityPlaceholder: 'City (e.g. Dar es Salaam)',
    publishListing: 'Publish Listing',
    reserveSuccess: 'Listing reserved.',
    categories: {
      all: 'All',
      fashion: 'Fashion & Craft',
      food: 'Coffee & Spices',
      electronics: 'Solar & Tech',
      services: 'Services',
    },
  },
  chat: {
    title: 'Communities & Chat',
    subtitle: 'Real-time channels for builders, traders, and neighbourhoods.',
    newCommunityBtn: 'New Channel',
    communityNamePlaceholder: 'Channel name (e.g. Dar Founders)',
    communityTopicPlaceholder: 'Topic or focus',
    createChannel: 'Create Channel',
    selectPrompt: 'Select a community channel to start chatting.',
    backToChannelsAria: 'Back to channels',
    messagePlaceholder: 'Write a message to this community...',
    sendMessage: 'Send',
    emptyCommunities: 'No community channels created yet.',
    emptyMessages: 'No messages yet. Start the conversation.',
    membersLabel: 'members',
  },
  profile: {
    title: 'Profile & Settings',
    accountSection: 'Account',
    preferencesSection: 'Theme & Appearance',
    languageSection: 'Language Settings',
    languageHint:
      'Changes apply immediately across the app. Signed-in preferences sync to your account.',
    cityLabel: 'Primary City',
    bioLabel: 'Short Bio',
    bioPlaceholder: 'Dar es Salaam · Merchant & Builder',
    saveProfile: 'Save Profile',
    savingProfile: 'Saving...',
    profileSaved: 'Profile and preferences saved.',
    modeLabel: 'Display Mode',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    autoRotateLabel: 'Automatic Color Rotation (every 5s)',
    autoRotateHint:
      'Smoothly cycles through all six CRITICAL brand colours. Automatically pauses if your device prefers reduced motion.',
    fixedThemeLabel: 'Brand Color Theme',
    activeThemeLabel: 'Active Theme',
    replayOnboarding: 'Replay Onboarding',
    integrationStatusTitle: 'Backend & Integration Status',
    integrationItems: [
      'Firebase Auth & Firestore: Active (account, preferences, feed, videos, market, chat)',
      'CRITICAL AI Assistant: Active via server-side Gemini API',
      'Mobile Money & Utility PSP (M-Pesa / Tigo Pesa / LUKU): Sandbox intent logging active; live telco merchant keys needed for real settlement',
      'Video Media CDN: Image thumbnails active; dedicated video file transcoding storage (Cloud Storage / Mux) optional for raw MP4 uploads',
    ],
  },
  states: {
    loading: 'Loading...',
    errorRetry: 'Retry',
    signInPrompt: 'Please sign in with Google first.',
    errorBoundaryTitle: 'Something went wrong',
    errorBoundaryReload: 'Reload CRITICAL',
    unexpectedError: 'An unexpected error occurred.',
  },
  errors: {
    VALIDATION_POST_LENGTH: 'Post title, body, and city must meet minimum length requirements.',
    VALIDATION_VIDEO_TITLE: 'Video title must be at least 2 characters.',
    VALIDATION_LISTING_FIELDS: 'Please enter a valid product name and description.',
    VALIDATION_COMMUNITY_FIELDS: 'Community name and topic are required.',
    VALIDATION_MESSAGE_EMPTY: 'Message cannot be empty.',
    VALIDATION_SERVICE_FIELDS: 'Recipient and reference are required.',
    AI_EMPTY_RESPONSE: 'The AI assistant returned an empty response.',
    AI_KEY_MISSING: 'AI Assistant requires GEMINI_API_KEY in Settings > Secrets.',
    AI_KEY_INVALID: 'The configured AI service key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    AI_QUOTA_EXCEEDED: 'AI provider quota has been reached right now. Please try again later.',
    AI_PROVIDER_ERROR: 'The AI service could not complete this request. Please try again.',
    AI_NETWORK_ERROR: 'Network connection failed while contacting the AI assistant. Check your connection and retry.',
    AI_UNREACHABLE: 'Unable to reach CRITICAL AI right now. Please try again in a moment.',
    AI_INVALID_MESSAGE: 'Please provide a valid message between 1 and 2,000 characters.',
    AUTH_SIGNIN_FAILED: 'Unable to sign in with Google. Please try again.',
    AUTH_SIGNOUT_FAILED: 'Unable to sign out right now.',
    AUTH_REQUIRED: 'Please sign in with Google to use this feature.',
    AUTH_INVALID_TOKEN: 'Your session expired or is invalid. Please sign in again.',
    AUTH_EMAIL_UNVERIFIED: 'A verified email account is required for this action.',
    AI_RATE_LIMITED: 'You have reached the AI request limit. Please wait a moment and try again.',
    PROFILE_SAVE_FAILED: 'Unable to save profile changes right now. Please try again.',
    PERMISSION_DENIED: 'You do not have permission to perform this action.',
    GENERIC_ERROR: 'Unable to complete this action. Please try again.',
  },
};

const sw: TranslationDictionary = {
  brandName: 'CRITICAL',
  tagline: 'App Moja. Uwezekano Usio na Mwisho.',
  positioning: 'Imejengwa Tanzania kwa Afrika Mashariki na kwingineko',
  skip: 'Ruka',
  back: 'Rudi',
  next: 'Endelea',
  getStarted: 'Ingia CRITICAL',
  chooseLanguage: 'Chagua lugha yako',
  languageSelectTitle: 'Chagua lugha yako',
  languageSelectSubtitle:
    'Chagua lugha ya kutumia CRITICAL. Unaweza kubadilisha kati ya Kiingereza, Kiswahili, na Kifaransa wakati wowote bila kupoteza taarifa zako.',
  onboardingKicker: 'Super App ya Afrika',
  onboardingStepLabel: 'Hatua',
  splashAriaLabel: 'Skrini ya Mwanzo ya CRITICAL',
  navAriaPrimary: 'Urambazaji Mkuu',
  navAriaMobile: 'Urambazaji wa Chini wa Simu',
  brandHomeAria: 'Nyumbani CRITICAL',
  heroImageAlt: 'Mwonekano wa ufukwe wa Dar es Salaam wakati wa jioni',
  onboardingSlides: [
    {
      title: 'Ungana na watu',
      description:
        'Fuata wabunifu, majirani, na waanzilishi kutoka Dar es Salaam, Arusha, Zanzibar, na Nairobi.',
    },
    {
      title: 'Gundua na shiriki video',
      description:
        'Tazama hadithi fupi, ubunifu wa teknolojia, na video za utamaduni zilizoboreshwa kwa simu.',
    },
    {
      title: 'Nunua na uza bidhaa',
      description:
        'Nunua kazi za mikono, kahawa bora, vifaa vya umeme, na huduma kwa Shilingi ya Tanzania.',
    },
    {
      title: 'Piga soga na jenga jamii',
      description:
        'Jiunge na vikundi vya miji, panga matukio, na jadiliana kwa wakati halisi.',
    },
    {
      title: 'Pata huduma za kidijitali',
      description:
        'Hifadhi miamala ya pesa mtandaoni, LUKU, muda wa maongezi, na tiketi za usafiri sehemu moja.',
    },
    {
      title: 'Tumia Msaidizi wa AI',
      description:
        'Uliza CRITICAL AI kwa Kiswahili, Kiingereza, au Kifaransa kuhusu bei, tafsiri, au biashara.',
    },
  ],
  nav: {
    home: 'Nyumbani',
    videos: 'Video',
    market: 'Soko',
    chat: 'Soga',
    profile: 'Wasifu',
  },
  common: {
    on: 'IMEWASHWA',
    off: 'IMEZIMWA',
    close: 'Funga',
    back: 'Rudi',
    userAvatarAlt: 'Picha ya wasifu wa akaunti',
    reducedMotionActive: 'Mwendo uliopunguzwa umewashwa',
  },
  ai: {
    buttonLabel: 'Msaidizi wa AI',
    title: 'Msaidizi wa CRITICAL AI',
    subtitle: 'Msaidizi wa lugha nyingi kwa Afrika Mashariki',
    replyLanguageLabel: 'Lugha ya majibu',
    closeAria: 'Funga Msaidizi wa AI',
    placeholder: 'Uliza kwa Kiswahili, Kiingereza, au Kifaransa...',
    send: 'Tuma',
    thinking: 'Inafikiri...',
    quickPrompts: [
      'Tafsiri "Karibu sokoni" kwa Kifaransa na Kiingereza',
      'Nipange bei gani kwa kahawa ya Kilimanjaro sokoni?',
      'Pendekeza mada 3 za jamii kwa vijana wa teknolojia Dar es Salaam',
    ],
    errorFallback: 'Imeshindwa kuunganisha na CRITICAL AI kwa sasa. Tafadhali jaribu tena.',
    errorKeyMissing: 'Msaidizi wa AI anahitaji GEMINI_API_KEY kwenye Settings > Secrets.',
    errorInvalidMessage: 'Tafadhali andika ujumbe wenye herufi kati ya 1 na 2,000.',
    signInRequired: 'Ingia kwa akaunti ya Google iliyothibitishwa ili kuzungumza na CRITICAL AI.',
  },
  auth: {
    signIn: 'Ingia kwa Google',
    signOut: 'Toka',
    signedInAs: 'Umeingia kama',
    syncNotice:
      'Ingia kwa Google ili kuhifadhi mandhari, lugha, machapisho, bidhaa, na soga zako kwenye akaunti.',
    verifiedRequired: 'Akaunti ya Google iliyothibitishwa inahitajika kuchapisha.',
    guestLabel: 'Unavinjari kama Mgeni',
    signInFailed: 'Imeshindwa kuingia kwa Google. Tafadhali jaribu tena.',
    signOutFailed: 'Imeshindwa kutoka kwa sasa.',
  },
  home: {
    heroHeadline: 'Kila kitu cha Afrika Mashariki, katika sehemu moja.',
    heroSub:
      'Ungana kote Tanzania, gundua wabunifu, fanya biashara, na tumia huduma za kidijitali.',
    digitalServicesTitle: 'Huduma za Kidijitali',
    digitalServicesNote:
      'Mazingira ya majaribio — funguo halisi za watoa huduma hazijaunganishwa bado; maombi yanahifadhiwa kwenye akaunti yako.',
    serviceTypes: {
      mobile_money: 'Pesa Mtandaoni',
      utility_bill: 'LUKU / Bili',
      transit_pass: 'Usafiri wa Haraka',
      airtime: 'Salio la Simu',
    },
    serviceStatuses: {
      pending: 'Inasubiri',
      completed: 'Imekamilika',
    },
    recipientLabel: 'Mpokeaji au Namba ya Mita',
    recipientPlaceholder: '+255 7XX XXX XXX / 43012948102',
    amountLabel: 'Kiasi (TZS)',
    referenceLabel: 'Maelezo / Kumbukumbu',
    referencePlaceholder: 'Studio Dar',
    submitService: 'Hifadhi Ombi',
    serviceSuccess: 'Ombi la huduma limehifadhiwa kwenye akaunti yako.',
    communityFeedTitle: 'Mlisho wa Jamii',
    newPostBtn: 'Chapisha',
    postTitlePlaceholder: 'Kichwa cha habari (mf. Soko la wikendi Kariakoo)',
    postBodyPlaceholder: 'Shiriki taarifa, fursa, au ushauri na Afrika Mashariki...',
    postCategory: 'Kategoria',
    publishPost: 'Tuma Chapisho',
    emptyFeed: 'Hakuna machapisho ya jamii bado.',
    loadStarterBtn: 'Pakia Maudhui ya Mwanzo ya Afrika Mashariki',
    loadingFeed: 'Inapakia mlisho wa jamii...',
    likeAction: 'Penda',
    recentRequests: 'Shughuli Zako za Huduma',
    noRequests: 'Hakuna maombi ya huduma bado.',
    categories: {
      all: 'Zote',
      community: 'Jamii',
      innovation: 'Ubunifu',
      commerce: 'Biashara',
      mobility: 'Usafiri',
    },
  },
  videos: {
    title: 'Gundua Video',
    subtitle: 'Hadithi, sanaa, na teknolojia kote Tanzania na Afrika Mashariki.',
    uploadBtn: 'Ongeza Video',
    empty: 'Hakuna video katika kategoria hii bado.',
    loading: 'Inapakia video...',
    durationLabel: 'Muda (sekunde)',
    durationSuffix: 'sek',
    viewsLabel: 'mitazamo',
    watchLabel: 'Tazama Hadithi',
    closeVideoAria: 'Funga video',
    coverPresetLabel: 'Picha ya Jalada',
    titlePlaceholder: 'Jina la video',
    cityPlaceholder: 'Mji (mf. Arusha)',
    publishVideo: 'Chapisha Video',
    categories: {
      all: 'Zote',
      creators: 'Wabunifu',
      tech: 'Teknolojia',
      culture: 'Utamaduni',
      business: 'Biashara',
    },
  },
  market: {
    title: 'Soko la Afrika Mashariki',
    subtitle: 'Bidhaa na huduma za ndani zenye bei wazi kwa TZS.',
    sellBtn: 'Uza Bidhaa',
    empty: 'Hakuna bidhaa katika kategoria hii.',
    loading: 'Inapakia bidhaa za soko...',
    reserveBtn: 'Hifadhi Bidhaa',
    reservedLabel: 'Imehifadhiwa',
    soldLabel: 'Imeuzwa',
    availableLabel: 'Inapatikana',
    markSoldBtn: 'Weka Imeuzwa',
    titlePlaceholder: 'Jina la bidhaa',
    descPlaceholder: 'Eleza ubora, asili, na namna ya kuchukua au kutuma...',
    pricePlaceholder: 'Bei kwa TZS (mf. 45000)',
    cityPlaceholder: 'Mji (mf. Dar es Salaam)',
    publishListing: 'Weka Sokoni',
    reserveSuccess: 'Bidhaa imehifadhiwa.',
    categories: {
      all: 'Zote',
      fashion: 'Mitindo & Sanaa',
      food: 'Kahawa & Viungo',
      electronics: 'Sola & Teknolojia',
      services: 'Huduma',
    },
  },
  chat: {
    title: 'Jamii na Soga',
    subtitle: 'Vituo vya moja kwa moja kwa wabunifu, wafanyabiashara, na mitaa.',
    newCommunityBtn: 'Kikundi Kipya',
    communityNamePlaceholder: 'Jina la kikundi (mf. Wabunifu Dar)',
    communityTopicPlaceholder: 'Mada kuu',
    createChannel: 'Unda Kikundi',
    selectPrompt: 'Chagua kikundi kuanza kuzungumza.',
    backToChannelsAria: 'Rudi kwenye vikundi',
    messagePlaceholder: 'Andika ujumbe kwa jamii hii...',
    sendMessage: 'Tuma',
    emptyCommunities: 'Hakuna vikundi vilivyoundwa bado.',
    emptyMessages: 'Hakuna ujumbe bado. Anza mazungumzo.',
    membersLabel: 'wanachama',
  },
  profile: {
    title: 'Wasifu na Mipangilio',
    accountSection: 'Akaunti',
    preferencesSection: 'Mandhari na Muonekano',
    languageSection: 'Mipangilio ya Lugha',
    languageHint:
      'Mabadiliko yanafanya kazi mara moja. Mapendeleo yanahifadhiwa kwenye akaunti yako ukiingia.',
    cityLabel: 'Mji Mkuu',
    bioLabel: 'Maelezo Mafupi',
    bioPlaceholder: 'Dar es Salaam · Mfanyabiashara & Mbunifu',
    saveProfile: 'Hifadhi Wasifu',
    savingProfile: 'Inahifadhi...',
    profileSaved: 'Wasifu na mapendeleo yamehifadhiwa.',
    modeLabel: 'Hali ya Mwanga',
    lightMode: 'Mwanga (Light)',
    darkMode: 'Giza (Dark)',
    autoRotateLabel: 'Mzunguko wa Rangi Kiotomatiki (kila sekunde 5)',
    autoRotateHint:
      'Hubadilisha rangi sita za CRITICAL kwa ulaini. Husimama kiotomatiki ikiwa kifaa kimepunguza mwendo.',
    fixedThemeLabel: 'Mandhari ya Rangi',
    activeThemeLabel: 'Rangi Inayotumika',
    replayOnboarding: 'Rudia Utambulisho',
    integrationStatusTitle: 'Hali ya Mfumo na Viunganishi',
    integrationItems: [
      'Firebase Auth & Firestore: Inafanya kazi (akaunti, mapendeleo, machapisho, video, soko, soga)',
      'Msaidizi wa CRITICAL AI: Inafanya kazi kupitia Gemini API ya seva',
      'Malipo ya Simu & LUKU (M-Pesa / Tigo Pesa): Mfumo wa majaribio unahifadhi maombi; funguo za mtoa huduma zinahitajika kwa malipo halisi',
      'Uhifadhi wa Video: Picha za maonyesho zinafanya kazi; hifadhi ya faili kubwa za MP4 inaweza kuongezwa baadaye',
    ],
  },
  states: {
    loading: 'Inapakia...',
    errorRetry: 'Jaribu Tena',
    signInPrompt: 'Tafadhali ingia kwa Google kwanza.',
    errorBoundaryTitle: 'Hitilafu imetokea',
    errorBoundaryReload: 'Pakia tena CRITICAL',
    unexpectedError: 'Hitilafu isiyotarajiwa imetokea.',
  },
  errors: {
    VALIDATION_POST_LENGTH: 'Kichwa cha habari, maelezo, na mji lazima viwe na urefu unaotosha.',
    VALIDATION_VIDEO_TITLE: 'Jina la video lazima liwe na angalau herufi 2.',
    VALIDATION_LISTING_FIELDS: 'Tafadhali weka jina sahihi la bidhaa na maelezo.',
    VALIDATION_COMMUNITY_FIELDS: 'Jina la kikundi na mada vinahitajika.',
    VALIDATION_MESSAGE_EMPTY: 'Ujumbe hauwezi kuwa mtupu.',
    VALIDATION_SERVICE_FIELDS: 'Mpokeaji na kumbukumbu vinahitajika.',
    AI_EMPTY_RESPONSE: 'Msaidizi wa AI hakurudisha jibu.',
    AI_KEY_MISSING: 'Msaidizi wa AI anahitaji GEMINI_API_KEY kwenye Settings > Secrets.',
    AI_KEY_INVALID: 'Ufunguo wa huduma ya AI umekataliwa. Tafadhali hakikisha GEMINI_API_KEY kwenye Settings > Secrets.',
    AI_QUOTA_EXCEEDED: 'Kiwango cha matumizi cha huduma ya AI kimefikiwa kwa sasa. Tafadhali jaribu tena baadaye.',
    AI_PROVIDER_ERROR: 'Huduma ya AI imeshindwa kukamilisha ombi hili. Tafadhali jaribu tena.',
    AI_NETWORK_ERROR: 'Muunganisho wa mtandao umeshindwa wakati wa kuwasiliana na AI. Angalia mtandao ujaribu tena.',
    AI_UNREACHABLE: 'Imeshindwa kuunganisha na CRITICAL AI kwa sasa. Tafadhali jaribu tena.',
    AI_INVALID_MESSAGE: 'Tafadhali andika ujumbe wenye herufi kati ya 1 na 2,000.',
    AUTH_SIGNIN_FAILED: 'Imeshindwa kuingia kwa Google. Tafadhali jaribu tena.',
    AUTH_SIGNOUT_FAILED: 'Imeshindwa kutoka kwa sasa.',
    AUTH_REQUIRED: 'Tafadhali ingia kwa Google kutumia kipengele hiki.',
    AUTH_INVALID_TOKEN: 'Kipindi chako kimeisha au si sahihi. Tafadhali ingia tena.',
    AUTH_EMAIL_UNVERIFIED: 'Akaunti yenye barua pepe iliyothibitishwa inahitajika.',
    AI_RATE_LIMITED: 'Umefikia kikomo cha maombi ya AI. Tafadhali subiri kidogo ujaribu tena.',
    PROFILE_SAVE_FAILED: 'Imeshindwa kuhifadhi mabadiliko ya wasifu. Tafadhali jaribu tena.',
    PERMISSION_DENIED: 'Huna ruhusa ya kufanya hatua hii.',
    GENERIC_ERROR: 'Imeshindwa kukamilisha hatua hii. Tafadhali jaribu tena.',
  },
};

const fr: TranslationDictionary = {
  brandName: 'CRITICAL',
  tagline: 'Une Application. Des Possibilités Infinies.',
  positioning: 'Conçue en Tanzanie pour l’Afrique de l’Est et au-delà',
  skip: 'Passer',
  back: 'Retour',
  next: 'Continuer',
  getStarted: 'Entrer dans CRITICAL',
  chooseLanguage: 'Choisissez votre langue',
  languageSelectTitle: 'Choisissez votre langue',
  languageSelectSubtitle:
    'Sélectionnez la langue de votre interface CRITICAL. Vous pouvez changer à tout moment entre l’anglais, le kiswahili et le français sans perdre vos données.',
  onboardingKicker: 'Super App Africaine',
  onboardingStepLabel: 'Étape',
  splashAriaLabel: 'Écran d’accueil CRITICAL',
  navAriaPrimary: 'Navigation principale',
  navAriaMobile: 'Navigation mobile inférieure',
  brandHomeAria: 'Accueil CRITICAL',
  heroImageAlt: 'Panorama du front de mer de Dar es Salaam à l’heure dorée',
  onboardingSlides: [
    {
      title: 'Connectez-vous aux gens',
      description:
        'Suivez les créateurs, voisins et fondateurs de Dar es Salaam, Arusha, Zanzibar et Nairobi.',
    },
    {
      title: 'Découvrez et partagez des vidéos',
      description:
        'Regardez des récits courts, des projets tech locaux et des vidéos culturelles pensées pour le mobile.',
    },
    {
      title: 'Achetez et vendez des produits',
      description:
        'Explorez l’artisanat local, le café du Kilimandjaro, la tech solaire et les services en TZS.',
    },
    {
      title: 'Discutez et créez des communautés',
      description:
        'Rejoignez des canaux locaux, organisez des rencontres et échangez en temps réel.',
    },
    {
      title: 'Accédez aux services numériques',
      description:
        'Enregistrez vos transferts mobile money, factures d’électricité, recharges et titres de transport.',
    },
    {
      title: 'Utilisez l’assistant IA',
      description:
        'Interrogez CRITICAL AI en français, anglais ou kiswahili pour vos prix, traductions ou projets.',
    },
  ],
  nav: {
    home: 'Accueil',
    videos: 'Vidéos',
    market: 'Marché',
    chat: 'Chat',
    profile: 'Profil',
  },
  common: {
    on: 'ACTIVÉ',
    off: 'DÉSACTIVÉ',
    close: 'Fermer',
    back: 'Retour',
    userAvatarAlt: 'Photo de profil du compte',
    reducedMotionActive: 'Mouvement réduit activé',
  },
  ai: {
    buttonLabel: 'Assistant IA',
    title: 'Assistant CRITICAL IA',
    subtitle: 'Assistant multilingue pour l’Afrique de l’Est',
    replyLanguageLabel: 'Langue de réponse',
    closeAria: 'Fermer l’Assistant IA',
    placeholder: 'Posez une question en français, anglais ou kiswahili...',
    send: 'Envoyer',
    thinking: 'Réflexion...',
    quickPrompts: [
      'Traduire « Karibu sokoni » en français et en anglais',
      'Quel prix conseiller pour du café du Kilimandjaro en boutique locale ?',
      'Propose 3 sujets de communauté pour les développeurs à Dar es Salaam',
    ],
    errorFallback: 'Impossible de joindre CRITICAL IA pour le moment. Réessayez dans un instant.',
    errorKeyMissing: 'L’Assistant IA nécessite GEMINI_API_KEY dans Settings > Secrets.',
    errorInvalidMessage: 'Veuillez saisir un message entre 1 et 2 000 caractères.',
    signInRequired: 'Connectez-vous avec un compte Google vérifié pour discuter avec CRITICAL IA.',
  },
  auth: {
    signIn: 'Connexion avec Google',
    signOut: 'Déconnexion',
    signedInAs: 'Connecté en tant que',
    syncNotice:
      'Connectez-vous avec Google pour enregistrer vos thèmes, langue, annonces et discussions dans votre compte.',
    verifiedRequired: 'Compte Google vérifié requis pour publier.',
    guestLabel: 'Mode Invité',
    signInFailed: 'Impossible de se connecter avec Google. Veuillez réessayer.',
    signOutFailed: 'Impossible de se déconnecter pour le moment.',
  },
  home: {
    heroHeadline: 'Tout ce qui fait avancer l’Afrique de l’Est, réuni ici.',
    heroSub:
      'Connectez-vous en Tanzanie, découvrez les créateurs, achetez local et gérez vos services.',
    digitalServicesTitle: 'Services Numériques',
    digitalServicesNote:
      'Mode bac à sable — clés opérateur non configurées ; les demandes sont sauvegardées dans votre historique.',
    serviceTypes: {
      mobile_money: 'Mobile Money',
      utility_bill: 'Électricité / LUKU',
      transit_pass: 'Transport BRT',
      airtime: 'Crédit Téléphone',
    },
    serviceStatuses: {
      pending: 'En attente',
      completed: 'Terminé',
    },
    recipientLabel: 'Destinataire ou N° Compteur',
    recipientPlaceholder: '+255 7XX XXX XXX / 43012948102',
    amountLabel: 'Montant (TZS)',
    referenceLabel: 'Référence / Note',
    referencePlaceholder: 'Studio Dar',
    submitService: 'Enregistrer',
    serviceSuccess: 'Demande enregistrée dans votre compte.',
    communityFeedTitle: 'Fil Communautaire',
    newPostBtn: 'Publier',
    postTitlePlaceholder: 'Titre (ex. Marché du week-end à Kariakoo)',
    postBodyPlaceholder: 'Partagez une nouvelle, une opportunité ou un conseil...',
    postCategory: 'Catégorie',
    publishPost: 'Publier',
    emptyFeed: 'Aucune publication pour le moment.',
    loadStarterBtn: 'Charger le contenu de démonstration Est-Africain',
    loadingFeed: 'Chargement du fil...',
    likeAction: 'Apprécier',
    recentRequests: 'Vos Demandes de Service',
    noRequests: 'Aucune demande enregistrée.',
    categories: {
      all: 'Tout',
      community: 'Communauté',
      innovation: 'Innovation',
      commerce: 'Commerce',
      mobility: 'Mobilité',
    },
  },
  videos: {
    title: 'Découvrir les Vidéos',
    subtitle: 'Récits, artisanat et innovation à travers la Tanzanie et l’Afrique de l’Est.',
    uploadBtn: 'Ajouter',
    empty: 'Aucune vidéo dans cette catégorie.',
    loading: 'Chargement des vidéos...',
    durationLabel: 'Durée (secondes)',
    durationSuffix: 's',
    viewsLabel: 'vues',
    watchLabel: 'Regarder',
    closeVideoAria: 'Fermer la vidéo',
    coverPresetLabel: 'Visuel de couverture',
    titlePlaceholder: 'Titre de la vidéo',
    cityPlaceholder: 'Ville (ex. Arusha)',
    publishVideo: 'Publier la vidéo',
    categories: {
      all: 'Tout',
      creators: 'Créateurs',
      tech: 'Tech',
      culture: 'Culture',
      business: 'Business',
    },
  },
  market: {
    title: 'Marché Est-Africain',
    subtitle: 'Produits et services locaux avec tarifs transparents en TZS.',
    sellBtn: 'Vendre',
    empty: 'Aucun article dans cette catégorie.',
    loading: 'Chargement du marché...',
    reserveBtn: 'Réserver',
    reservedLabel: 'Réservé',
    soldLabel: 'Vendu',
    availableLabel: 'Disponible',
    markSoldBtn: 'Marquer vendu',
    titlePlaceholder: 'Nom du produit',
    descPlaceholder: 'Décrivez l’état, l’origine et les options de remise...',
    pricePlaceholder: 'Prix en TZS (ex. 45000)',
    cityPlaceholder: 'Ville (ex. Dar es Salaam)',
    publishListing: 'Publier l’annonce',
    reserveSuccess: 'Article réservé.',
    categories: {
      all: 'Tout',
      fashion: 'Mode & Artisanat',
      food: 'Café & Épices',
      electronics: 'Solaire & Tech',
      services: 'Services',
    },
  },
  chat: {
    title: 'Communautés & Chat',
    subtitle: 'Canaux en temps réel pour créateurs, commerçants et quartiers.',
    newCommunityBtn: 'Nouveau Canal',
    communityNamePlaceholder: 'Nom du canal (ex. Dar Founders)',
    communityTopicPlaceholder: 'Sujet principal',
    createChannel: 'Créer le canal',
    selectPrompt: 'Sélectionnez une communauté pour discuter.',
    backToChannelsAria: 'Retour aux canaux',
    messagePlaceholder: 'Écrire un message à cette communauté...',
    sendMessage: 'Envoyer',
    emptyCommunities: 'Aucune communauté créée pour l’instant.',
    emptyMessages: 'Aucun message. Lancez la discussion.',
    membersLabel: 'membres',
  },
  profile: {
    title: 'Profil & Paramètres',
    accountSection: 'Compte',
    preferencesSection: 'Thème & Apparence',
    languageSection: 'Paramètres de langue',
    languageHint:
      'Les changements s’appliquent immédiatement. Vos préférences sont sauvegardées sur votre compte une fois connecté.',
    cityLabel: 'Ville Principale',
    bioLabel: 'Bio Courte',
    bioPlaceholder: 'Dar es Salaam · Commerçant & Créateur',
    saveProfile: 'Enregistrer',
    savingProfile: 'Enregistrement...',
    profileSaved: 'Profil et préférences enregistrés.',
    modeLabel: 'Mode d’affichage',
    lightMode: 'Mode Clair',
    darkMode: 'Mode Sombre',
    autoRotateLabel: 'Rotation automatique des couleurs (5s)',
    autoRotateHint:
      'Alterne en douceur entre les six couleurs CRITICAL. Se met en pause si votre appareil réduit les animations.',
    fixedThemeLabel: 'Couleur du Thème',
    activeThemeLabel: 'Thème Actif',
    replayOnboarding: 'Revoir l’introduction',
    integrationStatusTitle: 'État des Intégrations Backend',
    integrationItems: [
      'Firebase Auth & Firestore : Actif (compte, préférences, fil, vidéos, marché, chat)',
      'Assistant CRITICAL IA : Actif via l’API serveur Gemini',
      'Mobile Money & LUKU (M-Pesa / Tigo Pesa) : Journalisation sandbox active ; clés marchands opérateur requises pour paiement réel',
      'Stockage Vidéo CDN : Miniatures actives ; stockage vidéo dédié optionnel pour fichiers MP4 bruts',
    ],
  },
  states: {
    loading: 'Chargement...',
    errorRetry: 'Réessayer',
    signInPrompt: 'Veuillez d’abord vous connecter avec Google.',
    errorBoundaryTitle: 'Une erreur est survenue',
    errorBoundaryReload: 'Recharger CRITICAL',
    unexpectedError: 'Une erreur inattendue s’est produite.',
  },
  errors: {
    VALIDATION_POST_LENGTH:
      'Le titre, le texte et la ville doivent respecter la longueur minimale.',
    VALIDATION_VIDEO_TITLE: 'Le titre de la vidéo doit contenir au moins 2 caractères.',
    VALIDATION_LISTING_FIELDS: 'Veuillez saisir un nom de produit et une description valides.',
    VALIDATION_COMMUNITY_FIELDS: 'Le nom du canal et le sujet sont obligatoires.',
    VALIDATION_MESSAGE_EMPTY: 'Le message ne peut pas être vide.',
    VALIDATION_SERVICE_FIELDS: 'Le destinataire et la référence sont obligatoires.',
    AI_EMPTY_RESPONSE: 'L’assistant IA a renvoyé une réponse vide.',
    AI_KEY_MISSING: 'L’Assistant IA nécessite GEMINI_API_KEY dans Settings > Secrets.',
    AI_KEY_INVALID: 'La clé du service IA a été refusée. Vérifiez GEMINI_API_KEY dans Settings > Secrets.',
    AI_QUOTA_EXCEEDED: 'Le quota du fournisseur IA est atteint pour le moment. Réessayez plus tard.',
    AI_PROVIDER_ERROR: 'Le service IA n’a pas pu traiter cette demande. Veuillez réessayer.',
    AI_NETWORK_ERROR: 'Échec de connexion réseau avec l’assistant IA. Vérifiez votre connexion et réessayez.',
    AI_UNREACHABLE: 'Impossible de joindre CRITICAL IA pour le moment. Réessayez plus tard.',
    AI_INVALID_MESSAGE: 'Veuillez saisir un message entre 1 et 2 000 caractères.',
    AUTH_SIGNIN_FAILED: 'Impossible de se connecter avec Google. Veuillez réessayer.',
    AUTH_SIGNOUT_FAILED: 'Impossible de se déconnecter pour le moment.',
    AUTH_REQUIRED: 'Veuillez vous connecter avec Google pour utiliser cette fonctionnalité.',
    AUTH_INVALID_TOKEN: 'Votre session a expiré ou est invalide. Reconnectez-vous.',
    AUTH_EMAIL_UNVERIFIED: 'Un compte avec adresse e-mail vérifiée est requis.',
    AI_RATE_LIMITED: 'Limite de requêtes IA atteinte. Veuillez patienter avant de réessayer.',
    PROFILE_SAVE_FAILED: 'Impossible d’enregistrer le profil pour le moment. Réessayez.',
    PERMISSION_DENIED: 'Vous n’avez pas l’autorisation d’effectuer cette action.',
    GENERIC_ERROR: 'Impossible d’effectuer cette action. Veuillez réessayer.',
  },
};

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  en,
  sw,
  fr,
};

export function resolveLanguage(code?: string | null): LanguageCode {
  if (code === 'sw' || code === 'fr' || code === 'en') {
    return code;
  }
  return 'en';
}

function mergeWithFallback<T extends Record<string, unknown>>(fallback: T, target?: Partial<T>): T {
  if (!target) return fallback;
  const result: Record<string, unknown> = { ...fallback };
  for (const key of Object.keys(fallback)) {
    const fbVal = fallback[key];
    const tgVal = target[key];
    if (tgVal === undefined || tgVal === null || tgVal === '') {
      result[key] = fbVal;
    } else if (
      typeof fbVal === 'object' &&
      !Array.isArray(fbVal) &&
      typeof tgVal === 'object' &&
      !Array.isArray(tgVal)
    ) {
      result[key] = mergeWithFallback(
        fbVal as Record<string, unknown>,
        tgVal as Record<string, unknown>,
      );
    } else {
      result[key] = tgVal;
    }
  }
  return result as T;
}

/**
 * Returns a complete translation dictionary for the given language,
 * gracefully falling back to English for any missing keys.
 */
export function getDictionary(code?: string | null): TranslationDictionary {
  const safeCode = resolveLanguage(code);
  if (safeCode === 'en') return en;
  return mergeWithFallback(
    en as unknown as Record<string, unknown>,
    TRANSLATIONS[safeCode] as unknown as Record<string, unknown>,
  ) as unknown as TranslationDictionary;
}

export function translateError(err: unknown, language: LanguageCode): string {
  const dict = getDictionary(language);
  if (err instanceof Error) {
    const code = err.message as AppErrorCode;
    if (code in dict.errors) {
      return dict.errors[code];
    }
    const lower = err.message.toLowerCase();
    if (lower.includes('permission') || lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
      return dict.errors.PERMISSION_DENIED;
    }
    return dict.errors.GENERIC_ERROR;
  }
  return dict.errors.GENERIC_ERROR;
}

export function formatNumber(value: number, language: LanguageCode): string {
  const locale = LOCALE_MAP[resolveLanguage(language)];
  return new Intl.NumberFormat(locale).format(value);
}

export function formatCurrencyTzs(amount: number, language: LanguageCode): string {
  const locale = LOCALE_MAP[resolveLanguage(language)];
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `TZS ${formatted}`;
}

export function formatShortDate(
  ts: Timestamp | Date | null | undefined,
  language: LanguageCode,
): string {
  if (!ts) return '';
  const date = ts instanceof Date ? ts : ts.toDate();
  const locale = LOCALE_MAP[resolveLanguage(language)];
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatShortTime(
  ts: Timestamp | Date | null | undefined,
  language: LanguageCode,
): string {
  if (!ts) return '';
  const date = ts instanceof Date ? ts : ts.toDate();
  const locale = LOCALE_MAP[resolveLanguage(language)];
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
