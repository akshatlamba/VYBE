# -*- coding: utf-8 -*-
"""
VYBE Bhasha 22+1 Scheduled Languages Registry, Script Detector & Localized Guidance Engine.
Supports English + Hinglish + all 22 Eighth Schedule Indian Languages:
Assamese (as), Bengali (bn), Bodo (brx), Dogri (doi), Gujarati (gu), Hindi (hi),
Kannada (kn), Kashmiri (ks), Konkani (kok), Maithili (mai), Malayalam (ml),
Manipuri (mni), Marathi (mr), Nepali (ne), Odia (or), Punjabi (pa),
Sanskrit (sa), Santali (sat), Sindhi (sd), Tamil (ta), Telugu (te), Urdu (ur).
"""

import re
from typing import Any

LANGUAGE_CATALOG: dict[str, dict[str, str]] = {
    "en": {"name": "English", "native_name": "English", "script": "Latin"},
    "hi": {"name": "Hindi", "native_name": "हिन्दी", "script": "Devanagari"},
    "bn": {"name": "Bengali", "native_name": "বাংলা", "script": "Bengali"},
    "te": {"name": "Telugu", "native_name": "తెలుగు", "script": "Telugu"},
    "mr": {"name": "Marathi", "native_name": "मराठी", "script": "Devanagari"},
    "ta": {"name": "Tamil", "native_name": "தமிழ்", "script": "Tamil"},
    "ur": {"name": "Urdu", "native_name": "اردو", "script": "Perso-Arabic"},
    "gu": {"name": "Gujarati", "native_name": "ગુજરાતી", "script": "Gujarati"},
    "kn": {"name": "Kannada", "native_name": "ಕನ್ನಡ", "script": "Kannada"},
    "ml": {"name": "Malayalam", "native_name": "മലയാളം", "script": "Malayalam"},
    "or": {"name": "Odia", "native_name": "ଓଡ଼ିଆ", "script": "Odia"},
    "pa": {"name": "Punjabi", "native_name": "ਪੰਜਾਬੀ", "script": "Gurmukhi"},
    "as": {"name": "Assamese", "native_name": "অসমীয়া", "script": "Assamese/Bengali"},
    "mai": {"name": "Maithili", "native_name": "मैथिली", "script": "Devanagari"},
    "sa": {"name": "Sanskrit", "native_name": "संस्कृतम्", "script": "Devanagari"},
    "sat": {"name": "Santali", "native_name": "ᱥᱟᱱᱛᱟᱲᱤ", "script": "Ol Chiki"},
    "ks": {"name": "Kashmiri", "native_name": "کٲشُر", "script": "Perso-Arabic"},
    "ne": {"name": "Nepali", "native_name": "नेपाली", "script": "Devanagari"},
    "kok": {"name": "Konkani", "native_name": "कोंकणी", "script": "Devanagari"},
    "sd": {"name": "Sindhi", "native_name": "سنڌي", "script": "Perso-Arabic"},
    "doi": {"name": "Dogri", "native_name": "डोगरी", "script": "Devanagari"},
    "mni": {"name": "Manipuri (Meitei)", "native_name": "মৈতৈলোন্", "script": "Meetei Mayek / Bengali"},
    "brx": {"name": "Bodo", "native_name": "बड़ो", "script": "Devanagari"},
    "hinglish": {"name": "Hinglish", "native_name": "Hinglish", "script": "Latin"},
}

DEVANAGARI_LANGS = {"hi", "mr", "ne", "sa", "mai", "kok", "doi", "brx"}
BENGALI_SCRIPT_LANGS = {"bn", "as", "mni"}
ARABIC_SCRIPT_LANGS = {"ur", "ks", "sd"}

HINGLISH_MARKERS = {
    "kya", "kaise", "kare", "karna", "hai", "mujhe", "mera", "meri", "hum",
    "batao", "bataiye", "sikho", "sikhna", "chahiye", "accha", "kuch",
    "samajh", "bhi", "toh", "aur", "pe", "se", "mein", "kaunsa", "konsa",
}

MARATHI_MARKERS = {"आहे", "माझ्या", "माझे", "कसे", "करायचे", "काय", "मला", "तुम्ही"}
NEPALI_MARKERS = {"छ", "छन्", "कसरी", "मेरो", "गर्ने", "के", "मलाई", "तपाईं"}


def normalize_language_code(code: str | None) -> str:
    if not code:
        return "en"
    cleaned = code.strip().lower().split("-")[0]
    return cleaned if cleaned in LANGUAGE_CATALOG else "en"


def detect_language_from_text(text: str, requested_language: str | None = "en") -> str:
    """Detect Indian script/language from user message while preserving requested multi-script language."""
    fallback = normalize_language_code(requested_language)
    sample = (text or "").strip()
    if not sample:
        return fallback

    if re.search(r"[\u1C50-\u1C7F]", sample):
        return "sat"
    if re.search(r"[\uABC0-\uABFF]", sample):
        return "mni"
    if re.search(r"[\u0B80-\u0BFF]", sample):
        return "ta"
    if re.search(r"[\u0C00-\u0C7F]", sample):
        return "te"
    if re.search(r"[\u0C80-\u0CFF]", sample):
        return "kn"
    if re.search(r"[\u0D00-\u0D7F]", sample):
        return "ml"
    if re.search(r"[\u0A80-\u0AFF]", sample):
        return "gu"
    if re.search(r"[\u0A00-\u0A7F]", sample):
        return "pa"
    if re.search(r"[\u0B00-\u0B7F]", sample):
        return "or"

    if re.search(r"[\u0900-\u097F]", sample):
        if fallback in DEVANAGARI_LANGS:
            return fallback
        if any(tok in sample for tok in MARATHI_MARKERS):
            return "mr"
        if any(tok in sample for tok in NEPALI_MARKERS):
            return "ne"
        return "hi"

    if re.search(r"[\u0980-\u09FF]", sample):
        if fallback in BENGALI_SCRIPT_LANGS:
            return fallback
        if "ৰ" in sample or "ৱ" in sample:
            return "as"
        return "bn"

    if re.search(r"[\u0600-\u06FF]", sample):
        if fallback in ARABIC_SCRIPT_LANGS:
            return fallback
        if "ٲ" in sample or "ۄ" in sample:
            return "ks"
        if "سنڌي" in sample or "ڄ" in sample or "ڳ" in sample:
            return "sd"
        return "ur"

    words = set(re.findall(r"[a-zA-Z]+", sample.lower()))
    if len(words.intersection(HINGLISH_MARKERS)) >= 2 and fallback == "en":
        return "hinglish"

    return fallback


# Native translations for deterministic/offline guidance across all 22 scheduled Indian languages + Hinglish
LOCALIZED_GUIDANCE: dict[str, dict[str, str]] = {
    "hi": {
        "intro": "{name} के प्रोफ़ाइल ({year}, {dept}) और {goal} लक्ष्य के आधार पर आपके लिए स्पष्ट कार्य-योजना:",
        "step1_title": "बुनियादी कौशल मज़बूत करें",
        "step1_desc": "Python, REST APIs और आधुनिक वेब या AI टूल्स की व्यावहारिक समझ बनाएँ।",
        "step2_title": "छोटा वास्तविक प्रोजेक्ट बनाएँ",
        "step2_desc": "GitHub पर लाइव डेमो और स्पष्ट README के साथ एक कार्यशील प्रोटोटाइप प्रकाशित करें।",
        "step3_title": "लक्षित अवसरों में आवेदन करें",
        "step3_desc": "Smart India Hackathon 2026 और अपने स्तर से मेल खाने वाले इंटर्नशिप/फ़ेलोशिप में भाग लें।",
        "why_this": "आपकी {year} ({dept}) प्रोफ़ाइल और {goal} लक्ष्य से सीधे मेल खाने के कारण चुना गया।",
        "learn_kind_title": "Python Async और REST APIs का अभ्यास करें",
        "learn_kind_desc": "API कॉलिंग और स्ट्रक्चर्ड JSON डेटा संभालना सीखें।",
        "build_kind_title": "GitHub README के साथ 1 मिनी AI प्रोजेक्ट बनाएँ",
        "build_kind_desc": "एक वर्किंग डेमो बनाएँ जिसे आप पोर्टफ़ोलियो में दिखा सकें।",
        "apply_kind_title": "Smart India Hackathon 2026 के लिए आवेदन करें",
        "apply_kind_desc": "कॉलेज टीम के साथ सत्यापित हैकाथॉन ट्रैक में जुड़ें।",
    },
    "bn": {
        "intro": "{name}-এর প্রোফাইল ({year}, {dept}) এবং {goal} লক্ষ্য অনুযায়ী আপনার জন্য স্পষ্ট কর্মপরিকল্পনা:",
        "step1_title": "মূল দক্ষতা মজবুত করুন",
        "step1_desc": "Python, REST APIs এবং আধুনিক AI/ওয়েব টুলস নিয়মিত অনুশীলন করুন।",
        "step2_title": "একটি বাস্তব মিনি প্রোজেক্ট তৈরি করুন",
        "step2_desc": "GitHub-এ স্পষ্ট README এবং ডেমোসহ একটি কার্যকর প্রোটোটাইপ প্রকাশ করুন।",
        "step3_title": "সঠিক সুযোগে আবেদন করুন",
        "step3_desc": "Smart India Hackathon 2026 এবং আপনার দক্ষতার সাথে মানানসই প্রোগ্রামে অংশ নিন।",
        "why_this": "আপনার {year} ({dept}) প্রোফাইল এবং {goal} লক্ষ্যের সাথে সরাসরি সামঞ্জস্য রেখে তৈরি।",
        "learn_kind_title": "Python Async ও REST APIs শিখুন",
        "learn_kind_desc": "এন্ডপয়েন্ট কল করা এবং JSON ডেটা প্রসেস করা আয়ত্ত করুন।",
        "build_kind_title": "GitHub README সহ ১টি AI এজেন্ট প্রোজেক্ট গড়ুন",
        "build_kind_desc": "পোর্টফোলিওতে দেখানোর মতো একটি লাইভ ডেমো তৈরি করুন।",
        "apply_kind_title": "Smart India Hackathon 2026 দলে যোগ দিন",
        "apply_kind_desc": "কলেজ টিমের সাথে সরাসরি অংশগ্রহণ করুন।",
    },
    "te": {
        "intro": "{name} ప్రొఫైల్ ({year}, {dept}) మరియు {goal} లక్ష్యం ఆధారంగా మీ కోసం స్పష్టమైన ప్రణాళిక:",
        "step1_title": "మౌలిక నైపుణ్యాలను బలోపేతం చేయండి",
        "step1_desc": "Python, REST APIs మరియు ఆధునిక AI టూల్స్‌లో ప్రాక్టికల్ పట్టు సాధించండి.",
        "step2_title": "ఒక చిన్న నిజమైన ప్రాజెక్ట్ నిర్మించండి",
        "step2_desc": "GitHub లో స్పష్టమైన README మరియు వర్కింగ్ డెమోతో ప్రాజెక్ట్ ప్రచురించండి.",
        "step3_title": "సరైన అవకాశాలకు దరఖాస్తు చేయండి",
        "step3_desc": "Smart India Hackathon 2026 మరియు మీ స్థాయికి సరిపోయే ఇంటర్న్‌షిప్‌లలో పాల్గొనండి.",
        "why_this": "మీ {year} ({dept}) నేపథ్యం మరియు {goal} లక్ష్యానికి అనుగుణంగా ఎంపిక చేయబడింది.",
        "learn_kind_title": "Python Async మరియు REST APIs నేర్చుకోండి",
        "learn_kind_desc": "API కాల్స్ మరియు JSON డేటా ప్రాసెసింగ్‌పై దృష్టి పెట్టండి.",
        "build_kind_title": "GitHub README తో ఒక AI ప్రాజెక్ట్ రూపొందించండి",
        "build_kind_desc": "మీ పోర్ట్‌ఫోలియో కోసం లైవ్ డెమో సిద్ధం చేయండి.",
        "apply_kind_title": "Smart India Hackathon 2026 కోసం దరఖాస్తు చేయండి",
        "apply_kind_desc": "కళాశాల బృందంతో కలిసి నమోదు చేసుకోండి.",
    },
    "mr": {
        "intro": "{name} यांच्या प्रोफाइल ({year}, {dept}) आणि {goal} ध्येयावर आधारित तुमची कृती योजना:",
        "step1_title": "मूलभूत कौशल्ये मजबूत करा",
        "step1_desc": "Python, REST APIs आणि आधुनिक वेब किंवा AI साधनांचा नियमित सराव करा.",
        "step2_title": "एक प्रत्यक्ष मिनी प्रोजेक्ट तयार करा",
        "step2_desc": "GitHub वर स्पष्ट README आणि वर्किंग डेमोसह प्रोटोटाइप प्रकाशित करा.",
        "step3_title": "योग्य संधींसाठी अर्ज करा",
        "step3_desc": "Smart India Hackathon 2026 आणि तुमच्या पातळीशी जुळणाऱ्या कार्यक्रमांत सहभागी व्हा.",
        "why_this": "तुमच्या {year} ({dept}) पार्श्वभूमीशी आणि {goal} उद्दिष्टाशी थेट सुसंगत.",
        "learn_kind_title": "Python Async आणि REST APIs शिका",
        "learn_kind_desc": "API कॉल्स आणि JSON डेटा हाताळण्याचा सराव करा.",
        "build_kind_title": "GitHub README सह एक छोटा AI प्रोजेक्ट बनवा",
        "build_kind_desc": "प्रत्यक्ष दाखवता येईल असा डेमो तयार करा.",
        "apply_kind_title": "Smart India Hackathon 2026 मध्ये सहभागी व्हा",
        "apply_kind_desc": "कॉलेज टीमसोबत अधिकृत ट्रॅकमध्ये नोंदणी करा.",
    },
    "ta": {
        "intro": "{name}-ன் சுயவிவரம் ({year}, {dept}) மற்றும் {goal} இலக்கின் அடிப்படையில் உங்கள் செயல் திட்டம்:",
        "step1_title": "அடிப்படைத் திறன்களை வலுப்படுத்துங்கள்",
        "step1_desc": "Python, REST APIs மற்றும் நவீன AI கருவிகளை நடைமுறையில் பயிற்சி செய்யுங்கள்.",
        "step2_title": "ஒரு சிறிய உண்மையான திட்டத்தை உருவாக்குங்கள்",
        "step2_desc": "GitHub-ல் தெளிவான README மற்றும் செயல்பாட்டு டெமோவுடன் பதிவிடுங்கள்.",
        "step3_title": "பொருத்தமான வாய்ப்புகளுக்கு விண்ணப்பியுங்கள்",
        "step3_desc": "Smart India Hackathon 2026 மற்றும் உங்கள் நிலைக்கேற்ற பயிற்சிகளில் பங்கேற்கவும்.",
        "why_this": "உங்கள் {year} ({dept}) பின்னணி மற்றும் {goal} இலக்குடன் நேரடியாகப் பொருந்தியது.",
        "learn_kind_title": "Python Async மற்றும் REST APIs கற்றுக்கொள்ளுங்கள்",
        "learn_kind_desc": "API அழைப்புகள் மற்றும் JSON தரவு கையாளுதலைப் பயிற்சி செய்யுங்கள்.",
        "build_kind_title": "GitHub README உடன் ஒரு AI திட்டம் உருவாக்குங்கள்",
        "build_kind_desc": "உங்கள் திறனைக் காட்டும் நேரடி டெமோவை வெளியிடுங்கள்.",
        "apply_kind_title": "Smart India Hackathon 2026-ல் சேருங்கள்",
        "apply_kind_desc": "கல்லூரி அணியுடன் பதிவு செய்யுங்கள்.",
    },
    "ur": {
        "intro": "{name} کی پروفائل ({year}، {dept}) اور {goal} ہدف کے مطابق آپ کے لیے واضح لائحہ عمل:",
        "step1_title": "بنیادی مہارتیں مضبوط کریں",
        "step1_desc": "Python، REST APIs اور جدید AI ٹولز کی عملی مشق کریں۔",
        "step2_title": "ایک چھوٹا حقیقی پروجیکٹ بنائیں",
        "step2_desc": "GitHub پر واضح README اور لائیو ڈیمو کے ساتھ پروٹوٹائپ شائع کریں۔",
        "step3_title": "مناسب مواقع کے لیے درخواست دیں",
        "step3_desc": "Smart India Hackathon 2026 اور اپنی سطح کے مطابق پروگرامز میں حصہ لیں۔",
        "why_this": "یہ رہنمائی آپ کے {year} ({dept}) تعلیمی پس منظر اور {goal} ہدف سے مطابقت رکھتی ہے۔",
        "learn_kind_title": "Python Async اور REST APIs سیکھیں",
        "learn_kind_desc": "API کالز اور JSON ڈیٹا پر کام کرنے کی مشق کریں۔",
        "build_kind_title": "GitHub README کے ساتھ ایک AI پروجیکٹ بنائیں",
        "build_kind_desc": "اپنے پورٹ فولیو کے لیے ایک قابلِ نمائش ڈیمو تیار کریں۔",
        "apply_kind_title": "Smart India Hackathon 2026 میں شامل ہوں",
        "apply_kind_desc": "کالج ٹیم کے ساتھ رجسٹریشن کریں۔",
    },
    "gu": {
        "intro": "{name} ની પ્રોફાઇલ ({year}, {dept}) અને {goal} લક્ષ્ય મુજબ તમારી સ્પષ્ટ કાર્ય-યોજના:",
        "step1_title": "મૂળભૂત કૌશલ્યો મજબૂત કરો",
        "step1_desc": "Python, REST APIs અને આધુનિક AI ટૂલ્સનો વ્યવહારુ અભ્યાસ કરો.",
        "step2_title": "એક નાનો વાસ્તવિક પ્રોજેક્ટ બનાવો",
        "step2_desc": "GitHub પર સ્પષ્ટ README અને લાઇવ ડેમો સાથે પ્રોટોટાઇપ મૂકો.",
        "step3_title": "યોગ્ય તકો માટે અરજી કરો",
        "step3_desc": "Smart India Hackathon 2026 અને તમારા સ્તરને અનુરૂપ પ્રોગ્રામ્સમાં જોડાઓ.",
        "why_this": "તમારી {year} ({dept}) પ્રોફાઇલ અને {goal} લક્ષ્ય સાથે સીધું સુસંગત.",
        "learn_kind_title": "Python Async અને REST APIs શીખો",
        "learn_kind_desc": "API કોલ્સ અને JSON ડેટા પ્રોસેસિંગનો અભ્યાસ કરો.",
        "build_kind_title": "GitHub README સાથે 1 AI પ્રોજેક્ટ બનાવો",
        "build_kind_desc": "તમારા પોર્ટફોલિયો માટે વર્કિંગ ડેમો તૈયાર કરો.",
        "apply_kind_title": "Smart India Hackathon 2026 માં જોડાઓ",
        "apply_kind_desc": "કોલેજ ટીમ સાથે રજિસ્ટ્રેશન કરો.",
    },
    "kn": {
        "intro": "{name} ಅವರ ಪ್ರೊಫೈಲ್ ({year}, {dept}) ಮತ್ತು {goal} ಗುರಿಯ ಆಧಾರದ ಮೇಲೆ ನಿಮ್ಮ ಕಾರ್ಯಯೋಜನೆ:",
        "step1_title": "ಮೂಲಭೂತ ಕೌಶಲ್ಯಗಳನ್ನು ಬಲಪಡಿಸಿ",
        "step1_desc": "Python, REST APIs ಮತ್ತು ಆಧುನಿಕ AI ಪರಿಕರಗಳ ಪ್ರಾಯೋಗಿಕ ಅಭ್ಯಾಸ ಮಾಡಿ.",
        "step2_title": "ಒಂದು ಸಣ್ಣ ನೈಜ ಪ್ರಾಜೆಕ್ಟ್ ನಿರ್ಮಿಸಿ",
        "step2_desc": "GitHub ನಲ್ಲಿ ಸ್ಪಷ್ಟವಾದ README ಮತ್ತು ಲೈವ್ ಡೆಮೊ ಜೊತೆ ಪ್ರಕಟಿಸಿ.",
        "step3_title": "ಸೂಕ್ತ ಅವಕಾಶಗಳಿಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ",
        "step3_desc": "Smart India Hackathon 2026 ಮತ್ತು ನಿಮ್ಮ ಮಟ್ಟಕ್ಕೆ ಸರಿಹೊಂದುವ ಕಾರ್ಯಕ್ರಮಗಳಲ್ಲಿ ಭಾಗವಹಿಸಿ.",
        "why_this": "ನಿಮ್ಮ {year} ({dept}) ಪ್ರೊಫೈಲ್ ಮತ್ತು {goal} ಗುರಿಗೆ ನೇರವಾಗಿ ಹೊಂದಿಕೆಯಾಗಿದೆ.",
        "learn_kind_title": "Python Async ಮತ್ತು REST APIs ಕಲಿಯಿರಿ",
        "learn_kind_desc": "API ಕರೆಗಳು ಮತ್ತು JSON ಡೇಟಾ ನಿರ್ವಹಣೆಯನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ.",
        "build_kind_title": "GitHub README ಜೊತೆ 1 AI ಪ್ರಾಜೆಕ್ಟ್ ನಿರ್ಮಿಸಿ",
        "build_kind_desc": "ನಿಮ್ಮ ಪೋರ್ಟ್‌ಫೋಲಿಯೋಗಾಗಿ ವರ್ಕಿಂಗ್ ಡೆಮೊ ಸಿದ್ಧಪಡಿಸಿ.",
        "apply_kind_title": "Smart India Hackathon 2026 ಗೆ ಸೇರಿ",
        "apply_kind_desc": "ಕಾಲೇಜು ತಂಡದೊಂದಿಗೆ ನೋಂದಾಯಿಸಿ.",
    },
    "ml": {
        "intro": "{name}-ന്റെ പ്രൊഫൈലും ({year}, {dept}) {goal} ലക്ഷ്യവും അടിസ്ഥാനമാക്കിയുള്ള പ്രവർത്തന പദ്ധതി:",
        "step1_title": "അടിസ്ഥാന നൈപുണ്യങ്ങൾ ശക്തിപ്പെടുത്തുക",
        "step1_desc": "Python, REST APIs, ആധുനിക AI ടൂളുകൾ എന്നിവ പ്രായോഗികമായി പരിശീലിക്കുക.",
        "step2_title": "ഒരു ചെറിയ യഥാർത്ഥ പ്രോജക്റ്റ് നിർമ്മിക്കുക",
        "step2_desc": "GitHub-ൽ വ്യക്തമായ README-ഉം ഡെമോയും സഹിതം പ്രോട്ടോടൈപ്പ് പ്രസിദ്ധീകരിക്കുക.",
        "step3_title": "അനുയോജ്യമായ അവസരങ്ങൾക്ക് അപേക്ഷിക്കുക",
        "step3_desc": "Smart India Hackathon 2026 പോലെയുള്ള പ്രോഗ്രാമുകളിൽ പങ്കെടുക്കുക.",
        "why_this": "നിങ്ങളുടെ {year} ({dept}) പശ്ചാത്തലത്തിനും {goal} ലക്ഷ്യത്തിനും അനുയോജ്യമായി തയ്യാറാക്കിയത്.",
        "learn_kind_title": "Python Async & REST APIs പഠിക്കുക",
        "learn_kind_desc": "API കോളുകളും JSON ഡാറ്റയും കൈകാര്യം ചെയ്യാൻ പരിശീലിക്കുക.",
        "build_kind_title": "GitHub README-ഉള്ള ഒരു AI പ്രോജക്റ്റ് നിർമ്മിക്കുക",
        "build_kind_desc": "പോർട്ട്‌ഫോളിയോയിൽ കാണിക്കാൻ കഴിയുന്ന ഒരു ലൈവ് ഡെമോ തയ്യാറാക്കുക.",
        "apply_kind_title": "Smart India Hackathon 2026-ൽ ചേരുക",
        "apply_kind_desc": "കോളേജ് ടീമിനൊപ്പം രജിസ്റ്റർ ചെയ്യുക.",
    },
    "or": {
        "intro": "{name} ଙ୍କ ପ୍ରୋଫାଇଲ୍ ({year}, {dept}) ଏବଂ {goal} ଲକ୍ଷ୍ୟ ଅନୁସାରେ ଆପଣଙ୍କ ପାଇଁ ସ୍ପଷ୍ଟ ଯୋଜନା:",
        "step1_title": "ମୌଳିକ ଦକ୍ଷତା ସୁଦୃଢ଼ କରନ୍ତୁ",
        "step1_desc": "Python, REST APIs ଏବଂ ଆଧୁନିକ AI ଟୁଲ୍ସର ପ୍ରାକ୍ଟିକାଲ୍ ଅଭ୍ୟାସ କରନ୍ତୁ।",
        "step2_title": "ଏକ କ୍ଷୁଦ୍ର ବାସ୍ତବ ପ୍ରୋଜେକ୍ଟ ତିଆରି କରନ୍ତୁ",
        "step2_desc": "GitHub ରେ ସ୍ପଷ୍ଟ README ଏବଂ ଡେମୋ ସହିତ ପ୍ରୋଟୋଟାଇପ୍ ପ୍ରକାଶ କରନ୍ତୁ।",
        "step3_title": "ସଠିକ୍ ସୁଯୋଗ ପାଇଁ ଆବେଦନ କରନ୍ତୁ",
        "step3_desc": "Smart India Hackathon 2026 ଏବଂ ଉପଯୁକ୍ତ ପ୍ରୋଗ୍ରାମରେ ଅଂଶଗ୍ରହଣ କରନ୍ତୁ।",
        "why_this": "ଆପଣଙ୍କ {year} ({dept}) ପ୍ରୋଫାଇଲ୍ ଏବଂ {goal} ଲକ୍ଷ୍ୟ ସହିତ ସିଧାସଳଖ ମେଳ ଖାଉଛି।",
        "learn_kind_title": "Python Async ଏବଂ REST APIs ଶିଖନ୍ତୁ",
        "learn_kind_desc": "API କଲ୍ ଏବଂ JSON ଡାଟା ପରିଚାଳନା ଶିଖନ୍ତୁ।",
        "build_kind_title": "GitHub README ସହିତ 1ଟି AI ପ୍ରୋଜେକ୍ଟ ଗଢ଼ନ୍ତୁ",
        "build_kind_desc": "ପୋର୍ଟଫୋଲିଓ ପାଇଁ ଏକ ଲାଇଭ୍ ଡେମୋ ତିଆରି କରନ୍ତୁ।",
        "apply_kind_title": "Smart India Hackathon 2026 ରେ ଯୋଗ ଦିଅନ୍ତୁ",
        "apply_kind_desc": "କଲେଜ ଟିମ୍ ସହିତ ପଞ୍ଜୀକରଣ କରନ୍ତୁ।",
    },
    "pa": {
        "intro": "{name} ਦੀ ਪ੍ਰੋਫਾਈਲ ({year}, {dept}) ਅਤੇ {goal} ਟੀਚੇ ਦੇ ਆਧਾਰ 'ਤੇ ਤੁਹਾਡੀ ਕਾਰਜ ਯੋਜਨਾ:",
        "step1_title": "ਬੁਨਿਆਦੀ ਹੁਨਰ ਮਜ਼ਬੂਤ ਕਰੋ",
        "step1_desc": "Python, REST APIs ਅਤੇ ਆਧੁਨਿਕ AI ਟੂਲਸ ਦਾ ਅਮਲੀ ਅਭਿਆਸ ਕਰੋ।",
        "step2_title": "ਇੱਕ ਛੋਟਾ ਅਸਲੀ ਪ੍ਰੋਜੈਕਟ ਬਣਾਓ",
        "step2_desc": "GitHub ਉੱਤੇ ਸਪੱਸ਼ਟ README ਅਤੇ ਲਾਈਵ ਡੈਮੋ ਦੇ ਨਾਲ ਪ੍ਰੋਟੋਟਾਈਪ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ।",
        "step3_title": "ਢੁੱਕਵੇਂ ਮੌਕਿਆਂ ਲਈ ਅਪਲਾਈ ਕਰੋ",
        "step3_desc": "Smart India Hackathon 2026 ਅਤੇ ਆਪਣੇ ਪੱਧਰ ਦੇ ਪ੍ਰੋਗਰਾਮਾਂ ਵਿੱਚ ਭਾਗ ਲਓ।",
        "why_this": "ਤੁਹਾਡੀ {year} ({dept}) ਪ੍ਰੋਫਾਈਲ ਅਤੇ {goal} ਟੀਚੇ ਨਾਲ ਸਿੱਧਾ ਮੇਲ ਖਾਂਦਾ ਹੈ।",
        "learn_kind_title": "Python Async ਅਤੇ REST APIs ਸਿੱਖੋ",
        "learn_kind_desc": "API ਕਾਲਾਂ ਅਤੇ JSON ਡੇਟਾ ਸੰਭਾਲਣਾ ਸਿੱਖੋ।",
        "build_kind_title": "GitHub README ਨਾਲ 1 AI ਪ੍ਰੋਜੈਕਟ ਬਣਾਓ",
        "build_kind_desc": "ਪੋਰਟਫੋਲੀਓ ਲਈ ਵਰਕਿੰਗ ਡੈਮੋ ਤਿਆਰ ਕਰੋ।",
        "apply_kind_title": "Smart India Hackathon 2026 ਵਿੱਚ ਸ਼ਾਮਲ ਹੋਵੋ",
        "apply_kind_desc": "ਕਾਲਜ ਟੀਮ ਨਾਲ ਰਜਿਸਟਰ ਕਰੋ।",
    },
    "as": {
        "intro": "{name}-ৰ প্ৰফাইল ({year}, {dept}) আৰু {goal} লক্ষ্যৰ ভিত্তিত আপোনাৰ বাবে স্পষ্ট কৰ্ম-আঁচনি:",
        "step1_title": "মূল দক্ষতা মজবুত কৰক",
        "step1_desc": "Python, REST APIs আৰু আধুনিক AI সঁজুলিসমূহৰ ব্যৱহাৰিক অনুশীলন কৰক।",
        "step2_title": "এটা সৰু বাস্তৱ প্ৰজেক্ট নিৰ্মাণ কৰক",
        "step2_desc": "GitHub-ত স্পষ্ট README আৰু লাইভ ডেম’সহ এটা প্ৰট’টাইপ প্ৰকাশ কৰক।",
        "step3_title": "উপযুক্ত সুযোগৰ বাবে আবেদন কৰক",
        "step3_desc": "Smart India Hackathon 2026 আৰু আপোনাৰ স্তৰৰ উপযোগী কাৰ্যসূচীত অংশগ্ৰহণ কৰক।",
        "why_this": "আপোনাৰ {year} ({dept}) পটভূমি আৰু {goal} লক্ষ্যৰ সৈতে পোনপটীয়াকৈ সংগতিপূৰ্ণ।",
        "learn_kind_title": "Python Async আৰু REST APIs শিকক",
        "learn_kind_desc": "API কল আৰু JSON তথ্য প্ৰক্ৰিয়াকৰণৰ অনুশীলন কৰক।",
        "build_kind_title": "GitHub README সহ ১টা AI প্ৰজেক্ট বনাওক",
        "build_kind_desc": "প’ৰ্টফলিঅ’ত দেখুৱাব পৰা এটা ডেম’ তৈয়াৰ কৰক।",
        "apply_kind_title": "Smart India Hackathon 2026-ত যোগদান কৰক",
        "apply_kind_desc": "কলেজ দলৰ সৈতে নাম পঞ্জীয়ন কৰক।",
    },
    "mai": {
        "intro": "{name} केर प्रोफाइल ({year}, {dept}) आ {goal} लक्ष्य केँ ध्यान मे राखि स्पष्ट कार्य-योजना:",
        "step1_title": "आधारभूत कौशल मजबूत करू",
        "step1_desc": "Python, REST APIs आ आधुनिक AI टूल्स केर व्यावहारिक अभ्यास करू।",
        "step2_title": "एक छोट वास्तविक प्रोजेक्ट बनाउ",
        "step2_desc": "GitHub पर स्पष्ट README आ लाइव डेमो केर संग प्रोटोटाइप प्रकाशित करू।",
        "step3_title": "सही अवसर मे आवेदन करू",
        "step3_desc": "Smart India Hackathon 2026 आ उपयुक्त इंटर्नशिप मे भाग लिअ।",
        "why_this": "अहाँक {year} ({dept}) प्रोफाइल आ {goal} लक्ष्य सँ सीधा जुड़ल अछि।",
        "learn_kind_title": "Python Async आ REST APIs सीखू",
        "learn_kind_desc": "API कॉल आ JSON डेटा प्रबंधन केर अभ्यास करू।",
        "build_kind_title": "GitHub README संग 1 AI प्रोजेक्ट बनाउ",
        "build_kind_desc": "पोर्टफोलियो लेल एक वर्किंग डेमो तैयार करू।",
        "apply_kind_title": "Smart India Hackathon 2026 मे जुड़ू",
        "apply_kind_desc": "कॉलेज टीम संग पंजीकरण करू।",
    },
    "sa": {
        "intro": "{name} महोदयस्य विवरणम् ({year}, {dept}) तथा {goal} लक्ष्यम् आधारीकृत्य स्पष्टा कार्ययोजना:",
        "step1_title": "मूलकौशलानि दृढीकुरुत",
        "step1_desc": "Python, REST APIs तथा आधुनिकानि AI साधनानि व्यावहारिकतया अभ्यसत।",
        "step2_title": "एकं लघु वास्तविकं प्रकल्पं निर्मात",
        "step2_desc": "GitHub मध्ये स्पष्टेन README सह कार्यक्षमं प्रारूपं प्रकाशयत।",
        "step3_title": "योग्येषु अवसरेषु आवेदनं कुरुत",
        "step3_desc": "Smart India Hackathon 2026 तथा छात्रकार्यक्रमेषु भागं गृह्णीत।",
        "why_this": "भवतः {year} ({dept}) परिचयेन {goal} लक्ष्येण च साक्षात् सम्बद्धम्।",
        "learn_kind_title": "Python Async तथा REST APIs पठत",
        "learn_kind_desc": "API प्रयोगं JSON दत्तांशप्रबन्धनं च शिक्षत।",
        "build_kind_title": "GitHub README सहितम् एकं AI प्रकल्पं रचयत",
        "build_kind_desc": "प्रदर्शनाय योग्यं सजीवं निदर्शनं निर्मात।",
        "apply_kind_title": "Smart India Hackathon 2026 मध्ये प्रविशत",
        "apply_kind_desc": "महाविद्यालयदलेन सह पञ्जीकरणं कुरुत।",
    },
    "sat": {
        "intro": "{name} ᱟᱜ ᱯᱨᱚᱯᱷᱟᱭᱤᱞ ({year}, {dept}) ᱟᱨ {goal} ᱡᱚᱥ ᱞᱮᱠᱟᱛᱮ ᱠᱟᱹᱢᱤ ᱦᱚᱨᱟ:",
        "step1_title": "ᱢᱩᱞ ᱥᱤᱠᱷᱱᱟᱹᱛ ᱠᱮᱴᱮᱡ ᱢᱮ",
        "step1_desc": "Python, REST APIs ᱟᱨ AI ᱴᱩᱞᱥ ᱨᱮᱱᱟᱜ ᱵᱮᱵᱷᱟᱨᱤᱠ ᱥᱮᱪᱮᱫ ᱦᱟᱛᱟᱣ ᱢᱮ ᱾",
        "step2_title": "ᱢᱤᱫ ᱦᱩᱰᱤᱧ ᱯᱨᱚᱡᱮᱠᱴ ᱛᱮᱭᱟᱨ ᱢᱮ",
        "step2_desc": "GitHub ᱨᱮ README ᱟᱨ ᱞᱟᱭᱤᱵᱷ ᱰᱮᱢᱚ ᱥᱟᱶ ᱯᱨᱚᱡᱮᱠᱴ ᱥᱚᱫᱚᱨ ᱢᱮ ᱾",
        "step3_title": "ᱥᱟᱹᱦᱤ ᱫᱟᱣ ᱠᱚᱨᱮ ᱟᱨᱡᱤ ᱢᱮ",
        "step3_desc": "Smart India Hackathon 2026 ᱟᱨ ᱤᱱᱴᱟᱨᱱᱥᱤᱯ ᱠᱚᱨᱮ ᱥᱮᱞᱮᱫ ᱢᱮ ᱾",
        "why_this": "ᱟᱢᱟᱜ {year} ({dept}) ᱯᱨᱚᱯᱷᱟᱭᱤᱞ ᱟᱨ {goal} ᱡᱚᱥ ᱥᱟᱶ ᱥᱚᱡᱷᱮ ᱡᱚᱲᱟᱣ ᱢᱮᱱᱟᱜᱼᱟ ᱾",
        "learn_kind_title": "Python Async ᱟᱨ REST APIs ᱥᱮᱪᱮᱫ ᱢᱮ",
        "learn_kind_desc": "API ᱟᱨ JSON ᱰᱮᱴᱟ ᱵᱮᱵᱷᱟᱨ ᱪᱮᱫ ᱢᱮ ᱾",
        "build_kind_title": "GitHub README ᱥᱟᱶ 1 AI ᱯᱨᱚᱡᱮᱠᱴ ᱵᱮᱱᱟᱣ ᱢᱮ",
        "build_kind_desc": "ᱰᱮᱢᱚ ᱞᱟᱹᱜᱤᱫ ᱢᱤᱫ ᱠᱟᱹᱢᱤᱭᱟᱹ ᱯᱨᱚᱡᱮᱠᱴ ᱥᱟᱯᱲᱟᱣ ᱢᱮ ᱾",
        "apply_kind_title": "Smart India Hackathon 2026 ᱨᱮ ᱥᱮᱞᱮᱫ ᱢᱮ",
        "apply_kind_desc": "ᱠᱚᱞᱮᱡᱽ ᱫᱚᱞ ᱥᱟᱶ ᱨᱮᱡᱤᱥᱴᱟᱨ ᱢᱮ ᱾",
    },
    "ks": {
        "intro": "{name} سٕنٛدِ پروفائل ({year}، {dept}) تہٕ {goal} مقصد مطابق واضح منصوبہٕ:",
        "step1_title": "بنیادی مہارتہٕ مضبوط کٔرِو",
        "step1_desc": "Python، REST APIs تہٕ جدید AI ٹولز ہٕنٛز عملی مشق کٔرِو۔",
        "step2_title": "اکھ لۄکٹ اصلی پروجیکٹ بناوِو",
        "step2_desc": "GitHub پیٹھہٕ واضح README تہٕ لائیو ڈیمو سٟتؠ پروٹوٹائپ شائع کٔرِو۔",
        "step3_title": "مناسب موقعن خٲطرٕ درخواست دِیو",
        "step3_desc": "Smart India Hackathon 2026 تہٕ پننہِ سطحہٕ مطابق پروگرامن منٛز حصہٕ نِیو۔",
        "why_this": "یہِ رہنمائی چھےٚ تہٕنٛدِ {year} ({dept}) پروفائل تہٕ {goal} مقصد سٟتؠ مطابقت تھاوان۔",
        "learn_kind_title": "Python Async تہٕ REST APIs ہیچھِو",
        "learn_kind_desc": "API کال تہٕ JSON ڈیٹا سنبھالنٕچ مشق کٔرِو۔",
        "build_kind_title": "GitHub README سٟتؠ اکھ AI پروجیکٹ بناوِو",
        "build_kind_desc": "پننہِ پورٹ فولیو خٲطرٕ اکھ لائیو ڈیمو تیار کٔرِو۔",
        "apply_kind_title": "Smart India Hackathon 2026 منٛز شٲمل گٔژھِو",
        "apply_kind_desc": "کالج ٹیم سٟتؠ رجسٹریشن کٔرِو۔",
    },
    "ne": {
        "intro": "{name} को प्रोफाइल ({year}, {dept}) र {goal} लक्ष्यअनुसार स्पष्ट कार्ययोजना:",
        "step1_title": "आधारभूत सीप मजबुत बनाउनुहोस्",
        "step1_desc": "Python, REST APIs र आधुनिक AI उपकरणहरूको व्यावहारिक अभ्यास गर्नुहोस्।",
        "step2_title": "एउटा सानो वास्तविक प्रोजेक्ट बनाउनुहोस्",
        "step2_desc": "GitHub मा स्पष्ट README र लाइभ डेमोसहित प्रोटोटाइप प्रकाशित गर्नुहोस्।",
        "step3_title": "उपयुक्त अवसरहरूमा आवेदन दिनुहोस्",
        "step3_desc": "Smart India Hackathon 2026 र तपाईंको स्तरअनुसारका कार्यक्रममा सहभागी हुनुहोस्।",
        "why_this": "तपाईंको {year} ({dept}) पृष्ठभूमि र {goal} लक्ष्यसँग सिधै मेल खाने भएकाले चयन गरिएको।",
        "learn_kind_title": "Python Async र REST APIs सिक्नुहोस्",
        "learn_kind_desc": "API कल र JSON डेटा प्रक्रिया गर्ने अभ्यास गर्नुहोस्।",
        "build_kind_title": "GitHub README सहित १ AI प्रोजेक्ट बनाउनुहोस्",
        "build_kind_desc": "पोर्टफोलियोका लागि कार्यशील डेमो तयार पार्नुहोस्।",
        "apply_kind_title": "Smart India Hackathon 2026 मा जोडिनुहोस्",
        "apply_kind_desc": "कलेज टोलीसँग दर्ता गर्नुहोस्।",
    },
    "kok": {
        "intro": "{name} च्या प्रोफायलाप्रमाण ({year}, {dept}) आनी {goal} ध्येयाक अनुसरून तुमची कार्य-येवजण:",
        "step1_title": "मूळ कौशल्यां मजबूत करात",
        "step1_desc": "Python, REST APIs आनी आधुनिक AI साधनांचो प्रत्यक्ष सराव करात.",
        "step2_title": "एक ल्हान खरो प्रोजेक्ट तयार करात",
        "step2_desc": "GitHub चेर स्पष्ट README आनी लायव्ह डेमो सह प्रोटोटायप उजवाडात.",
        "step3_title": "योग्य संधींक अर्ज करात",
        "step3_desc": "Smart India Hackathon 2026 आनी तुमच्या पातळेच्या कार्यावळींनी वांटो घेयात.",
        "why_this": "तुमच्या {year} ({dept}) पार्श्वभूमीक आनी {goal} उद्दिष्टाक थेट जुळपी.",
        "learn_kind_title": "Python Async आनी REST APIs शिकात",
        "learn_kind_desc": "API कॉल्स आनी JSON डेटा हाताळपाचो सराव करात.",
        "build_kind_title": "GitHub README सह एक AI प्रोजेक्ट घडयात",
        "build_kind_desc": "दाखोवपा सारको वर्किंग डेमो तयार करात.",
        "apply_kind_title": "Smart India Hackathon 2026 त सहभागी जायात",
        "apply_kind_desc": "कॉलेज पंगडा वांगडा नोंदणी करात.",
    },
    "sd": {
        "intro": "{name} جي پروفائل ({year}، {dept}) ۽ {goal} مقصد مطابق توهان لاءِ واضح رٿابندي:",
        "step1_title": "بنيادي مهارتون مضبوط ڪريو",
        "step1_desc": "Python، REST APIs ۽ جديد AI اوزارن جي عملي مشق ڪريو.",
        "step2_title": "هڪ ننڍڙو حقيقي پروجيڪٽ ٺاهيو",
        "step2_desc": "GitHub تي واضح README ۽ لائيو ڊيمو سان پروٽوٽائپ شايع ڪريو.",
        "step3_title": "مناسب موقعن لاءِ درخواست ڏيو",
        "step3_desc": "Smart India Hackathon 2026 ۽ پنهنجي سطح جي پروگرامن ۾ حصو وٺو.",
        "why_this": "توهان جي {year} ({dept}) پروفائل ۽ {goal} مقصد سان سڌو سنئون لاڳاپيل آهي.",
        "learn_kind_title": "Python Async ۽ REST APIs سکو",
        "learn_kind_desc": "API ڪالز ۽ JSON ڊيٽا سنڀالڻ جي مشق ڪريو.",
        "build_kind_title": "GitHub README سان هڪ AI پروجيڪٽ ٺاهيو",
        "build_kind_desc": "پنهنجي پورٽ فوليو لاءِ لائيو ڊيمو تيار ڪريو.",
        "apply_kind_title": "Smart India Hackathon 2026 ۾ شامل ٿيو",
        "apply_kind_desc": "ڪاليج ٽيم سان رجسٽريشن ڪرايو.",
    },
    "doi": {
        "intro": "{name} दे प्रोफाइल ({year}, {dept}) ते {goal} लक्ष्य दे आधार उप्पर तुंदा स्पष्ट कारज-प्लान:",
        "step1_title": "बुनियादी कौशल मजबूत करो",
        "step1_desc": "Python, REST APIs ते आधुनिक AI साधने दा व्यावहारिक अभ्यास करो।",
        "step2_title": "इक निका असल प्रोजेक्ट बनाओ",
        "step2_desc": "GitHub उप्पर साफ README ते लाइव डेमो कन्नै प्रोटोटाइप पाओ।",
        "step3_title": "सही मौकें आस्तै अर्जी देओ",
        "step3_desc": "Smart India Hackathon 2026 ते अपने स्तर दे प्रोग्रामें च हिस्सा लैओ।",
        "why_this": "तुंदे {year} ({dept}) प्रोफाइल ते {goal} लक्ष्य कन्नै सीधा मेल खांदा ऐ।",
        "learn_kind_title": "Python Async ते REST APIs सिखो",
        "learn_kind_desc": "API कॉल ते JSON डेटा संभालने दा अभ्यास करो।",
        "build_kind_title": "GitHub README कन्नै 1 AI प्रोजेक्ट बनाओ",
        "build_kind_desc": "पोर्टफोलियो आस्तै वर्किंग डेमो तैयार करो।",
        "apply_kind_title": "Smart India Hackathon 2026 च शामिल होओ",
        "apply_kind_desc": "कॉलेज टीम कन्नै रजिस्ट्रेशन करो।",
    },
    "mni": {
        "intro": "{name}-গী প্রোফাইল ({year}, {dept}) অমসুং {goal} পান্দমদা য়ুম্ফম ওইবা অদোমগী থবক্কী প্লান:",
        "step1_title": "মরুওইবা হৈ-শিংবা কনখৎহল্লু",
        "step1_desc": "Python, REST APIs অমসুং অনৌবা AI টুলশিংগী প্রেক্তিকেল প্রেক্তিস তৌয়ু।",
        "step2_title": "অপিকপা অশেংবা প্রোজেক্ত অমা শেম্মু",
        "step2_desc": "GitHub-তা ময়েক শেংবা README অমসুং লাইভ দেমোগা লোইননা প্রোতোতাইপ ফোঙউ।",
        "step3_title": "চান্নবা খুদোংচাবশিংদা এপ্লাই তৌয়ু",
        "step3_desc": "Smart India Hackathon 2026 অমসুং অদোমগী থাক্তা চান্নবা প্রোগ্রামশিংদা শরুক য়ায়ু।",
        "why_this": "অদোমগী {year} ({dept}) প্রোফাইল অমসুং {goal} পান্দমগা হੱਕথেংননা চান্নহনবনি।",
        "learn_kind_title": "Python Async অমসুং REST APIs তম্মু",
        "learn_kind_desc": "API কোল অমসুং JSON দেতা প্রোসেস তৌবা তম্মু।",
        "build_kind_title": "GitHub README লোইননা AI প্রোজেক্ত অমা শেম্মু",
        "build_kind_desc": "পোর্তফোলিওগী ওইনা উৎপা য়াবা লাইভ দেমো অমা শেম্মু।",
        "apply_kind_title": "Smart India Hackathon 2026-তা শরুক য়ায়ু",
        "apply_kind_desc": "কোলেজ তিমগা লোইননা রেজিস্তার তৌয়ু।",
    },
    "brx": {
        "intro": "{name}-नि प्रफाइल ({year}, {dept}) आरो {goal} थांखिनि सायाव सोनारनानै नोंथांनि हाबाफारि:",
        "step1_title": "गुदि रोंगौथिखौ गोख्रों खालाम",
        "step1_desc": "Python, REST APIs आरो गोदान AI टुलफोरनि बाहायथि सोलों।",
        "step2_title": "मोनसे फिसा नंगुबै प्रजेक्ट बानाय",
        "step2_desc": "GitHub-आव रोखा README आरो लाइभ डेम'जों प्रट'टाइप फोसाव।",
        "step3_title": "मोजां खाबुफोरनि थाखाय आरज गाब",
        "step3_desc": "Smart India Hackathon 2026 आरो नोंथांनि थाखोनि हाबाफारियाव बाहागो ला।",
        "why_this": "नोंथांनि {year} ({dept}) प्रफाइल आरो {goal} थांखिजों थोंजों गोरोबहोनाय जादों।",
        "learn_kind_title": "Python Async आरो REST APIs सोलों",
        "learn_kind_desc": "API कल आरो JSON डेटा सामलायनाय सोलों।",
        "build_kind_title": "GitHub README जों 1 AI प्रजेक्ट बानाय",
        "build_kind_desc": "पर्टफलिअनि थाखाय मोजां डेम' थियारि खालाम।",
        "apply_kind_title": "Smart India Hackathon 2026 आव बाहागो ला",
        "apply_kind_desc": "कलेज दोलोजों मुं थिसन।",
    },
    "hinglish": {
        "intro": "{name} ke profile ({year}, {dept}) aur {goal} goal ke hisaab se aapka clear action plan:",
        "step1_title": "Core Skills Strong Karein",
        "step1_desc": "Python, REST APIs aur modern AI tools ka hands-on practice karein.",
        "step2_title": "Ek Real Mini Project Banayein",
        "step2_desc": "GitHub par clean README aur live demo ke saath apna prototype publish karein.",
        "step3_title": "Sahi Opportunities Me Apply Karein",
        "step3_desc": "Smart India Hackathon 2026 aur apne level ke internships me participate karein.",
        "why_this": "Yeh aapke {year} ({dept}) background aur {goal} goal ke saath directly match karta hai.",
        "learn_kind_title": "Python Async aur REST APIs Seekhein",
        "learn_kind_desc": "API endpoints call karna aur structured JSON handle karna practice karein.",
        "build_kind_title": "GitHub README ke saath 1 AI Agent Project Banayein",
        "build_kind_desc": "Ek working demo banayein jisse portfolio me dikha sakein.",
        "apply_kind_title": "Smart India Hackathon 2026 Team Join Karein",
        "apply_kind_desc": "Apni college team ke saath register karein.",
    },
}


def build_localized_guidance(
    lang_code: str,
    dna: dict[str, Any],
    signal_title: str | None = None,
) -> dict[str, Any] | None:
    """Return localized deterministic guidance for any of the 22 Indian languages + Hinglish."""
    pack = LOCALIZED_GUIDANCE.get(lang_code)
    if not pack:
        return None

    name = dna.get("name", "Student")
    year = dna.get("academic_year") or "2nd Year"
    dept = dna.get("department") or "Computer Science"
    goal = dna.get("goal") or dna.get("career_goal") or "internship"

    intro = pack["intro"].format(name=name, year=year, dept=dept, goal=goal)
    if signal_title:
        intro = f"{intro} ({signal_title})"

    content = (
        f"{intro}\n\n"
        f"1. **{pack['step1_title']}**: {pack['step1_desc']}\n"
        f"2. **{pack['step2_title']}**: {pack['step2_desc']}\n"
        f"3. **{pack['step3_title']}**: {pack['step3_desc']}"
    )
    why_this = pack["why_this"].format(name=name, year=year, dept=dept, goal=goal)
    proposals = [
        {"kind": "learn", "title": pack["learn_kind_title"], "description": pack["learn_kind_desc"], "opportunity_id": None},
        {"kind": "build", "title": pack["build_kind_title"], "description": pack["build_kind_desc"], "opportunity_id": None},
        {"kind": "apply", "title": pack["apply_kind_title"], "description": pack["apply_kind_desc"], "opportunity_id": "opp-001"},
    ]
    return {
        "content": content,
        "why_this": why_this,
        "action_proposals": proposals,
        "opportunity_ids": ["opp-001", "opp-003", "opp-002"],
    }
