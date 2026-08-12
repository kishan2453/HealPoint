import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/* ============================================================
   HealPoint — lightweight user-side i18n (English / हिंदी / ગુજરાતી)
   English is the base language; missing translations fall back
   to English automatically. Selection is persisted in localStorage.
   ============================================================ */

export const SUPPORTED_LANGS = [
  { code: "en", label: "English", native: "English", flag: "🇬🇧" },
  { code: "hi", label: "Hindi", native: "हिंदी", flag: "🇮🇳" },
  { code: "gu", label: "Gujarati", native: "ગુજરાતી", flag: "🇮🇳" },
];

const STORAGE_KEY = "healpointLang";

export const TITLES = {
  en: "HealPoint — Find Doctors & Book Appointments",
  hi: "हीलपॉइंट — डॉक्टर खोजें और अपॉइंटमेंट बुक करें",
  gu: "હીલપોઇન્ટ — ડોક્ટર શોધો અને એપોઇન્ટમેન્ટ બુક કરો",
};

/* Dictionary keyed by the English source string.{i18n-marker} */
const dict = { /* ENTRY-MARKER */
  /* ---------- Navigation / chrome ---------- */
  "Home": { hi: "होम", gu: "હોમ" },
  "Hospitals": { hi: "अस्पताल", gu: "હોસ્પિટલો" },
  "Doctors": { hi: "डॉक्टर", gu: "ડોક્ટરો" },
  "Contact": { hi: "संपर्क", gu: "સંપર્ક" },
  "Reviews": { hi: "समीक्षाएँ", gu: "સમીક્ષાઓ" },
  "Gallery": { hi: "गैलरी", gu: "ગેલેરી" },
  "About": { hi: "हमारे बारे में", gu: "અમારા વિશે" },
  "Book Appointment": { hi: "अपॉइंटमेंट बुक करें", gu: "એપોઇન્ટમેન્ટ બુક કરો" },
  "Login": { hi: "लॉगिन", gu: "લોગિન" },
  "Favorites": { hi: "पसंदीदा", gu: "પસંદગીના" },
  "My Account": { hi: "मेरा खाता", gu: "મારું એકાઉન્ટ" },
  "Day": { hi: "दिन", gu: "દિવસ" },
  "Night": { hi: "रात", gu: "રાત" },
  "Emergency:": { hi: "आपातकालीन:", gu: "ઇમરજન્સી:" },
  "OPD Hours:": { hi: "ओपीडी समय:", gu: "ઓપીડી સમય:" },
  "Book trusted care online": { hi: "ऑनलाइन विश्वसनीय देखभाल बुक करें", gu: "ઓનલાઇન વિશ્વસનીય સંભાળ બુક કરો" },
  "Change language": { hi: "भाषा बदलें", gu: "ભાષા બદલો" },
  "Notifications": { hi: "सूचनाएँ", gu: "સૂચનાઓ" },
  "Mark all read": { hi: "सभी पढ़ी हुई चिह्नित करें", gu: "બધી વાંચેલી તરીકે ચિહ્નિત કરો" },
  "No notifications yet": { hi: "अभी कोई सूचना नहीं", gu: "હજી કોઈ સૂચના નથી" },
  "You're all caught up.": { hi: "आप सब पढ़ चुके हैं।", gu: "તમે બધું વાંચી લીધું છે." },
  "unread": { hi: "अपठित", gu: "ન વાંચેલી" },

  /* ---------- Footer / about ---------- */
  "Providing trusted healthcare services with experienced doctors, smart appointment booking, and modern patient care solutions.": {
    hi: "अनुभवी डॉक्टरों, स्मार्ट अपॉइंटमेंट बुकिंग और आधुनिक रोगी देखभाल समाधानों के साथ विश्वसनीय स्वास्थ्य सेवाएँ प्रदान करना।",
    gu: "અનુભવી ડોક્ટરો, સ્માર્ટ એપોઇન્ટમેન્ટ બુકિંગ અને આધુનિક દર્દી સંભાળ ઉકેલો સાથે વિશ્વસનીય આરોગ્ય સેવાઓ પ્રદાન કરવી.",
  },
  "Quick Links": { hi: "त्वरित लिंक", gu: "ઝડપી લિંક્સ" },
  "For Patients": { hi: "मरीजों के लिए", gu: "દર્દીઓ માટે" },
  "For Doctors": { hi: "डॉक्टरों के लिए", gu: "ડોક્ટરો માટે" },
  "Doctor Directory": { hi: "डॉक्टर निर्देशिका", gu: "ડોક્ટર ડિરેક્ટરી" },
  "Doctor Panel": { hi: "डॉक्टर पैनल", gu: "ડોક્ટર પેનલ" },
  "My Appointments": { hi: "मेरी अपॉइंटमेंट", gu: "મારી એપોઇન્ટમેન્ટ" },
  "My Favorites": { hi: "मेरे पसंदीदा", gu: "મારી પસંદગીઓ" },
  "Ahmedabad, Gujarat, India": { hi: "अहमदाबाद, गुजरात, भारत", gu: "અમદાવાદ, ગુજરાત, ભારત" },

  /* ---------- Home ---------- */
  "Emergency Help": { hi: "आपातकालीन सहायता", gu: "ઇમરજન્સી મદદ" },
  "Verified doctors": { hi: "सत्यापित डॉक्टर", gu: "ચકાસાયેલ ડોક્ટરો" },
  "Secure booking": { hi: "सुरक्षित बुकिंग", gu: "સુરક્ષિત બુકિંગ" },
  "Online consult": { hi: "ऑनलाइन परामर्श", gu: "ઓનલાઇન પરામર્શ" },
  "Live availability": { hi: "लाइव उपलब्धता", gu: "લાઇવ ઉપલબ્ધતા" },
  "Based on speciality and open slots": { hi: "विशेषज्ञता और खुले स्लॉट के आधार पर", gu: "વિશેષતા અને ખુલ્લા સ્લોટના આધારે" },
  "Popular specialities": { hi: "लोकप्रिय विशेषज्ञताएँ", gu: "લોકપ્રિય વિશેષતાઓ" },
  "Why choose us": { hi: "हमें क्यों चुनें", gu: "અમને કેમ પસંદ કરો" },
  "Appointment process": { hi: "अपॉइंटमेंट प्रक्रिया", gu: "એપોઇન્ટમેન્ટ પ્રક્રિયા" },
  "Featured care": { hi: "विशेष देखभाल", gu: "વિશેષ સંભાળ" },
  "Patient reviews": { hi: "मरीज़ समीक्षाएँ", gu: "દર્દી સમીક્ષાઓ" },
  "FAQ": { hi: "सामान्य प्रश्न", gu: "વારંવાર પૂછાતા પ્રશ્નો" },
  "24/7 emergency support": { hi: "24/7 आपातकालीन सहायता", gu: "24/7 ઇમરજન્સી સહાય" },
  "Need urgent medical guidance?": { hi: "तत्काल चिकित्सा मार्गदर्शन चाहिए?", gu: "તાત્કાલિક તબીબી માર્ગદર્શન જોઈએ?" },
  "Contact Hospital": { hi: "अस्पताल से संपर्क करें", gu: "હોસ્પિટલનો સંપર્ક કરો" },
  "Ready to book your next appointment?": { hi: "अपनी अगली अपॉइंटमेंट बुक करने के लिए तैयार हैं?", gu: "તમારી આગામી એપોઇન્ટમેન્ટ બુક કરવા માટે તૈયાર છો?" },
  "Book Now": { hi: "अभी बुक करें", gu: "હવે બુક કરો" },
  "View All Doctors": { hi: "सभी डॉक्टर देखें", gu: "બધા ડોક્ટરો જુઓ" },
  "Trusted care": { hi: "विश्वसनीय देखभाल", gu: "વિશ્વસનીય સંભાળ" },
  "Find Doctors": { hi: "डॉक्टर खोजें", gu: "ડોક્ટરો શોધો" },
  "Explore Specialists": { hi: "विशेषज्ञ देखें", gu: "નિષ્ણાતો જુઓ" },
  "Book Appointment Now": { hi: "अभी अपॉइंटमेंट बुक करें", gu: "હવે એપોઇન્ટમેન્ટ બુક કરો" },
  "Healthcare booking made simple": { hi: "स्वास्थ्य सेवा बुकिंग अब आसान", gu: "આરોગ્ય સંભાળ બુકિંગ હવે સરળ" },
  "How do I book an appointment?": { hi: "मैं अपॉइंटमेंट कैसे बुक करूँ?", gu: "હું એપોઇન્ટમેન્ટ કેવી રીતે બુક કરું?" },
  "Can I manage my appointments?": { hi: "क्या मैं अपनी अपॉइंटमेंट प्रबंधित कर सकता/सकती हूँ?", gu: "શું હું મારી એપોઇન્ટમેન્ટ મેનેજ કરી શકું છું?" },
  "Can I contact the hospital?": { hi: "क्या मैं अस्पताल से संपर्क कर सकता/सकती हूँ?", gu: "શું હું હોસ્પિટલનો સંપર્ક કરી શકું છું?" },
  /* ---------- Hospitals / doctors ---------- */
  "Trusted hospital network": { hi: "विश्वसनीय अस्पताल नेटवर्क", gu: "વિશ્વસનીય હોસ્પિટલ નેટવર્ક" },
  "Browse every hospital on the platform.": { hi: "प्लेटफ़ॉर्म पर हर अस्पताल देखें।", gu: "પ્લેટફોર્મ પર દરેક હોસ્પિટલ જુઓ." },
  "hospitals available": { hi: "अस्पताल उपलब्ध", gu: "હોસ્પિટલો ઉપલબ્ધ" },
  "Search by hospital name, city, or department": { hi: "अस्पताल के नाम, शहर या विभाग से खोजें", gu: "હોસ્પિટલના નામ, શહેર કે વિભાગ દ્વારા શોધો" },
  "Hospital search": { hi: "अस्पताल खोज", gu: "હોસ્પિટલ શોધ" },
  "Search hospitals": { hi: "अस्पताल खोजें", gu: "હોસ્પિટલો શોધો" },
  "Clear search": { hi: "खोज साफ़ करें", gu: "શોધ સાફ કરો" },
  "View Hospital": { hi: "अस्पताल देखें", gu: "હોસ્પિટલ જુઓ" },
  "Explore & Book": { hi: "खोजें और बुक करें", gu: "શોધો અને બુક કરો" },
  "Departments": { hi: "विभाग", gu: "વિભાગો" },
  "All Departments": { hi: "सभी विभाग", gu: "બધા વિભાગો" },
  "Emergency": { hi: "आपातकालीन", gu: "ઇમરજન્સી" },
  "24x7 Emergency": { hi: "24x7 आपातकालीन", gu: "24x7 ઇમરજન્સી" },
  "ICU Available": { hi: "आईसीयू उपलब्ध", gu: "આઈસીયુ ઉપલબ્ધ" },
  "Clear Filters": { hi: "फ़िल्टर साफ़ करें", gu: "ફિલ્ટર સાફ કરો" },
  "Hospital profile": { hi: "अस्पताल प्रोफ़ाइल", gu: "હોસ્પિટલ પ્રોફાઇલ" },
  "Care departments at {name}.": { hi: "{name} में देखभाल विभाग", gu: "{name} ખાતે સંભાળ વિભાગો" },
  "Search doctors at this hospital": { hi: "इस अस्पताल में डॉक्टर खोजें", gu: "આ હોસ્પિટલમાં ડોક્ટરો શોધો" },
  "View Profile": { hi: "प्रोफ़ाइल देखें", gu: "પ્રોફાઇલ જુઓ" },
  "Book": { hi: "बुक करें", gu: "બુક કરો" },
  "Available": { hi: "उपलब्ध", gu: "ઉપલબ્ધ" },
  "Unavailable": { hi: "अनुपलब्ध", gu: "અનુપલબ્ધ" },
  "Specialist": { hi: "विशेषज्ञ", gu: "નિષ્ણાત" },
  "Verified doctor": { hi: "सत्यापित डॉक्टर", gu: "ચકાસાયેલ ડોક્ટર" },
  "Back to Hospitals": { hi: "अस्पतालों पर वापस जाएं", gu: "હોસ્પિટલો પર પાછા જાઓ" },

  /* ---------- Doctors directory ---------- */
  "Trusted care directory": { hi: "विश्वसनीय देखभाल निर्देशिका", gu: "વિશ્વસનીય સંભાળ ડિરેક્ટરી" },
  "Find the right doctor for your care.": { hi: "अपनी देखभाल के लिए सही डॉक्टर खोजें।", gu: "તમારી સંભાળ માટે યોગ્ય ડોક્ટર શોધો." },
  "Browse every available doctor in a hospital of your choice, then search by name, specialty or department and book an appointment.": {
    hi: "अपनी पसंद के अस्पताल में हर उपलब्ध डॉक्टर देखें, फिर नाम, विशेषज्ञता या विभाग से खोजें और अपॉइंटमेंट बुक करें।" ,
    gu: "તમારી પસંદગીની હોસ્પિટલમાં દરેક ઉપલબ્ધ ડોક્ટર જુઓ, પછી નામ, વિશેષતા કે વિભાગ દ્વારા શોધો અને એપોઇન્ટમેન્ટ બુક કરો.",
  },
  "doctors available": { hi: "डॉक्टर उपलब्ध", gu: "ડોક્ટરો ઉપલબ્ધ" },
  "Doctor search": { hi: "डॉक्टर खोज", gu: "ડોક્ટર શોધ" },
  "Search doctors": { hi: "डॉक्टर खोजें", gu: "ડોક્ટરો શોધો" },
  "Search by doctor name, specialization, or hospital": { hi: "डॉक्टर के नाम, विशेषज्ञता या अस्पताल से खोजें", gu: "ડોક્ટરના નામ, વિશેષતા કે હોસ્પિટલ દ્વારા શોધો" },
  "All hospitals": { hi: "सभी अस्पताल", gu: "બધી હોસ્પિટલો" },
  "Change hospital": { hi: "अस्पताल बदलें", gu: "હોસ્પિટલ બદલો" },
  "consultation fee": { hi: "परामर्श शुल्क", gu: "પરામર્શ ફી" },
  "Currently unavailable": { hi: "अभी अनुपलब्ध", gu: "હાલમાં અનુપલબ્ધ" },
  "Available for appointments": { hi: "अपॉइंटमेंट के लिए उपलब्ध", gu: "એપોઇન્ટમેન્ટ માટે ઉપલબ્ધ" },
  "Verified care profile": { hi: "सत्यापित देखभाल प्रोफ़ाइल", gu: "ચકાસાયેલ સંભાળ પ્રોફાઇલ" },
  "Back to doctors": { hi: "डॉक्टरों पर वापस जाएं", gu: "ડોક્ટરો પર પાછા જાઓ" },
  "No doctors available for this selection.": { hi: "इस चयन के लिए कोई डॉक्टर उपलब्ध नहीं है", gu: "આ પસંદગી માટે કોઈ ડોક્ટર ઉપલબ્ધ નથી" },
  "Try changing the hospital or department, or clear the filters to see every verified doctor.": {
    hi: "अस्पताल या विभाग बदलें, या सभी सत्यापित डॉक्टर देखने के लिए फ़िल्टर साफ़ करें।",
    gu: "હોસ્પિટલ કે વિભાગ બદલો, અથવા બધા ચકાસાયેલ ડોક્ટરો જોવા માટે ફિલ્ટર સાફ કરો.",
  },
  /* ---------- Auth ---------- */
  "Secure patient access": { hi: "सुरक्षित मरीज़ पहुंच", gu: "સુરક્ષિત દર્દી પ્રવેશ" },
  "New patient access": { hi: "नया मरीज़ पहुंच", gu: "નવો દર્દી પ્રવેશ" },
  "HealPoint Patient Portal": { hi: "हीलपॉइंट मरीज़ पोर्टल", gu: "હીલપોઇન્ટ દર્દી પોર્ટલ" },
  "Sign in to manage your appointments and profile.": { hi: "अपनी अपॉइंटमेंट और प्रोफ़ाइल प्रबंधित करने के लिए साइन इन करें।", gu: "તમારી એપોઇન્ટમેન્ટ અને પ્રોફાઇલ મેનેજ કરવા સાઇન ઇન કરો." },
  "Create HealPoint Account": { hi: "हीलपॉइंट खाता बनाएं", gu: "હીલપોઇન્ટ એકાઉન્ટ બનાવો" },
  "Register once to book appointments, manage visits, and access your profile.": { hi: "एक बार रजिस्टर करें — अपॉइंटमेंट बुक करें, विज़िट प्रबंधित करें और अपनी प्रोफ़ाइल देखें।", gu: "એક વાર રજિસ્ટર કરો — એપોઇન્ટમેન્ટ બુક કરો, મુલાકાત મેનેજ કરો અને તમારી પ્રોફાઇલ જુઓ." },
  "Email": { hi: "ईमेल", gu: "ઇમેઇલ" },
  "Password": { hi: "पासवर्ड", gu: "પાસવર્ડ" },
  "Full name": { hi: "पूरा नाम", gu: "પૂરું નામ" },
  "Email is required.": { hi: "ईमेल आवश्यक है।", gu: "ઇમેઇલ આવશ્યક છે." },
  "Password is required.": { hi: "पासवर्ड आवश्यक है।", gu: "પાસવર્ડ આવશ્યક છે." },
  "Name is required.": { hi: "नाम आवश्यक है।", gu: "નામ આવશ્યક છે." },
  "Enter your password": { hi: "अपना पासवर्ड दर्ज करें", gu: "તમારો પાસવર્ડ દાખલ કરો" },
  "Enter your name": { hi: "अपना नाम दर्ज करें", gu: "તમારું નામ દાખલ કરો" },
  "Create a strong password": { hi: "एक मजबूत पासवर्ड बनाएं", gu: "મજબૂત પાસવર્ડ બનાવો" },
  "Remember me": { hi: "मुझे याद रखें", gu: "મને યાદ રાખો" },
  "Forgot password?": { hi: "पासवर्ड भूल गए?", gu: "પાસવર્ડ ભૂલી ગયા?" },
  "Login securely": { hi: "सुरक्षित लॉगिन करें", gu: "સુરક્ષિત રીતે લૉગિન કરો" },
  "Create account": { hi: "खाता बनाएं", gu: "એકાઉન્ટ બનાવો" },
  "or": { hi: "या", gu: "અથવા" },
  "Not a patient ?": { hi: "मरीज़ नहीं हैं?", gu: "દર્દી નથી?" },
  "Register here!": { hi: "यहाँ रजिस्टर करें!", gu: "અહીં રજિસ્ટર કરો!" },
  "Already a patient ?": { hi: "पहले से मरीज़ हैं?", gu: "પહેલેથી દર્દી છો?" },
  "Login here!": { hi: "यहाँ लॉगिन करें!", gu: "અહીં લૉગિન કરો!" },
  "Strong password. Numbers and special characters are allowed.": { hi: "मजबूत पासवर्ड। संख्याएँ और विशेष वर्ण स्वीकार्य हैं।", gu: "મજબૂત પાસવર્ડ. સંખ્યાઓ અને વિશેષ અક્ષરો માન્ય છે." },
  "Use your existing database password.": { hi: "अपना मौजूदा डेटाबेस पासवर्ड उपयोग करें।", gu: "તમારો હાલનો ડેટાબેઝ પાસવર્ડ વાપરો." },
  "Please provide email and password": { hi: "कृपया ईमेल और पासवर्ड प्रदान करें", gu: "કૃપા કરીને ઇમેઇલ અને પાસવર્ડ આપો" },
  "Please enter a valid email": { hi: "योग्य ईमेल दर्ज करें", gu: "માન્ય ઇમેઇલ દાખલ કરો" },
  /* ---------- Dashboard / user ---------- */
  "Welcome to your personalized care command center.": { hi: "आपके व्यक्तिगत देखभाल कमांड सेंटर में आपका स्वागत है।", gu: "તમારા વ્યક્તિગત સંભાળ કમાન્ડ સેન્ટરમાં આપનું સ્વાગત છે." },
  "Your appointments, replies, payments, and profile readiness in one premium workspace.": { hi: "आपकी अपॉइंटमेंट, जवाब, भुगतान और प्रोफ़ाइल की तैयारी एक प्रीमियम वर्कस्पेस में।", gu: "તમારી એપોઇન્ટમેન્ટ, જવાબો, ચુકવણીઓ અને પ્રોફાઇલ તૈયારી એક પ્રીમિયમ વર્કસ્પેસમાં." },
  "Book Doctor": { hi: "डॉक्टर बुक करें", gu: "ડોક્ટર બુક કરો" },
  "Profile": { hi: "प्रोफ़ाइल", gu: "પ્રોફાઇલ" },
  "My Care": { hi: "मेरी देखभाल", gu: "મારી સંભાળ" },
  "Care Reminders": { hi: "देखभाल अनुस्मारक", gu: "સંભાળ રિમાઇન્ડર્સ" },
  "Total Appointments": { hi: "कुल अपॉइंटमेंट", gu: "કુલ એપોઇન્ટમેન્ટ" },
  "Total": { hi: "कुल", gu: "કુલ" },
  "Confirmed": { hi: "पुष्ट", gu: "પુષ્ટિ" },
  "Cancelled": { hi: "रद्द", gu: "રદ્દ" },
  "Pending": { hi: "लंबित", gu: "બાકી" },
  "Upcoming": { hi: "आगामी", gu: "આગામી" },
  "Completed": { hi: "पूर्ण", gu: "પૂર્ણ" },
  "Rescheduled": { hi: "पुनर्निर्धारित", gu: "ફરીથી નક્કી" },
  "Missed": { hi: "छूटी हुई", gu: "છૂટી ગયેલ" },
  "Paid": { hi: "भुगतान किया गया", gu: "ચૂકવાયેલ" },
  "Care Spend": { hi: "देखभाल खर्च", gu: "સંભાળ ખર્ચ" },
  "Contact Replies": { hi: "संपर्क उत्तर", gu: "સંપર્ક જવાબો" },
  "Find specialist": { hi: "विशेषज्ञ खोजें", gu: "નિષ્ણાત શોધો" },
  "My appointments": { hi: "मेरी अपॉइंटमेंट", gu: "મારી એપોઇન્ટમેન્ટ" },
  "My favorites": { hi: "मेरे पसंदीदा", gu: "મારી પસંદગીઓ" },
  "Update profile": { hi: "प्रोफ़ाइल अपडेट करें", gu: "પ્રોફાઇલ અપડેટ કરો" },

  /* ---------- Appointment details / favorites ---------- */
  "Appointment record": { hi: "अपॉइंटमेंट रिकॉर्ड", gu: "એપોઇન્ટમેન્ટ રેકોર્ડ" },
  "Your Appointment Details": { hi: "आपकी अपॉइंटमेंट का विवरण", gu: "તમારી એપોઇન્ટમેન્ટની વિગતો" },
  "Go Back": { hi: "वापस जाएं", gu: "પાછા જાઓ" },
  "Back": { hi: "वापस", gu: "પાછા" },
  "Saved care providers": { hi: "सहेजे गए देखभाल प्रदाता", gu: "સાચવેલા સંભાળ પ્રદાતાઓ" },
  "My Favorite Doctors": { hi: "मेरे पसंदीदा डॉक्टर", gu: "મારા પસંદગીના ડોક્ટરો" },
  "No favorite doctors yet": { hi: "अभी कोई पसंदीदा डॉक्टर नहीं", gu: "હજી કોઈ પસંદગીના ડોક્ટર નથી" },

  /* ---------- Chat / contact ---------- */
  "Contact Us": { hi: "संपर्क करें", gu: "સંપર્ક કરો" },
  "Get in touch": { hi: "संपर्क में रहें", gu: "સંપર્કમાં રહો" },
  "Send Message": { hi: "संदेश भेजें", gu: "સંદેશ મોકલો" },
  "Subject": { hi: "विषय", gu: "વિષય" },
  "Your message": { hi: "आपका संदेश", gu: "તમારો સંદેશ" },
  "Phone": { hi: "फ़ोन", gu: "ફોન" },
  "Send": { hi: "भेजें", gu: "મોકલો" },

  /* ---------- Video guide ---------- */
  "Not sure how to book a doctor?": { hi: "डॉक्टर कैसे बुक करें, पक्का नहीं?", gu: "ડોક્ટર કેવી રીતે બુક કરવું, ખાતરી નથી?" },
  "How to Book": { hi: "बुकिंग गाइड", gu: "બુકિંગ માર્ગદર્શિકા" },
  "Watch How to Book": { hi: "बुकिंग वीडियो देखें", gu: "બુકિંગ વિડિયો જુઓ" },
  "How to Book a Doctor?": { hi: "डॉक्टर कैसे बुक करें?", gu: "ડોક્ટર કેવી રીતે બુક કરવું?" },
  "A short walkthrough of the HealPoint booking flow.": { hi: "हीलपॉइंट बुकिंग प्रक्रिया का एक छोटा वीडियो।", gu: "હીલપોઇન્ટ બુકિંગ પ્રક્રિયાનો ટૂંકો વિડિયો." },
  "Close": { hi: "बंद करें", gu: "બંધ કરો" },
  "The video guide is on its way. Check back soon.": { hi: "वीडियो गाइड जल्द आ रहा है। जल्दी ही देखें।", gu: "વિડિયો ગાઇડ ટૂંક સમયમાં આવી રહ્યો છે. ફરી જુઓ." },
  "Your browser does not support the video tag.": { hi: "आपका ब्राउज़र वीडियो टैग समर्थित नहीं करता।", gu: "તમારું બ્રાઉઝર વિડિયો ટેગને સપોર્ટ કરતું નથી." },

  /* ---------- Misc ---------- */
  "Loading": { hi: "लोड हो रहा है", gu: "લોડ થઈ રહ્યું છે" },
  "Loading...": { hi: "लोड हो रहा है...", gu: "લોડ થઈ રહ્યું છે..." },
  "Submitting...": { hi: "सबमिट हो रहा है...", gu: "સબમિટ થઈ રહ્યું છે..." },
  "Submit Review": { hi: "समीक्षा सबमिट करें", gu: "સમીક્ષા સબમિટ કરો" },
  "Share your experience": { hi: "अपना अनुभव साझा करें", gu: "તમારો અનુભવ શેર કરો" },
  "Add a review for a doctor": { hi: "डॉक्टर के लिए समीक्षा जोड़ें", gu: "ડોક્ટર માટે સમીક્ષા ઉમેરો" },
  "Your review will be visible after admin approval.": { hi: "आपकी समीक्षा एडमिन की मंज़ूरी के बाद दिखेगी।", gu: "તમારી સમીક્ષા એડમિનની મંજૂરી પછી જ દેખાશે." },
  "Rating": { hi: "रेटिंग", gu: "રેટિંગ" },
  "Title": { hi: "शीर्षक", gu: "શીર્ષક" },
  "Review message": { hi: "समीक्षा संदेश", gu: "સમીક્ષા સંદેશ" },
  "Write your review": { hi: "अपनी समीक्षा लिखें", gu: "તમારી સમીક્ષા લખો" },
  "Select doctor": { hi: "डॉक्टर चुनें", gu: "ડોક્ટર પસંદ કરો" },
  "Doctor": { hi: "डॉक्टर", gu: "ડોક્ટર" },
  "For {doctor}": { hi: "{doctor} के लिए", gu: "{doctor} માટે" },
  "No reviews match this filter yet. Try another rating or submit your experience.": { hi: "इस फ़िल्टर के लिए अभी कोई समीक्षा नहीं। दूसरी रेटिंग चुनें या अपना अनुभव साझा करें।", gu: "આ ફિલ્ટર માટે હજી કોઈ સમીક્ષા નથી. બીજું રેટિંગ અજમાવો અથવા તમારો અનુભવ શેર કરો." },
  "Sample review shown until approved database reviews are available.": { hi: "स्वीकृत समीक्षाएँ उपलब्ध होने तक नमूना समीक्षा दिखाई जा रही है।", gu: "મંજૂર સમીક્ષાઓ ઉપલબ્ધ ન થાય ત્યાં સુધી નમૂનો સમીક્ષા દેખાય છે." },

  /* ---------- Home content ---------- */
  "AI powered booking": { hi: "एआई संचालित बुकिंग", gu: "એઆઈ આધારિત બુકિંગ" },
  "Find the right doctor faster with a smarter appointment flow.": { hi: "स्मार्ट अपॉइंटमेंट फ्लो से सही डॉक्टर तेज़ी से खोजें।", gu: "સ્માર્ટ એપોઇન્ટમેન્ટ ફ્લો દ્વારા યોગ્ય ડોક્ટર ઝડપથી શોધો." },
  "Search specialists, compare availability, and book a verified doctor without confusion.": { hi: "विशेषज्ञ खोजें, उपलब्धता तुलना करें और बिना उलझन के सत्यापित डॉक्टर बुक करें।", gu: "નિષ્ણાતો શોધો, ઉપલબ્ધતા સરખાવો અને ગૂંચવણ વિના ચકાસાયેલ ડોક્ટર બુક કરો." },
  "Instant care routing": { hi: "त्वरित देखभाल रूटिंग", gu: "ઝડપી સંભાળ રૂટિંગ" },
  "Choose urgent care, clinic visits, or online consultation easily.": { hi: "आसानी से आपातकालीन देखभाल, क्लिनिक विज़िट या ऑनलाइन परामर्श चुनें।", gu: "સરળતાથી ઇમરજન્સી સંભાળ, ક્લિનિક મુલાકાત અથવા ઑનલાઇન પરામર્શ પસંદ કરો." },
  "Patients can move from symptoms to the right care path with clear timings and fees.": { hi: "मरीज़ साफ़ समय और शुल्क के साथ लक्षणों से सही देखभाल तक पहुँचते हैं।", gu: "દર્દીઓ સ્પષ્ટ સમય અને ફી સાથે લક્ષણોથી યોગ્ય સંભાળ સુધી પહોંચે છે." },
  "Verified specialists": { hi: "सत्यापित विशेषज्ञ", gu: "ચકાસાયેલ નિષ્ણાતો" },
  "Explore trusted doctors across major departments in one place.": { hi: "एक ही स्थान पर प्रमुख विभागों के विश्वसनीय डॉक्टर देखें।", gu: "એક જ જગ્યાએ મુખ્ય વિભાગોના વિશ્વસનીય ડોક્ટરો જુઓ." },
  "Cardiology, child care, dental, skin, neuro, ortho and more are available for booking.": { hi: "कार्डियोलॉजी, बाल देखभाल, दंत, त्वचा, न्यूरो, ऑर्थो और अधिक बुकिंग के लिए उपलब्ध हैं।", gu: "કાર્ડિયોલોજી, બાળ સંભાળ, દાંત, ત્વચા, ન્યુરો, ઓર્થો અને વધુ બુકિંગ માટે ઉપલબ્ધ છે." },
  "Start with the care department you need.": { hi: "जिस देखभाल विभाग की ज़रूरत है, वहीं से शुरू करें।", gu: "તમને જરૂર હોય તે સંભાળ વિભાગથી શરૂ કરો." },
  "Quick links help patients reach the doctors page without searching through the whole site.": { hi: "त्वरित लिंक मरीज़ों को पूरी साइट खोजे बिना डॉक्टर पेज तक पहुँचने में मदद करते हैं।", gu: "ઝડપી લિંક્સ દર્દીઓને આખી સાઇટ શોધ્યા વિના ડોક્ટર પેજ પર પહોંચવામાં મદદ કરે છે." },
  "Clear booking, trusted doctors and simple follow-up.": { hi: "स्पष्ट बुकिंग, भरोसेमंद डॉक्टर और आसान फॉलो-अप।", gu: "સ્પષ્ટ બુકિંગ, વિશ્વસનીય ડોક્ટરો અને સરળ ફોલો-અપ." },
  "HealPoint keeps the appointment journey focused, patient-friendly and reliable.": { hi: "हीलपॉइंट अपॉइंटमेंट यात्रा को केंद्रित, मरीज़-अनुकूल और विश्वसनीय रखता है।", gu: "હીલપોઇન્ટ એપોઇન્ટમેન્ટ સફરને કેન્દ્રિત, દર્દી-મૈત્રીપૂર્ણ અને વિશ્વસનીય રાખે છે." },
  "Four steps from search to consultation.": { hi: "खोज से परामर्श तक चार चरण।", gu: "શોધથી પરામર્શ સુધી ચાર પગલાં." },
  "Preview common care paths before booking.": { hi: "बुकिंग से पहले सामान्य देखभाल रास्ते देखें।", gu: "બુકિંગ પહેલાં સામાન્ય સંભાળ માર્ગો જુઓ." },
  "Browse specialists, review fees and select the appointment slot that works best.": { hi: "विशेषज्ञ देखें, शुल्क जाँचें और सबसे उपयुक्त स्लॉट चुनें।", gu: "નિષ્ણાતો જુઓ, ફી તપાસો અને સૌથી યોગ્ય સ્લોટ પસંદ કરો." },
  "Patients feel confident booking here.": { hi: "मरीज़ यहाँ बुक करने में आत्मविश्वास महसूस करते हैं।", gu: "દર્દીઓ અહીં બુક કરવામાં વિશ્વાસ અનુભવે છે." },
  "Common appointment questions.": { hi: "अक्सर पूछे जाने वाले अपॉइंटमेंट प्रश्न।", gu: "વારંવાર પૂછાતા એપોઇન્ટમેન્ટ પ્રશ્નો." },
  "Reach the hospital desk for emergency support, contact replies and appointment guidance.": { hi: "आपातकालीन सहायता, संपर्क जवाब और अपॉइंटमेंट मार्गदर्शन के लिए अस्पताल डेस्क से संपर्क करें।", gu: "ઇમરજન્સી સહાય, સંપર્ક જવાબો અને એપોઇન્ટમેન્ટ માર્ગદર્શન માટે હોસ્પિટલ ડેસ્કનો સંપર્ક કરો." },
  "Find the right specialist, confirm a slot and manage everything from your account.": { hi: "सही विशेषज्ञ खोजें, स्लॉट पक्का करें और अपने खाते से सब कुछ प्रबंधित करें।", gu: "યોગ્ય નિષ્ણાત શોધો, સ્લોટ પક્કો કરો અને તમારા એકાઉન્ટમાંથી બધું મેનેજ કરો." },

  /* ---------- Doctors / hospitals page utility keys ---------- */
  "Verified": { hi: "सत्यापित", gu: "ચકાસાયેલ" },
  "years experience": { hi: "वर्ष अनुभव", gu: "વર્ષ અનુભવ" },
  "doctors": { hi: "डॉक्टर", gu: "ડોક્ટરો" },
  "beds": { hi: "बेड", gu: "બેડ" },
  "Filter by department": { hi: "विभाग से फ़िल्टर करें", gu: "વિભાગ દ્વારા ફિલ્ટર કરો" },
  "Unable to load doctors. Please try again.": { hi: "डॉक्टर लोड नहीं हो सके। कृपया फिर से प्रयास करें।", gu: "ડોક્ટરો લોડ ન થઈ શક્યા. કૃપા કરીને ફરી પ્રયાસ કરો." },
  "Unable to load hospitals": { hi: "अस्पताल लोड नहीं हो सके", gu: "હોસ્પિટલો લોડ ન થઈ શકી" },
  "Showing {count} of {total} doctors": { hi: "{count} में से {total} डॉक्टर दिखाए जा रहे हैं", gu: "{count} માંથી {total} ડોક્ટરો દેખાય છે" },
  "Showing {count} of {total} hospitals": { hi: "{count} में से {total} अस्पताल दिखाए जा रहे हैं", gu: "{count} માંથી {total} હોસ્પિટલો દેખાય છે" },
  "No hospitals available for this selection.": { hi: "इस चयन के लिए कोई अस्पताल उपलब्ध नहीं है", gu: "આ પસંદગી માટે કોઈ હોસ્પિટલ ઉપલબ્ધ નથી" },
  "Try clearing your search text to see every active hospital on the platform.": { hi: "प्लेटफ़ॉर्म पर सभी अस्पताल देखने के लिए अपनी खोज साफ़ करें।", gu: "પ્લેટફોર્મ પર બધી હોસ્પિટલો જોવા માટે તમારી શોધ સાફ કરો." },
  "Clear Search": { hi: "खोज साफ़ करें", gu: "શોધ સાફ કરો" },
  "Browse Doctors": { hi: "डॉक्टर देखें", gu: "ડોક્ટરો જુઓ" },
  "City details pending": { hi: "शहर की जानकारी बाकी", gu: "શહેરની માહિતી બાકી" },
  "Address pending": { hi: "पता बाकी", gu: "સરનામું બાકી" },
  "Contact pending": { hi: "संपर्क बाकी", gu: "સંપર્ક બાકી" },
  /* ENTRY-MARKER */
  "Active": { hi: "सक्रिय", gu: "સક્રિય" },
  "Suspended": { hi: "निलंबित", gu: "સ્થગિત" },
  "available": { hi: "उपलब्ध", gu: "ઉપલબ્ધ" },
  "ICU beds": { hi: "आईसीयू बेड", gu: "આઈસીયુ બેડ" },
  "yrs": { hi: "वर्ष", gu: "વર્ષ" },
  "Unable to load hospitals. Please try again.": { hi: "अस्पताल लोड नहीं हो सके। कृपया फिर से प्रयास करें।", gu: "હોસ્પિટલો લોડ ન થઈ શકી. કૃપા કરીને ફરી પ્રયાસ કરો." },
  "Explore active hospitals, review their departments and doctors, then book an appointment with confidence.": { hi: "सक्रिय अस्पताल देखें, उनके विभाग और डॉक्टर जाँचें, फिर आत्मविश्वास के साथ अपॉइंटमेंट बुक करें।", gu: "સક્રિય હોસ્પિટલો જુઓ, તેમના વિભાગો અને ડોક્ટરો તપાસો, પછી વિશ્વાસ સાથે એપોઇન્ટમેન્ટ બુક કરો." },
  "Select a department to see its doctors, or search across all doctors.": { hi: "इसके डॉक्टर देखने के लिए विभाग चुनें, या सभी डॉक्टरों में खोजें।", gu: "તેના ડોક્ટરો જોવા માટે વિભાગ પસંદ કરો, અથવા બધા ડોક્ટરોમાં શોધો." },
  "Password must be 8+ characters with uppercase, lowercase, and number. Special characters are supported.": { hi: "पासवर्ड 8+ अक्षरों का होना चाहिए जिसमें बड़े, छोटे अक्षर और संख्या हो। विशेष वर्ण समर्थित हैं।", gu: "પાસવર્ડ 8+ અક્ષરોનો હોવો જોઈએ જેમાં મોટા, નાના અક્ષરો અને સંખ્યા હોય. વિશેષ અક્ષરો સપોર્ટેડ છે." },
  "Marking...": { hi: "हो रहा है...", gu: "થઈ રહ્યું છે..." },
  "Loading notifications…": { hi: "सूचनाएँ लोड हो रही हैं…", gu: "સૂચનાઓ લોડ થઈ રહી છે…" },
  "Open account dashboard": { hi: "खाता डैशबोर्ड खोलें", gu: "એકાઉન્ટ ડેશબોર્ડ ખોલો" },
  "Previous slide": { hi: "पिछली स्लाइड", gu: "પાછલી સ્લાઇડ" },
  "Next slide": { hi: "अगली स्लाइड", gu: "આગલી સ્લાઇડ" },
  /* ENTRY-MARKER */ };

const translateText = (text, lang) => {
  if (!text) return text;
  if (lang === "en") return text;
  const entry = dict[text];
  if (!entry) return text;
  return entry[lang] || text;
};

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || "en";
    } catch (err) {
      return "en";
    }
  });
  const langRef = useRef(lang);

  const setLang = useCallback((code) => {
    if (!SUPPORTED_LANGS.some((item) => item.code === code)) return;
    langRef.current = code;
    setLangState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch (err) {
      /* storage unavailable — keep in-memory only */
    }
  }, []);

  /* t("English source", { name: value }) → current language with fallback. */
  const t = useCallback((text, params) => {
    if (text === undefined || text === null) return "";
    const out = translateText(String(text), langRef.current);
    if (!params) return out;
    return out.replace(/\{(\w+)\}/g, (match, key) =>
      params[key] !== undefined && params[key] !== null ? String(params[key]) : match,
    );
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = TITLES[lang] || TITLES.en;
  }, [lang]);

  /* DOM-level translation for static text on pages that are not yet wrapped:
     walking text nodes + placeholders and mapping exact English phrases. */
  const applyDomTranslation = useCallback(() => {
    const currentLang = langRef.current;
    if (currentLang === "en") return;
    const skip = (element) =>
      !element ||
      (element.closest &&
        element.closest(
          "script, style, noscript, textarea, select, option, input, [data-no-translate]",
        ));
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const value = (node.nodeValue || "").trim();
        if (value.length < 2 || skip(node.parentElement)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const value = (node.nodeValue || "").trim();
      if (!value) return;
      const translated = translateText(value, currentLang);
      if (translated !== value) {
        node.nodeValue = node.nodeValue.replace(value, translated);
      }
    });
    document
      .querySelectorAll("input[placeholder], textarea[placeholder]")
      .forEach((element) => {
        const original = element.getAttribute("placeholder");
        if (!original) return;
        const translated = translateText(original.trim(), currentLang);
        if (translated !== original) {
          element.setAttribute("placeholder", translated);
        }
      });
  }, []);

  useEffect(() => {
    applyDomTranslation();
    const timer = setTimeout(applyDomTranslation, 350);
    const observer = new MutationObserver(() => {
      clearTimeout(observer.debounceTimer);
      observer.debounceTimer = setTimeout(applyDomTranslation, 150);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      clearTimeout(timer);
      clearTimeout(observer.debounceTimer);
      observer.disconnect();
    };
  }, [applyDomTranslation, lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside <LanguageProvider>");
  }
  return context;
};

export default dict;