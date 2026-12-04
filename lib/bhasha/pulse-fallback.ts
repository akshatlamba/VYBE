// ==============================================================================
// Multilingual Deterministic Guidance Generator (22 Scheduled Indian Languages + Hinglish + English)
// Mirrors backend multilingual fallback so both FastAPI offline mode and Next.js proxy
// respond in the exact selected or detected language across all 22 languages.
// ==============================================================================

import { ActionProposal } from "@/lib/ai/provider";
import { StudentProfile } from "@/lib/data/mock-db";

interface LocalizedPack {
  intro: (name: string, year: string, dept: string, goal: string) => string;
  steps: [string, string, string];
  why: (year: string, dept: string, goal: string) => string;
  learn: [string, string];
  build: [string, string];
  apply: [string, string];
}

const PACKS: Record<string, LocalizedPack> = {
  hi: {
    intro: (name, year, dept, goal) => `${name} के प्रोफ़ाइल (${year}, ${dept}) और ${goal} लक्ष्य के आधार पर स्पष्ट कार्य-योजना:`,
    steps: [
      "1. **बुनियादी कौशल मज़बूत करें**: Python, REST APIs और आधुनिक AI टूल्स का व्यावहारिक अभ्यास करें।",
      "2. **एक वास्तविक प्रोजेक्ट बनाएँ**: GitHub पर स्पष्ट README और लाइव डेमो के साथ प्रोटोटाइप प्रकाशित करें।",
      "3. **सही अवसरों में आवेदन करें**: Smart India Hackathon 2026 और अपने स्तर की इंटर्नशिप में भाग लें।",
    ],
    why: (year, dept, goal) => `आपकी ${year} (${dept}) प्रोफ़ाइल और ${goal} लक्ष्य से सीधे मेल खाने के कारण तैयार किया गया।`,
    learn: ["Python Async और REST APIs का अभ्यास करें", "API कॉलिंग और JSON डेटा प्रोसेसिंग सीखें।"],
    build: ["GitHub README के साथ 1 मिनी AI प्रोजेक्ट बनाएँ", "पोर्टफ़ोलियो में दिखाने के लिए वर्किंग डेमो बनाएँ।"],
    apply: ["Smart India Hackathon 2026 में आवेदन करें", "कॉलेज टीम के साथ सत्यापित ट्रैक में जुड़ें।"],
  },
  bn: {
    intro: (name, year, dept, goal) => `${name}-এর প্রোফাইল (${year}, ${dept}) এবং ${goal} লক্ষ্য অনুযায়ী স্পষ্ট কর্মপরিকল্পনা:`,
    steps: [
      "1. **মূল দক্ষতা মজবুত করুন**: Python, REST APIs এবং আধুনিক AI টুলস নিয়মিত অনুশীলন করুন।",
      "2. **একটি বাস্তব প্রোজেক্ট তৈরি করুন**: GitHub-এ স্পষ্ট README এবং লাইভ ডেমোসহ প্রোটোটাইপ প্রকাশ করুন।",
      "3. **সঠিক সুযোগে আবেদন করুন**: Smart India Hackathon 2026 এবং উপযুক্ত প্রোগ্রামে অংশ নিন।",
    ],
    why: (year, dept, goal) => `আপনার ${year} (${dept}) প্রোফাইল এবং ${goal} লক্ষ্যের সাথে সামঞ্জস্য রেখে তৈরি।`,
    learn: ["Python Async ও REST APIs শিখুন", "API কল এবং JSON ডেটা প্রসেসিং আয়ত্ত করুন।"],
    build: ["GitHub README সহ ১টি AI প্রোজেক্ট গড়ুন", "পোর্টফোলিওর জন্য একটি লাইভ ডেমো তৈরি করুন।"],
    apply: ["Smart India Hackathon 2026 দলে যোগ দিন", "কলেজ টিমের সাথে সরাসরি অংশ নিন।"],
  },
  te: {
    intro: (name, year, dept, goal) => `${name} ప్రొఫైల్ (${year}, ${dept}) మరియు ${goal} లక్ష్యం ఆధారంగా మీ ప్రణాళిక:`,
    steps: [
      "1. **మౌలిక నైపుణ్యాలను బలోపేతం చేయండి**: Python, REST APIs మరియు ఆధునిక AI టూల్స్ ప్రాక్టీస్ చేయండి.",
      "2. **ఒక నిజమైన ప్రాజెక్ట్ నిర్మించండి**: GitHub లో స్పష్టమైన README మరియు లైవ్ డెమోతో ప్రచురించండి.",
      "3. **సరైన అవకాశాలకు దరఖాస్తు చేయండి**: Smart India Hackathon 2026 మరియు ఇంటర్న్‌షిప్‌లలో పాల్గొనండి.",
    ],
    why: (year, dept, goal) => `మీ ${year} (${dept}) నేపథ్యం మరియు ${goal} లక్ష్యానికి అనుగుణంగా రూపొందించబడింది.`,
    learn: ["Python Async & REST APIs నేర్చుకోండి", "API కాల్స్ మరియు JSON డేటా ప్రాసెసింగ్ సాధన చేయండి."],
    build: ["GitHub README తో ఒక AI ప్రాజెక్ట్ నిర్మించండి", "పోర్ట్‌ఫోలియో కోసం లైవ్ డెమో సిద్ధం చేయండి."],
    apply: ["Smart India Hackathon 2026 లో చేరండి", "కళాశాల బృందంతో నమోదు చేసుకోండి."],
  },
  mr: {
    intro: (name, year, dept, goal) => `${name} यांच्या प्रोफाइल (${year}, ${dept}) आणि ${goal} ध्येयावर आधारित कार्ययोजना:`,
    steps: [
      "1. **मूलभूत कौशल्ये मजबूत करा**: Python, REST APIs आणि आधुनिक AI साधनांचा नियमित सराव करा.",
      "2. **एक प्रत्यक्ष प्रोजेक्ट तयार करा**: GitHub वर स्पष्ट README आणि वर्किंग डेमोसह प्रोटोटाइप प्रकाशित करा.",
      "3. **योग्य संधींसाठी अर्ज करा**: Smart India Hackathon 2026 आणि तुमच्या पातळीच्या कार्यक्रमांत सहभागी व्हा.",
    ],
    why: (year, dept, goal) => `तुमच्या ${year} (${dept}) प्रोफाइलशी आणि ${goal} ध्येयाशी थेट सुसंगत.`,
    learn: ["Python Async आणि REST APIs शिका", "API कॉल्स आणि JSON डेटा हाताळायला शिका."],
    build: ["GitHub README सह 1 AI प्रोजेक्ट बनवा", "प्रत्यक्ष दाखवता येईल असा डेमो तयार करा."],
    apply: ["Smart India Hackathon 2026 साठी अर्ज करा", "कॉलेज टीमसोबत नोंदणी करा."],
  },
  ta: {
    intro: (name, year, dept, goal) => `${name}-ன் சுயவிவரம் (${year}, ${dept}) மற்றும் ${goal} இலக்கிற்கான செயல் திட்டம்:`,
    steps: [
      "1. **அடிப்படைத் திறன்களை வலுப்படுத்துங்கள்**: Python, REST APIs மற்றும் நவீன AI கருவிகளைப் பயிற்சி செய்யுங்கள்.",
      "2. **ஒரு சிறிய உண்மையான திட்டத்தை உருவாக்குங்கள்**: GitHub-ல் README மற்றும் நேரடி டெமோவுடன் வெளியிடுங்கள்.",
      "3. **பொருத்தமான வாய்ப்புகளுக்கு விண்ணப்பியுங்கள்**: Smart India Hackathon 2026 மற்றும் பயிற்சிகளில் பங்கேற்கவும்.",
    ],
    why: (year, dept, goal) => `உங்கள் ${year} (${dept}) பின்னணி மற்றும் ${goal} இலக்குடன் நேரடியாகப் பொருந்தியது.`,
    learn: ["Python Async & REST APIs கற்றுக்கொள்ளுங்கள்", "API அழைப்புகள் மற்றும் JSON தரவைப் பயிற்சி செய்யுங்கள்."],
    build: ["GitHub README உடன் 1 AI திட்டம் உருவாக்குங்கள்", "உங்கள் திறனைக் காட்டும் நேரடி டெமோவை வெளியிடுங்கள்."],
    apply: ["Smart India Hackathon 2026-ல் சேருங்கள்", "கல்லூரி அணியுடன் பதிவு செய்யுங்கள்."],
  },
  ur: {
    intro: (name, year, dept, goal) => `${name} کی پروفائل (${year}، ${dept}) اور ${goal} ہدف کے مطابق واضح لائحہ عمل:`,
    steps: [
      "1. **بنیادی مہارتیں مضبوط کریں**: Python، REST APIs اور جدید AI ٹولز کی عملی مشق کریں۔",
      "2. **ایک چھوٹا حقیقی پروجیکٹ بنائیں**: GitHub پر واضح README اور لائیو ڈیمو شائع کریں۔",
      "3. **مناسب مواقع کے لیے درخواست دیں**: Smart India Hackathon 2026 میں حصہ لیں۔",
    ],
    why: (year, dept, goal) => `یہ رہنمائی آپ کے ${year} (${dept}) تعلیمی پس منظر اور ${goal} ہدف سے مطابقت رکھتی ہے۔`,
    learn: ["Python Async اور REST APIs سیکھیں", "API کالز اور JSON ڈیٹا کی مشق کریں۔"],
    build: ["GitHub README کے ساتھ 1 AI پروجیکٹ بنائیں", "لائیو ڈیمو تیار کریں۔"],
    apply: ["Smart India Hackathon 2026 میں شامل ہوں", "کالج ٹیم کے ساتھ رجسٹر کریں۔"],
  },
  gu: {
    intro: (name, year, dept, goal) => `${name} ની પ્રોફાઇલ (${year}, ${dept}) અને ${goal} લક્ષ્ય મુજબ તમારી કાર્ય-યોજના:`,
    steps: [
      "1. **મૂળભૂત કૌશલ્યો મજબૂત કરો**: Python, REST APIs અને આધુનિક AI ટૂલ્સનો અભ્યાસ કરો.",
      "2. **એક નાનો વાસ્તવિક પ્રોજેક્ટ બનાવો**: GitHub પર સ્પષ્ટ README અને લાઇવ ડેમો સાથે પ્રકાશિત કરો.",
      "3. **યોગ્ય તકો માટે અરજી કરો**: Smart India Hackathon 2026 માં ભાગ લો.",
    ],
    why: (year, dept, goal) => `તમારી ${year} (${dept}) પ્રોફાઇલ અને ${goal} લક્ષ્ય સાથે સીધું સુસંગત.`,
    learn: ["Python Async અને REST APIs શીખો", "API કોલ્સ અને JSON ડેટા પ્રોસેસિંગ શીખો."],
    build: ["GitHub README સાથે 1 AI પ્રોજેક્ટ બનાવો", "પોર્ટફોલિયો માટે વર્કિંગ ડેમો બનાવો."],
    apply: ["Smart India Hackathon 2026 માં જોડાઓ", "કોલેજ ટીમ સાથે રજિસ્ટ્રેશન કરો."],
  },
  kn: {
    intro: (name, year, dept, goal) => `${name} ಅವರ ಪ್ರೊಫೈಲ್ (${year}, ${dept}) ಮತ್ತು ${goal} ಗುರಿ ಆಧಾರಿತ ಕಾರ್ಯಯೋಜನೆ:`,
    steps: [
      "1. **ಮೂಲಭೂತ ಕೌಶಲ್ಯಗಳನ್ನು ಬಲಪಡಿಸಿ**: Python, REST APIs ಮತ್ತು ಆಧುನಿಕ AI ಪರಿಕರಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ.",
      "2. **ಒಂದು ಸಣ್ಣ ನೈಜ ಪ್ರಾಜೆಕ್ಟ್ ನಿರ್ಮಿಸಿ**: GitHub ನಲ್ಲಿ README ಮತ್ತು ಲೈವ್ ಡೆಮೊ ಜೊತೆ ಪ್ರಕಟಿಸಿ.",
      "3. **ಸೂಕ್ತ ಅವಕಾಶಗಳಿಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ**: Smart India Hackathon 2026 ನಲ್ಲಿ ಭಾಗವಹಿಸಿ.",
    ],
    why: (year, dept, goal) => `ನಿಮ್ಮ ${year} (${dept}) ಪ್ರೊಫೈಲ್ ಮತ್ತು ${goal} ಗುರಿಗೆ ನೇರವಾಗಿ ಹೊಂದಿಕೆಯಾಗಿದೆ.`,
    learn: ["Python Async ಮತ್ತು REST APIs ಕಲಿಯಿರಿ", "API ಮತ್ತು JSON ಡೇಟಾ ನಿರ್ವಹಣೆಯನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ."],
    build: ["GitHub README ಜೊತೆ 1 AI ಪ್ರಾಜೆಕ್ಟ್ ನಿರ್ಮಿಸಿ", "ವರ್ಕಿಂಗ್ ಡೆಮೊ ಸಿದ್ಧಪಡಿಸಿ."],
    apply: ["Smart India Hackathon 2026 ಗೆ ಸೇರಿ", "ಕಾಲೇಜು ತಂಡದೊಂದಿಗೆ ನೋಂದಾಯಿಸಿ."],
  },
  ml: {
    intro: (name, year, dept, goal) => `${name}-ന്റെ പ്രൊഫൈലും (${year}, ${dept}) ${goal} ലക്ഷ്യവും അനുസരിച്ചുള്ള പദ്ധതി:`,
    steps: [
      "1. **അടിസ്ഥാന നൈപുണ്യങ്ങൾ ശക്തിപ്പെടുത്തുക**: Python, REST APIs, ആധുനിക AI ടൂളുകൾ എന്നിവ പരിശീലിക്കുക.",
      "2. **ഒരു ചെറിയ യഥാർത്ഥ പ്രോജക്റ്റ് നിർമ്മിക്കുക**: GitHub-ൽ വ്യക്തമായ README-ഉം ഡെമോയും പ്രസിദ്ധീകരിക്കുക.",
      "3. **അനുയോജ്യമായ അവസരങ്ങൾക്ക് അപേക്ഷിക്കുക**: Smart India Hackathon 2026-ൽ പങ്കെടുക്കുക.",
    ],
    why: (year, dept, goal) => `നിങ്ങളുടെ ${year} (${dept}) പ്രൊഫൈലിനും ${goal} ലക്ഷ്യത്തിനും അനുയോജ്യം.`,
    learn: ["Python Async & REST APIs പഠിക്കുക", "API കോളുകളും JSON ഡാറ്റയും പരിശീലിക്കുക."],
    build: ["GitHub README-ഉള്ള 1 AI പ്രോജക്റ്റ് നിർമ്മിക്കുക", "ലൈവ് ഡെമോ തയ്യാറാക്കുക."],
    apply: ["Smart India Hackathon 2026-ൽ ചേരുക", "കോളേജ് ടീമിനൊപ്പം രജിസ്റ്റർ ചെയ്യുക."],
  },
  or: {
    intro: (name, year, dept, goal) => `${name} ଙ୍କ ପ୍ରୋଫାଇଲ୍ (${year}, {dept}) ଓ ${goal} ଲକ୍ଷ୍ୟ ପାଇଁ ସ୍ପଷ୍ଟ ଯୋଜନା:`.replace("{dept}", dept),
    steps: [
      "1. **ମୌଳିକ ଦକ୍ଷତା ସୁଦୃଢ଼ କରନ୍ତୁ**: Python, REST APIs ଏବଂ ଆଧୁନିକ AI ଟୁଲ୍ସ ଅଭ୍ୟାସ କରନ୍ତୁ।",
      "2. **ଏକ କ୍ଷୁଦ୍ର ବାସ୍ତବ ପ୍ରୋଜେକ୍ଟ ତିଆରି କରନ୍ତୁ**: GitHub ରେ README ଏବଂ ଲାଇଭ୍ ଡେମୋ ପ୍ରକାଶ କରନ୍ତୁ।",
      "3. **ସଠିକ୍ ସୁଯୋଗ ପାଇଁ ଆବେଦନ କରନ୍ତୁ**: Smart India Hackathon 2026 ରେ ଯୋଗ ଦିଅନ୍ତୁ।",
    ],
    why: (year, dept, goal) => `ଆପଣଙ୍କ ${year} (${dept}) ପ୍ରୋଫାଇଲ୍ ଏବଂ ${goal} ଲକ୍ଷ୍ୟ ସହିତ ମେଳ ଖାଉଛି।`,
    learn: ["Python Async ଏବଂ REST APIs ଶିଖନ୍ତୁ", "API କଲ୍ ଏବଂ JSON ଡାଟା ପରିଚାଳନା ଶିଖନ୍ତୁ।"],
    build: ["GitHub README ସହିତ 1ଟି AI ପ୍ରୋଜେକ୍ଟ ଗଢ଼ନ୍ତୁ", "ଲାଇଭ୍ ଡେମୋ ତିଆରି କରନ୍ତୁ।"],
    apply: ["Smart India Hackathon 2026 ରେ ଯୋଗ ଦିଅନ୍ତୁ", "କଲେଜ ଟିମ୍ ସହିତ ପଞ୍ଜୀକରଣ କରନ୍ତୁ।"],
  },
  pa: {
    intro: (name, year, dept, goal) => `${name} ਦੀ ਪ੍ਰੋਫਾਈਲ (${year}, ${dept}) ਅਤੇ ${goal} ਟੀਚੇ ਮੁਤਾਬਕ ਕਾਰਜ ਯੋਜਨਾ:`,
    steps: [
      "1. **ਬੁਨਿਆਦੀ ਹੁਨਰ ਮਜ਼ਬੂਤ ਕਰੋ**: Python, REST APIs ਅਤੇ ਆਧੁਨਿਕ AI ਟੂਲਸ ਦਾ ਅਭਿਆਸ ਕਰੋ।",
      "2. **ਇੱਕ ਛੋਟਾ ਅਸਲੀ ਪ੍ਰੋਜੈਕਟ ਬਣਾਓ**: GitHub ਉੱਤੇ README ਅਤੇ ਲਾਈਵ ਡੈਮੋ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ।",
      "3. **ਢੁੱਕਵੇਂ ਮੌਕਿਆਂ ਲਈ ਅਪਲਾਈ ਕਰੋ**: Smart India Hackathon 2026 ਵਿੱਚ ਭਾਗ ਲਓ।",
    ],
    why: (year, dept, goal) => `ਤੁਹਾਡੀ ${year} (${dept}) ਪ੍ਰੋਫਾਈਲ ਅਤੇ ${goal} ਟੀਚੇ ਨਾਲ ਮੇਲ ਖਾਂਦਾ ਹੈ।`,
    learn: ["Python Async ਅਤੇ REST APIs ਸਿੱਖੋ", "API ਕਾਲਾਂ ਅਤੇ JSON ਡੇਟਾ ਸੰਭਾਲਣਾ ਸਿੱਖੋ।"],
    build: ["GitHub README ਨਾਲ 1 AI ਪ੍ਰੋਜੈਕਟ ਬਣਾਓ", "ਵਰਕਿੰਗ ਡੈਮੋ ਤਿਆਰ ਕਰੋ।"],
    apply: ["Smart India Hackathon 2026 ਵਿੱਚ ਸ਼ਾਮਲ ਹੋਵੋ", "ਕਾਲਜ ਟੀਮ ਨਾਲ ਰਜਿਸਟਰ ਕਰੋ।"],
  },
  as: {
    intro: (name, year, dept, goal) => `${name}-ৰ প্ৰফাইল (${year}, ${dept}) আৰু ${goal} লক্ষ্য অনুসৰি স্পষ্ট কৰ্ম-আঁচনি:`,
    steps: [
      "1. **মূল দক্ষতা মজবুত কৰক**: Python, REST APIs আৰু আধুনিক AI সঁজুলি অনুশীলন কৰক।",
      "2. **এটা সৰু বাস্তৱ প্ৰজেক্ট বনাওক**: GitHub-ত README আৰু লাইভ ডেম’ প্ৰকাশ কৰক।",
      "3. **উপযুক্ত সুযোগত আবেদন কৰক**: Smart India Hackathon 2026-ত অংশ লওক।",
    ],
    why: (year, dept, goal) => `আপোনাৰ ${year} (${dept}) প্ৰফাইল আৰু ${goal} লক্ষ্যৰ সৈতে সংগতিপূৰ্ণ।`,
    learn: ["Python Async আৰু REST APIs শিকক", "API কল আৰু JSON তথ্য প্ৰক্ৰিয়াকৰণ শিকক।"],
    build: ["GitHub README সহ ১টা AI প্ৰজেক্ট বনাওক", "লাইভ ডেম’ তৈয়াৰ কৰক।"],
    apply: ["Smart India Hackathon 2026-ত যোগদান কৰক", "কলেজ দলৰ সৈতে নাম পঞ্জীয়ন কৰক।"],
  },
  mai: {
    intro: (name, year, dept, goal) => `${name} केर प्रोफाइल (${year}, ${dept}) आ ${goal} लक्ष्य लेल कार्य-योजना:`,
    steps: [
      "1. **आधारभूत कौशल मजबूत करू**: Python, REST APIs आ आधुनिक AI टूल्स केर अभ्यास करू।",
      "2. **एक छोट वास्तविक प्रोजेक्ट बनाउ**: GitHub पर README आ लाइव डेमो प्रकाशित करू।",
      "3. **सही अवसर मे आवेदन करू**: Smart India Hackathon 2026 मे भाग लिअ।",
    ],
    why: (year, dept, goal) => `अहाँक ${year} (${dept}) प्रोफाइल आ ${goal} लक्ष्य सँ जुड़ल अछि।`,
    learn: ["Python Async आ REST APIs सीखू", "API कॉल आ JSON डेटा अभ्यास करू।"],
    build: ["GitHub README संग 1 AI प्रोजेक्ट बनाउ", "वर्किंग डेमो तैयार करू।"],
    apply: ["Smart India Hackathon 2026 मे जुड़ू", "कॉलेज टीम संग पंजीकरण करू।"],
  },
  sa: {
    intro: (name, year, dept, goal) => `${name} विवरणम् (${year}, ${dept}) तथा ${goal} लक्ष्यम् आधारीकृत्य कार्ययोजना:`,
    steps: [
      "1. **मूलकौशलानि दृढीकुरुत**: Python, REST APIs तथा AI साधनानि अभ्यसत।",
      "2. **एकं लघु प्रकल्पं निर्मात**: GitHub मध्ये README तथा निदर्शनं प्रकाशयत।",
      "3. **योग्येषु अवसरेषु आवेदनं कुरुत**: Smart India Hackathon 2026 मध्ये भागं गृह्णीत।",
    ],
    why: (year, dept, goal) => `भवतः ${year} (${dept}) परिचयेन ${goal} लक्ष्येण च सम्बद्धम्।`,
    learn: ["Python Async तथा REST APIs पठत", "API प्रयोगं JSON दत्तांशं च शिक्षत।"],
    build: ["GitHub README सहितं 1 AI प्रकल्पं रचयत", "सजीवं निदर्शनं निर्मात।"],
    apply: ["Smart India Hackathon 2026 मध्ये प्रविशत", "महाविद्यालयदलेन सह पञ्जीकरणं कुरुत।"],
  },
  sat: {
    intro: (name, year, dept, goal) => `${name} ᱟᱜ ᱯᱨᱚᱯᱷᱟᱭᱤᱞ (${year}, ${dept}) ᱟᱨ ${goal} ᱡᱚᱥ ᱞᱟᱹᱜᱤᱫ ᱠᱟᱹᱢᱤ ᱦᱚᱨᱟ:`,
    steps: [
      "1. **ᱢᱩᱞ ᱥᱤᱠᱷᱱᱟᱹᱛ ᱠᱮᱴᱮᱡ ᱢᱮ**: Python, REST APIs ᱟᱨ AI ᱴᱩᱞᱥ ᱨᱮᱱᱟᱜ ᱥᱮᱪᱮᱫ ᱦᱟᱛᱟᱣ ᱢᱮ ᱾",
      "2. **ᱢᱤᱫ ᱦᱩᱰᱤᱧ ᱯᱨᱚᱡᱮᱠᱴ ᱛᱮᱭᱟᱨ ᱢᱮ**: GitHub ᱨᱮ README ᱟᱨ ᱞᱟᱭᱤᱵᱷ ᱰᱮᱢᱚ ᱥᱚᱫᱚᱨ ᱢᱮ ᱾",
      "3. **ᱥᱟᱹᱦᱤ ᱫᱟᱣ ᱠᱚᱨᱮ ᱟᱨᱡᱤ ᱢᱮ**: Smart India Hackathon 2026 ᱨᱮ ᱥᱮᱞᱮᱫ ᱢᱮ ᱾",
    ],
    why: (year, dept, goal) => `ᱟᱢᱟᱜ ${year} (${dept}) ᱯᱨᱚᱯᱷᱟᱭᱤᱞ ᱟᱨ ${goal} ᱡᱚᱥ ᱥᱟᱶ ᱡᱚᱲᱟᱣ ᱢᱮᱱᱟᱜᱼᱟ ᱾`,
    learn: ["Python Async ᱟᱨ REST APIs ᱥᱮᱪᱮᱫ ᱢᱮ", "API ᱟᱨ JSON ᱰᱮᱴᱟ ᱪᱮᱫ ᱢᱮ ᱾"],
    build: ["GitHub README ᱥᱟᱶ 1 AI ᱯᱨᱚᱡᱮᱠᱴ ᱵᱮᱱᱟᱣ ᱢᱮ", "ᱠᱟᱹᱢᱤᱭᱟᱹ ᱰᱮᱢᱚ ᱥᱟᱯᱲᱟᱣ ᱢᱮ ᱾"],
    apply: ["Smart India Hackathon 2026 ᱨᱮ ᱥᱮᱞᱮᱫ ᱢᱮ", "ᱠᱚᱞᱮᱡᱽ ᱫᱚᱞ ᱥᱟᱶ ᱨᱮᱡᱤᱥᱴᱟᱨ ᱢᱮ ᱾"],
  },
  ks: {
    intro: (name, year, dept, goal) => `${name} سٕنٛدِ پروفائل (${year}، ${dept}) تہٕ ${goal} مقصد خٲطرٕ منصوبہٕ:`,
    steps: [
      "1. **بنیادی مہارتہٕ مضبوط کٔرِو**: Python، REST APIs تہٕ AI ٹولز ہٕنٛز مشق کٔرِو۔",
      "2. **اکھ لۄکٹ پروجیکٹ بناوِو**: GitHub پیٹھہٕ README تہٕ لائیو ڈیمو شائع کٔرِو۔",
      "3. **مناسب موقعن خٲطرٕ درخواست دِیو**: Smart India Hackathon 2026 منٛز حصہٕ نِیو۔",
    ],
    why: (year, dept, goal) => `تہٕنٛدِ ${year} (${dept}) پروفائل تہٕ ${goal} مقصد سٟتؠ مطابقت تھاوان۔`,
    learn: ["Python Async تہٕ REST APIs ہیچھِو", "API کال تہٕ JSON ڈیٹا مشق کٔرِو۔"],
    build: ["GitHub README سٟتؠ 1 AI پروجیکٹ بناوِو", "لائیو ڈیمو تیار کٔرِو۔"],
    apply: ["Smart India Hackathon 2026 منٛز شٲمل گٔژھِو", "کالج ٹیم سٟتؠ رجسٹر کٔرِو۔"],
  },
  ne: {
    intro: (name, year, dept, goal) => `${name} को प्रोफाइल (${year}, ${dept}) र ${goal} लक्ष्यका लागि स्पष्ट कार्ययोजना:`,
    steps: [
      "1. **आधारभूत सीप मजबुत बनाउनुहोस्**: Python, REST APIs र आधुनिक AI उपकरणको अभ्यास गर्नुहोस्।",
      "2. **सानो वास्तविक प्रोजेक्ट बनाउनुहोस्**: GitHub मा README र लाइभ डेमो प्रकाशित गर्नुहोस्।",
      "3. **उपयुक्त अवसरमा आवेदन दिनुहोस्**: Smart India Hackathon 2026 मा सहभागी हुनुहोस्।",
    ],
    why: (year, dept, goal) => `तपाईंको ${year} (${dept}) पृष्ठभूमि र ${goal} लक्ष्यसँग मेल खाने भएकाले।`,
    learn: ["Python Async र REST APIs सिक्नुहोस्", "API कल र JSON डेटा अभ्यास गर्नुहोस्।"],
    build: ["GitHub README सहित १ AI प्रोजेक्ट बनाउनुहोस्", "कार्यशील डेमो तयार पार्नुहोस्।"],
    apply: ["Smart India Hackathon 2026 मा जोडिनुहोस्", "कलेज टोलीसँग दर्ता गर्नुहोस्।"],
  },
  kok: {
    intro: (name, year, dept, goal) => `${name} च्या प्रोफायलाप्रमाण (${year}, ${dept}) आनी ${goal} ध्येयाखातीर कार्य-येवजण:`,
    steps: [
      "1. **मूळ कौशल्यां मजबूत करात**: Python, REST APIs आनी आधुनिक AI साधनांचो सराव करात.",
      "2. **एक ल्हान प्रोजेक्ट तयार करात**: GitHub चेर README आनी लायव्ह डेमो उजवाडात.",
      "3. **योग्य संधींक अर्ज करात**: Smart India Hackathon 2026 त वांटो घेयात.",
    ],
    why: (year, dept, goal) => `तुमच्या ${year} (${dept}) पार्श्वभूमीक आनी ${goal} ध्येयाक जुळपी.`,
    learn: ["Python Async आनी REST APIs शिकात", "API कॉल्स आनी JSON डेटा सराव करात."],
    build: ["GitHub README सह 1 AI प्रोजेक्ट घडयात", "वर्किंग डेमो तयार करात."],
    apply: ["Smart India Hackathon 2026 त सहभागी जायात", "कॉलेज पंगडा वांगडा नोंदणी करात."],
  },
  sd: {
    intro: (name, year, dept, goal) => `${name} جي پروفائل (${year}، ${dept}) ۽ ${goal} مقصد لاءِ واضح رٿابندي:`,
    steps: [
      "1. **بنيادي مهارتون مضبوط ڪريو**: Python، REST APIs ۽ جديد AI اوزارن جي مشق ڪريو.",
      "2. **ننڍڙو حقيقي پروجيڪٽ ٺاهيو**: GitHub تي README ۽ لائيو ڊيمو شايع ڪريو.",
      "3. **مناسب موقعن لاءِ درخواست ڏيو**: Smart India Hackathon 2026 ۾ حصو وٺو.",
    ],
    why: (year, dept, goal) => `توهان جي ${year} (${dept}) پروفائل ۽ ${goal} مقصد سان لاڳاپيل آهي.`,
    learn: ["Python Async ۽ REST APIs سکو", "API ڪالز ۽ JSON ڊيٽا مشق ڪريو."],
    build: ["GitHub README سان 1 AI پروجيڪٽ ٺاهيو", "لائيو ڊيمو تيار ڪريو."],
    apply: ["Smart India Hackathon 2026 ۾ شامل ٿيو", "ڪاليج ٽيم سان رجسٽر ڪريو."],
  },
  doi: {
    intro: (name, year, dept, goal) => `${name} दे प्रोफाइल (${year}, ${dept}) ते ${goal} लक्ष्य आस्तै कारज-प्लान:`,
    steps: [
      "1. **बुनियादी कौशल मजबूत करो**: Python, REST APIs ते AI साधने दा अभ्यास करो।",
      "2. **इक असल प्रोजेक्ट बनाओ**: GitHub उप्पर README ते लाइव डेमो पाओ।",
      "3. **सही मौकें आस्तै अर्जी देओ**: Smart India Hackathon 2026 च हिस्सा लैओ।",
    ],
    why: (year, dept, goal) => `तुंदे ${year} (${dept}) प्रोफाइल ते ${goal} लक्ष्य कन्नै मेल खांदा ऐ।`,
    learn: ["Python Async ते REST APIs सिखो", "API कॉल ते JSON डेटा अभ्यास करो।"],
    build: ["GitHub README कन्नै 1 AI प्रोजेक्ट बनाओ", "वर्किंग डेमो तैयार करो।"],
    apply: ["Smart India Hackathon 2026 च शामिल होओ", "कॉलेज टीम कन्नै रजिस्ट्रेशन करो।"],
  },
  mni: {
    intro: (name, year, dept, goal) => `${name}-গী প্রোফাইল (${year}, ${dept}) অমসুং ${goal} পান্দমগীদমক থবক্কী প্লান:`,
    steps: [
      "1. **মরুওইবা হৈ-শিংবা কনখৎহল্লু**: Python, REST APIs অমসুং AI টুলশিংগী প্রেক্তিস তৌয়ু।",
      "2. **অশেংবা প্রোজেক্ত অমা শেম্মু**: GitHub-তা README অমসুং লাইভ দেমো ফোঙউ।",
      "3. **চান্নবা খুদোংচাবদা এপ্লাই তৌয়ু**: Smart India Hackathon 2026-তা শরুক য়ায়ু।",
    ],
    why: (year, dept, goal) => `অদোমগী ${year} (${dept}) প্রোফাইল অমসুং ${goal} পান্দমগা চান্নবা।`,
    learn: ["Python Async অমসুং REST APIs তম্মু", "API কোল অমসুং JSON দেতা তম্মু।"],
    build: ["GitHub README লোইননা 1 AI প্রোজেক্ত শেম্মু", "লাইভ দেমো শেম্মু।"],
    apply: ["Smart India Hackathon 2026-তা শরুক য়ায়ু", "কোলেজ তিমগা রেজিস্তার তৌয়ু।"],
  },
  brx: {
    intro: (name, year, dept, goal) => `${name}-नि प्रफाइल (${year}, ${dept}) आरो ${goal} थांखिनि थाखाय हाबाफारि:`,
    steps: [
      "1. **गुदि रोंगौथिखौ गोख्रों खालाम**: Python, REST APIs आरो AI टुलफोर सोलों।",
      "2. **मोनसे नंगुबै प्रजेक्ट बानाय**: GitHub-आव README आरो लाइभ डेम' फोसाव।",
      "3. **मोजां खाबुफोरनि थाखाय आरज गाब**: Smart India Hackathon 2026 आव बाहागो ला।",
    ],
    why: (year, dept, goal) => `नोंथांनि ${year} (${dept}) प्रफाइल आरो ${goal} थांखिजों गोरोबहोनाय।`,
    learn: ["Python Async आरो REST APIs सोलों", "API कल आरो JSON डेटा सोलों।"],
    build: ["GitHub README जों 1 AI प्रजेक्ट बानाय", "मोजां डेम' थियारि खालाम।"],
    apply: ["Smart India Hackathon 2026 आव बाहागो ला", "कलेज दोलोजों मुं थिसन।"],
  },
};

export function generateLocalizedFallbackResponse(
  langCode: string,
  student: StudentProfile
): {
  content: string;
  why_this: string;
  action_proposals: ActionProposal[];
  opportunity_ids: string[];
  response_language: string;
} | null {
  const code = (langCode || "en").toLowerCase().split("-")[0];
  const pack = PACKS[code];
  if (!pack) return null;

  const year = student.academic_year || "2nd Year";
  const dept = student.department || "Computer Science";
  const goal = student.primary_goal || "internship";

  return {
    content: `${pack.intro(student.name, year, dept, goal)}\n\n${pack.steps.join("\n")}`,
    why_this: pack.why(year, dept, goal),
    action_proposals: [
      { kind: "learn", title: pack.learn[0], description: pack.learn[1] },
      { kind: "build", title: pack.build[0], description: pack.build[1] },
      { kind: "apply", title: pack.apply[0], description: pack.apply[1], opportunity_id: "opp-001" },
    ],
    opportunity_ids: ["opp-001", "opp-003", "opp-002"],
    response_language: code,
  };
}
