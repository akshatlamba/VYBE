// ==============================================================================
// VYBE Bhasha: 22 Scheduled Indian Languages Registry
// Eighth Schedule of the Constitution of India + English
// Supports reading/writing, browser/fallback speech recognition (STT), and TTS
// ==============================================================================

export interface LanguageConfig {
  code: string;               // ISO 639 code
  name: string;               // English name
  nativeName: string;         // Native script name
  script: string;             // Script family
  sttLocale: string | null;   // Primary BCP-47 tag for Web Speech Recognition
  ttsLocale: string | null;   // Primary BCP-47 tag for SpeechSynthesis
  fallbackLocale: string;     // Regional phonetic fallback locale for browser engines
  samplePrompt: string;       // Native sample prompt for voice/quick start
  translationSupport: "verified" | "supported_by_llm" | "experimental";
  sttSupport: "supported" | "device_dependent" | "fallback";
  ttsSupport: "supported" | "device_dependent" | "fallback";
}

export const BHASHA_LANGUAGES: LanguageConfig[] = [
  {
    code: "en",
    name: "English",
    nativeName: "English",
    script: "Latin",
    sttLocale: "en-IN",
    ttsLocale: "en-IN",
    fallbackLocale: "en-US",
    samplePrompt: "What hackathons match my current Python and AI skills?",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    script: "Devanagari",
    sttLocale: "hi-IN",
    ttsLocale: "hi-IN",
    fallbackLocale: "en-IN",
    samplePrompt: "मेरी वर्तमान Python और AI स्किल्स के लिए कौन-से हैकाथॉन सबसे अच्छे हैं?",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "bn",
    name: "Bengali",
    nativeName: "বাংলা",
    script: "Bengali",
    sttLocale: "bn-IN",
    ttsLocale: "bn-IN",
    fallbackLocale: "hi-IN",
    samplePrompt: "আমার বর্তমান Python এবং AI দক্ষতার সাথে কোন হ্যাকাথন সবচেয়ে ভালো মানায়?",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "te",
    name: "Telugu",
    nativeName: "తెలుగు",
    script: "Telugu",
    sttLocale: "te-IN",
    ttsLocale: "te-IN",
    fallbackLocale: "en-IN",
    samplePrompt: "నా ప్రస్తుత Python మరియు AI నైపుణ్యాలకు ఏ హ్యాకథాన్‌లు సరిపోతాయి?",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "mr",
    name: "Marathi",
    nativeName: "मराठी",
    script: "Devanagari",
    sttLocale: "mr-IN",
    ttsLocale: "mr-IN",
    fallbackLocale: "hi-IN",
    samplePrompt: "माझ्या सध्याच्या Python आणि AI कौशल्यांसाठी कोणते हॅकाथॉन सर्वोत्तम आहेत?",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "ta",
    name: "Tamil",
    nativeName: "தமிழ்",
    script: "Tamil",
    sttLocale: "ta-IN",
    ttsLocale: "ta-IN",
    fallbackLocale: "en-IN",
    samplePrompt: "எனது தற்போதைய Python மற்றும் AI திறன்களுக்கு எந்த ஹேக்கத்தான் சிறந்தது?",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "ur",
    name: "Urdu",
    nativeName: "اردو",
    script: "Perso-Arabic",
    sttLocale: "ur-IN",
    ttsLocale: "ur-IN",
    fallbackLocale: "hi-IN",
    samplePrompt: "میری موجودہ Python اور AI مہارتوں کے لیے کون سے ہیکاتھون بہترین ہیں؟",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "gu",
    name: "Gujarati",
    nativeName: "ગુજરાતી",
    script: "Gujarati",
    sttLocale: "gu-IN",
    ttsLocale: "gu-IN",
    fallbackLocale: "hi-IN",
    samplePrompt: "મારી હાલની Python અને AI કુશળતા માટે કયા હેકાથોન શ્રેષ્ઠ છે?",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "kn",
    name: "Kannada",
    nativeName: "ಕನ್ನಡ",
    script: "Kannada",
    sttLocale: "kn-IN",
    ttsLocale: "kn-IN",
    fallbackLocale: "en-IN",
    samplePrompt: "ನನ್ನ ಪ್ರಸ್ತುತ Python ಮತ್ತು AI ಕೌಶಲ್ಯಗಳಿಗೆ ಯಾವ ಹ್ಯಾಕಥಾನ್‌ಗಳು ಉತ್ತಮ?",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "ml",
    name: "Malayalam",
    nativeName: "മലയാളം",
    script: "Malayalam",
    sttLocale: "ml-IN",
    ttsLocale: "ml-IN",
    fallbackLocale: "en-IN",
    samplePrompt: "എന്റെ നിലവിലുള്ള Python, AI കഴിവുകൾക്ക് ഏറ്റവും അനുയോജ്യമായ ഹാക്കത്തോണുകൾ ഏതൊക്കെയാണ്?",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "or",
    name: "Odia",
    nativeName: "ଓଡ଼ିଆ",
    script: "Odia",
    sttLocale: "or-IN",
    ttsLocale: "or-IN",
    fallbackLocale: "hi-IN",
    samplePrompt: "ମୋର ବର୍ତ୍ତମାନର Python ଏବଂ AI ଦକ୍ଷତା ପାଇଁ କେଉଁ ହ୍ୟାକାଥନ୍ ସବୁଠାରୁ ଭଲ?",
    translationSupport: "supported_by_llm",
    sttSupport: "device_dependent",
    ttsSupport: "device_dependent",
  },
  {
    code: "pa",
    name: "Punjabi",
    nativeName: "ਪੰਜਾਬੀ",
    script: "Gurmukhi",
    sttLocale: "pa-IN",
    ttsLocale: "pa-IN",
    fallbackLocale: "hi-IN",
    samplePrompt: "ਮੇਰੇ ਮੌਜੂਦਾ Python ਅਤੇ AI ਹੁਨਰਾਂ ਲਈ ਕਿਹੜੇ ਹੈਕਾਥੌਨ ਸਭ ਤੋਂ ਵਧੀਆ ਹਨ?",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "as",
    name: "Assamese",
    nativeName: "অসমীয়া",
    script: "Bengali",
    sttLocale: "as-IN",
    ttsLocale: "as-IN",
    fallbackLocale: "bn-IN",
    samplePrompt: "মোৰ বৰ্তমানৰ Python আৰু AI দক্ষতাৰ বাবে কোনবোৰ হেকাথন আটাইতকৈ ভাল?",
    translationSupport: "supported_by_llm",
    sttSupport: "device_dependent",
    ttsSupport: "device_dependent",
  },
  {
    code: "mai",
    name: "Maithili",
    nativeName: "मैथिली",
    script: "Devanagari",
    sttLocale: null,
    ttsLocale: null,
    fallbackLocale: "hi-IN",
    samplePrompt: "हमर वर्तमान Python आ AI कौशल लेल कोन हैकाथॉन सबसँ नीक अछि?",
    translationSupport: "supported_by_llm",
    sttSupport: "fallback",
    ttsSupport: "fallback",
  },
  {
    code: "sa",
    name: "Sanskrit",
    nativeName: "संस्कृतम्",
    script: "Devanagari",
    sttLocale: "sa-IN",
    ttsLocale: "sa-IN",
    fallbackLocale: "hi-IN",
    samplePrompt: "मम वर्तमान Python तथा AI कौशलाय का स्पर्धा श्रेष्ठा अस्ति?",
    translationSupport: "supported_by_llm",
    sttSupport: "device_dependent",
    ttsSupport: "device_dependent",
  },
  {
    code: "sat",
    name: "Santali",
    nativeName: "ᱥᱟᱱᱛᱟᱲᱤ",
    script: "Ol Chiki",
    sttLocale: null,
    ttsLocale: null,
    fallbackLocale: "hi-IN",
    samplePrompt: "ᱤᱧᱟᱜ Python ᱟᱨ AI ᱥᱤᱠᱷᱱᱟᱹᱛ ᱞᱟᱹᱜᱤᱫ ᱚᱠᱟ ᱦᱮᱠᱟᱛᱷᱚᱱ ᱱᱟᱯᱟᱭᱟ?",
    translationSupport: "experimental",
    sttSupport: "fallback",
    ttsSupport: "fallback",
  },
  {
    code: "ks",
    name: "Kashmiri",
    nativeName: "کٲشُر",
    script: "Perso-Arabic",
    sttLocale: null,
    ttsLocale: null,
    fallbackLocale: "ur-IN",
    samplePrompt: "میانہِ موجودٕ Python تہٕ AI مہارتہٕ خٲطرٕ کُس ہیکاتھون بہتر چھُ؟",
    translationSupport: "supported_by_llm",
    sttSupport: "fallback",
    ttsSupport: "fallback",
  },
  {
    code: "ne",
    name: "Nepali",
    nativeName: "नेपाली",
    script: "Devanagari",
    sttLocale: "ne-NP",
    ttsLocale: "ne-NP",
    fallbackLocale: "hi-IN",
    samplePrompt: "मेरो हालको Python र AI सीपका लागि कुन ह्याकाथन सबैभन्दा उपयुक्त छ?",
    translationSupport: "verified",
    sttSupport: "supported",
    ttsSupport: "supported",
  },
  {
    code: "kok",
    name: "Konkani",
    nativeName: "कोंकणी",
    script: "Devanagari",
    sttLocale: null,
    ttsLocale: null,
    fallbackLocale: "mr-IN",
    samplePrompt: "म्हज्या सद्याच्या Python आनी AI कौशल्यां खातीर खंयचो हॅकाथॉन बरो आसा?",
    translationSupport: "supported_by_llm",
    sttSupport: "fallback",
    ttsSupport: "fallback",
  },
  {
    code: "sd",
    name: "Sindhi",
    nativeName: "سنڌي",
    script: "Perso-Arabic",
    sttLocale: null,
    ttsLocale: null,
    fallbackLocale: "ur-IN",
    samplePrompt: "منهنجي موجوده Python ۽ AI مهارتن لاءِ ڪهڙو هيڪاٿون بهترين آهي؟",
    translationSupport: "supported_by_llm",
    sttSupport: "fallback",
    ttsSupport: "fallback",
  },
  {
    code: "doi",
    name: "Dogri",
    nativeName: "डोगरी",
    script: "Devanagari",
    sttLocale: null,
    ttsLocale: null,
    fallbackLocale: "hi-IN",
    samplePrompt: "मेरे मौजूदा Python ते AI कौशल लेई केह्ड़ा हैकाथॉन सबसे अच्छा ऐ?",
    translationSupport: "experimental",
    sttSupport: "fallback",
    ttsSupport: "fallback",
  },
  {
    code: "mni",
    name: "Manipuri (Meitei)",
    nativeName: "মৈতৈলোন্",
    script: "Meetei Mayek / Bengali",
    sttLocale: null,
    ttsLocale: null,
    fallbackLocale: "bn-IN",
    samplePrompt: "ঐগী হৌজিক্কী Python অমসুং AI হৈ-শিংবগীদমক করম্বা হেকাথোন খ্বাইদগী ফবগে?",
    translationSupport: "experimental",
    sttSupport: "fallback",
    ttsSupport: "fallback",
  },
  {
    code: "brx",
    name: "Bodo",
    nativeName: "बड़ो",
    script: "Devanagari",
    sttLocale: null,
    ttsLocale: null,
    fallbackLocale: "hi-IN",
    samplePrompt: "आंनि दासान्दिनि Python आरो AI रोंगौथिनि थाखाय बबे हेकाथन साबसिन?",
    translationSupport: "experimental",
    sttSupport: "fallback",
    ttsSupport: "fallback",
  },
];

export function getLanguage(code: string): LanguageConfig {
  const normalized = (code || "en").toLowerCase().split("-")[0];
  return BHASHA_LANGUAGES.find((l) => l.code === normalized) || BHASHA_LANGUAGES[0];
}

export function detectLanguageFromTextClient(
  text: string,
  fallback: string = "en"
): string {
  const sample = (text || "").trim();
  const base = getLanguage(fallback).code;
  if (!sample) return base;

  if (/[\u1C50-\u1C7F]/.test(sample)) return "sat";
  if (/[\uABC0-\uABFF]/.test(sample)) return "mni";
  if (/[\u0B80-\u0BFF]/.test(sample)) return "ta";
  if (/[\u0C00-\u0C7F]/.test(sample)) return "te";
  if (/[\u0C80-\u0CFF]/.test(sample)) return "kn";
  if (/[\u0D00-\u0D7F]/.test(sample)) return "ml";
  if (/[\u0A80-\u0AFF]/.test(sample)) return "gu";
  if (/[\u0A00-\u0A7F]/.test(sample)) return "pa";
  if (/[\u0B00-\u0B7F]/.test(sample)) return "or";

  if (/[\u0900-\u097F]/.test(sample)) {
    if (["hi", "mr", "ne", "sa", "mai", "kok", "doi", "brx"].includes(base)) {
      return base;
    }
    return "hi";
  }

  if (/[\u0980-\u09FF]/.test(sample)) {
    if (["bn", "as", "mni"].includes(base)) return base;
    return "bn";
  }

  if (/[\u0600-\u06FF]/.test(sample)) {
    if (["ur", "ks", "sd"].includes(base)) return base;
    return "ur";
  }

  return base;
}
