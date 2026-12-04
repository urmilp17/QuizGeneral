// app.js — Main quiz application logic
// Global state
let user = JSON.parse(localStorage.getItem("mumbaiQuizUser") || "null");
let selectedLanguage = localStorage.getItem("mumbaiQuizLanguage") || "en";
if (!["en", "mr", "hi"].includes(selectedLanguage)) selectedLanguage = "en";
// Each attempt draws 20 unique questions from the full question bank.
const QUIZ_LENGTH = Math.min(20, questions.length);
let quizQuestions = [];
let usedQuestionIndexes = new Set();
let currentDifficulty = "easy";
let consecutiveEasyCorrect = 0;
let answers = [];
let current = 0;
let timeLeft = 600;
let timerId = null;
let submitted = false;
let latestResult = null;

// Proctoring variables
let violations = 0;
let proctoringActive = false;
let violationLogs = [];
const MAX_VIOLATIONS = 3;

// DOM helper
const $ = (id) => document.getElementById(id);

// Page navigation
function showPage(id) {
  document
    .querySelectorAll(".page")
    .forEach((p) => p.classList.remove("active"));
  $(id).classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Complete interface localization (English, Marathi and Hindi).
const translations = {
  en: {
    pageTitle: "Explore Mumbai | Tourism Quiz",
    brandSub: "History · Heritage · Culture",
    headerNote:
      "A sample tourism learning experience\nThree-page quiz demonstration",
    eyebrow: "Discover the city of dreams",
    heroTitle: "Mumbai, beyond the ordinary.",
    heroText:
      "Explore the city's iconic landmarks, vibrant culture and fascinating history — then test what you have learned.",
    languageLabel: "Choose your preferred language",
    loginTitle: "Participant login",
    loginNote:
      "This is a demonstration login. Your name and email are saved only in this browser using local storage. No account or server is contacted.",
    nameLabel: "Full name",
    emailLabel: "Email address",
    namePlaceholder: "e.g. Aditi Sharma",
    emailPlaceholder: "name@example.com",
    continue: "Continue to learning material →",
    quizOverview: "Quiz overview",
    overviewText: "A short knowledge check about Mumbai tourism.",
    questions: "Questions",
    minutes: "Minutes",
    passMark: "Pass mark",
    demoRules:
      "Demo rules: one question at a time, adaptive difficulty, randomized questions and automatic scoring. This mock-up does not provide secure proctoring.",
    learningTitle: "Learn before you take the quiz",
    learningText:
      "Watch the introductory Mumbai tourism video below. You can also open the reference material before starting the quiz.",
    videoNote: "Video hosted by YouTube · Opens within this page",
    referenceTitle: "Quiz reference material",
    openEnglish: "Open English PDF",
    openMarathi: "मराठी PDF उघडा",
    referenceHindiNote:
      "A Hindi reference PDF has not been added yet. English and Marathi materials are available.",
    loginHint: "Log in above to unlock the quiz.",
    start: "Start 20-question quiz →",
    quizTitle: "Tourism knowledge check",
    remaining: "remaining",
    previous: "← Previous",
    next: "Next question →",
    last: "Last question",
    answered: "answered",
    submit: "Submit quiz",
    monitorTitle: "Examination Monitoring",
    monitoring: "Monitoring is active.",
    violations: "Violations",
    completed: "Quiz completed",
    wellDone: "Well done,",
    resultIntro: "Here is your Mumbai Tourism quiz result.",
    yourScore: "YOUR SCORE",
    passed: "Congratulations! You passed.",
    failed: "Keep learning and try again!",
    correct: "Correct",
    incorrect: "Incorrect",
    total: "Total",
    certificateNote: "Demo only: no official certificate is issued.",
    review: "Review answers",
    restart: "Take quiz again",
    reviewTitle: "Answer review",
    yourAnswer: "Your answer:",
    correctAnswer: "Correct answer:",
    notAnswered: "Not answered",
    proctorReport: "Examination Monitoring Report",
    totalViolations: "Total violations:",
    normal: "Normal",
    flagged: "Flagged",
    warning: "Warning",
    tabSwitch: "Tab switching detected",
    fullscreenExit: "Fullscreen mode exited",
    fullscreenFailed:
      "Fullscreen could not be enabled. Please use fullscreen mode if supported.",
    submitUnanswered: "You have unanswered question(s). Submit anyway?",
    confirmSubmit:
      "Submit your quiz now? You cannot change answers after submission.",
    certificateOnlyPass:
      "A certificate is available only after passing the quiz.",
    certHeading: "Certificate of Achievement",
    certSub: "This certificate is proudly presented to",
    certDesc: "For successfully completing the",
    certCourse: "Mumbai Tourism Knowledge Assessment",
    certScore: "Score:",
    certDate: "Date:",
    certId: "Certificate ID:",
    signatory: "Authorized Signatory",
    issuing: "Issuing Authority",
    footer:
      "Explore Mumbai · Front-end demonstration · Sample questions for demonstration only",
  },
  mr: {
    pageTitle: "मुंबईची सफर | पर्यटन प्रश्नमंजुषा",
    brandSub: "इतिहास · वारसा · संस्कृती",
    headerNote: "पर्यटन शिक्षणाचा नमुना अनुभव\nतीन पानांची प्रश्नमंजुषा",
    eyebrow: "स्वप्नांच्या शहराचा शोध घ्या",
    heroTitle: "मुंबई, नेहमीपेक्षा काही वेगळी.",
    heroText:
      "शहरातील प्रसिद्ध स्थळे, समृद्ध संस्कृती आणि रंजक इतिहास जाणून घ्या — आणि नंतर तुमच्या ज्ञानाची चाचणी घ्या.",
    languageLabel: "तुमची पसंतीची भाषा निवडा",
    loginTitle: "सहभागी नोंदणी",
    loginNote:
      "ही प्रात्यक्षिक नोंदणी आहे. तुमचे नाव आणि ईमेल फक्त या ब्राउझरमध्ये साठवले जातात. कोणत्याही सर्व्हरशी संपर्क साधला जात नाही.",
    nameLabel: "पूर्ण नाव",
    emailLabel: "ईमेल पत्ता",
    namePlaceholder: "उदा. अदिती शर्मा",
    emailPlaceholder: "name@example.com",
    continue: "अभ्यास साहित्याकडे जा →",
    quizOverview: "प्रश्नमंजुषेची माहिती",
    overviewText: "मुंबई पर्यटनावरील ज्ञानाची छोटी चाचणी.",
    questions: "प्रश्न",
    minutes: "मिनिटे",
    passMark: "उत्तीर्ण गुण",
    demoRules:
      "नमुना नियम: एका वेळी एक प्रश्न, बदलती अवघडपातळी, यादृच्छिक प्रश्न आणि स्वयंचलित गुणांकन. ही प्रणाली सुरक्षित प्रॉक्टरिंग देत नाही.",
    learningTitle: "प्रश्नमंजुषेपूर्वी अभ्यास करा",
    learningText:
      "खालील मुंबई पर्यटनावरील परिचयात्मक व्हिडिओ पहा. प्रश्नमंजुषा सुरू करण्यापूर्वी संदर्भ साहित्यही उघडू शकता.",
    videoNote: "YouTube वरील व्हिडिओ · याच पानावर पाहता येईल",
    referenceTitle: "प्रश्नमंजुषेसाठी संदर्भ साहित्य",
    openEnglish: "English PDF उघडा",
    openMarathi: "मराठी PDF उघडा",
    referenceHindiNote:
      "हिंदी संदर्भ PDF अद्याप उपलब्ध नाही. इंग्रजी आणि मराठी साहित्य उपलब्ध आहे.",
    loginHint: "प्रश्नमंजुषा सुरू करण्यासाठी प्रथम नोंदणी करा.",
    start: "२० प्रश्नांची प्रश्नमंजुषा सुरू करा →",
    quizTitle: "पर्यटन ज्ञान चाचणी",
    remaining: "शिल्लक",
    previous: "← मागील",
    next: "पुढील प्रश्न →",
    last: "शेवटचा प्रश्न",
    answered: "उत्तरे दिली",
    submit: "प्रश्नमंजुषा सबमिट करा",
    monitorTitle: "परीक्षा निरीक्षण",
    monitoring: "निरीक्षण सुरू आहे.",
    violations: "नियमभंग",
    completed: "प्रश्नमंजुषा पूर्ण",
    wellDone: "छान काम केले,",
    resultIntro: "मुंबई पर्यटन प्रश्नमंजुषेचा निकाल खाली दिला आहे.",
    yourScore: "तुमचे गुण",
    passed: "अभिनंदन! तुम्ही उत्तीर्ण झाला आहात.",
    failed: "अभ्यास सुरू ठेवा आणि पुन्हा प्रयत्न करा!",
    correct: "बरोबर",
    incorrect: "चूक",
    total: "एकूण",
    certificateNote:
      "ही केवळ प्रात्यक्षिक आवृत्ती आहे; अधिकृत प्रमाणपत्र दिले जात नाही.",
    review: "उत्तरे तपासा",
    restart: "पुन्हा प्रश्नमंजुषा द्या",
    reviewTitle: "उत्तरांचा आढावा",
    yourAnswer: "तुमचे उत्तर:",
    correctAnswer: "योग्य उत्तर:",
    notAnswered: "उत्तर दिले नाही",
    proctorReport: "परीक्षा निरीक्षण अहवाल",
    totalViolations: "एकूण नियमभंग:",
    normal: "सामान्य",
    flagged: "चिन्हांकित",
    warning: "सूचना",
    tabSwitch: "दुसऱ्या टॅबवर जाणे आढळले",
    fullscreenExit: "पूर्ण-स्क्रीन मोड बंद केला",
    fullscreenFailed:
      "पूर्ण-स्क्रीन मोड सुरू करता आला नाही. शक्य असल्यास पूर्ण-स्क्रीन वापरा.",
    submitUnanswered: "काही प्रश्न अनुत्तरित आहेत. तरीही सबमिट करायचे का?",
    confirmSubmit:
      "आता प्रश्नमंजुषा सबमिट करायची का? सबमिट केल्यानंतर उत्तरे बदलता येणार नाहीत.",
    certificateOnlyPass: "प्रमाणपत्र फक्त उत्तीर्ण झाल्यानंतर उपलब्ध होईल.",
    certHeading: "यशाचे प्रमाणपत्र",
    certSub: "हे प्रमाणपत्र सन्मानपूर्वक प्रदान करण्यात येत आहे",
    certDesc: "यशस्वीरित्या पूर्ण केल्याबद्दल",
    certCourse: "मुंबई पर्यटन ज्ञान मूल्यांकन",
    certScore: "प्राप्त गुण:",
    certDate: "दिनांक:",
    certId: "प्रमाणपत्र क्रमांक:",
    signatory: "अधिकृत स्वाक्षरीकर्ता",
    issuing: "प्रमाणपत्र देणारी संस्था",
    footer: "मुंबईची सफर · संकेतस्थळाचे प्रात्यक्षिक · नमुना प्रश्न",
  },
  hi: {
    pageTitle: "मुंबई की सैर | पर्यटन प्रश्नोत्तरी",
    brandSub: "इतिहास · विरासत · संस्कृति",
    headerNote: "पर्यटन सीखने का एक नमूना अनुभव\nतीन पृष्ठों की प्रश्नोत्तरी",
    eyebrow: "सपनों के शहर को जानें",
    heroTitle: "मुंबई, आम से कुछ अलग।",
    heroText:
      "शहर के प्रसिद्ध स्थलों, जीवंत संस्कृति और रोचक इतिहास को जानें — फिर अपने ज्ञान की जाँच करें।",
    languageLabel: "अपनी पसंदीदा भाषा चुनें",
    loginTitle: "प्रतिभागी लॉगिन",
    loginNote:
      "यह एक डेमो लॉगिन है। आपका नाम और ईमेल केवल इसी ब्राउज़र में सहेजे जाते हैं। किसी सर्वर से संपर्क नहीं किया जाता।",
    nameLabel: "पूरा नाम",
    emailLabel: "ईमेल पता",
    namePlaceholder: "उदा. अदिति शर्मा",
    emailPlaceholder: "name@example.com",
    continue: "अध्ययन सामग्री पर जाएँ →",
    quizOverview: "प्रश्नोत्तरी की जानकारी",
    overviewText: "मुंबई पर्यटन के बारे में एक छोटी ज्ञान-जाँच।",
    questions: "प्रश्न",
    minutes: "मिनट",
    passMark: "उत्तीर्ण अंक",
    demoRules:
      "डेमो नियम: एक समय में एक प्रश्न, अनुकूल कठिनाई स्तर, यादृच्छिक प्रश्न और स्वचालित अंक। यह नमूना सुरक्षित प्रॉक्टरिंग प्रदान नहीं करता।",
    learningTitle: "प्रश्नोत्तरी से पहले अध्ययन करें",
    learningText:
      "नीचे मुंबई पर्यटन का परिचयात्मक वीडियो देखें। प्रश्नोत्तरी शुरू करने से पहले संदर्भ सामग्री भी खोल सकते हैं।",
    videoNote: "YouTube वीडियो · इसी पृष्ठ पर उपलब्ध",
    referenceTitle: "प्रश्नोत्तरी के लिए संदर्भ सामग्री",
    openEnglish: "अंग्रेज़ी PDF खोलें",
    openMarathi: "मराठी PDF खोलें",
    referenceHindiNote:
      "हिंदी संदर्भ PDF अभी उपलब्ध नहीं है। अंग्रेज़ी और मराठी सामग्री उपलब्ध है।",
    loginHint: "प्रश्नोत्तरी शुरू करने के लिए पहले लॉगिन करें।",
    start: "२० प्रश्नों की प्रश्नोत्तरी शुरू करें →",
    quizTitle: "पर्यटन ज्ञान जाँच",
    remaining: "शेष",
    previous: "← पिछला",
    next: "अगला प्रश्न →",
    last: "अंतिम प्रश्न",
    answered: "उत्तर दिए",
    submit: "प्रश्नोत्तरी जमा करें",
    monitorTitle: "परीक्षा निगरानी",
    monitoring: "निगरानी सक्रिय है।",
    violations: "उल्लंघन",
    completed: "प्रश्नोत्तरी पूरी हुई",
    wellDone: "बहुत अच्छा,",
    resultIntro: "आपका मुंबई पर्यटन प्रश्नोत्तरी परिणाम यहाँ है।",
    yourScore: "आपका स्कोर",
    passed: "बधाई हो! आप उत्तीर्ण हुए।",
    failed: "सीखते रहें और फिर प्रयास करें!",
    correct: "सही",
    incorrect: "गलत",
    total: "कुल",
    certificateNote: "केवल डेमो: कोई आधिकारिक प्रमाणपत्र जारी नहीं किया जाता।",
    review: "उत्तर देखें",
    restart: "फिर से प्रश्नोत्तरी दें",
    reviewTitle: "उत्तर समीक्षा",
    yourAnswer: "आपका उत्तर:",
    correctAnswer: "सही उत्तर:",
    notAnswered: "उत्तर नहीं दिया",
    proctorReport: "परीक्षा निगरानी रिपोर्ट",
    totalViolations: "कुल उल्लंघन:",
    normal: "सामान्य",
    flagged: "चिह्नित",
    warning: "चेतावनी",
    tabSwitch: "दूसरे टैब पर जाना पाया गया",
    fullscreenExit: "फुल-स्क्रीन मोड बंद किया गया",
    fullscreenFailed:
      "फुल-स्क्रीन शुरू नहीं हो सकी। उपलब्ध होने पर फुल-स्क्रीन का उपयोग करें।",
    submitUnanswered: "कुछ प्रश्नों के उत्तर नहीं दिए गए हैं। फिर भी जमा करें?",
    confirmSubmit:
      "क्या आप अभी प्रश्नोत्तरी जमा करना चाहते हैं? जमा करने के बाद उत्तर नहीं बदल सकेंगे।",
    certificateOnlyPass: "प्रमाणपत्र केवल उत्तीर्ण होने पर उपलब्ध है।",
    certHeading: "उपलब्धि प्रमाणपत्र",
    certSub: "यह प्रमाणपत्र सम्मानपूर्वक प्रदान किया जाता है",
    certDesc: "सफलतापूर्वक पूरा करने के लिए",
    certCourse: "मुंबई पर्यटन ज्ञान मूल्यांकन",
    certScore: "प्राप्त अंक:",
    certDate: "दिनांक:",
    certId: "प्रमाणपत्र क्रमांक:",
    signatory: "अधिकृत हस्ताक्षरकर्ता",
    issuing: "जारी करने वाली संस्था",
    footer: "मुंबई की सैर · फ्रंट-एंड डेमो · नमूना प्रश्न",
  },
};

function t(key) {
  return translations[selectedLanguage]?.[key] ?? translations.en[key] ?? key;
}
function localizePage() {
  const lang = translations[selectedLanguage] ? selectedLanguage : "en";
  document.documentElement.lang = lang;
  document.title = t("pageTitle");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (translations[lang][key] !== undefined)
      el.textContent = translations[lang][key];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (translations[lang][key] !== undefined)
      el.placeholder = translations[lang][key];
  });
  document.querySelectorAll("[data-language]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.language === lang);
    btn.setAttribute("aria-pressed", String(btn.dataset.language === lang));
  });
  const toggle = $("language-toggle");
  if (toggle) toggle.setAttribute("aria-label", t("languageLabel"));
  if ($("language")) $("language").value = lang;
  const hint = $("reference-hindi-note");
  if (hint) hint.hidden = lang !== "hi";
  if ($("page-quiz")?.classList.contains("active") && quizQuestions.length)
    renderQuestion();
  if ($("page-result")?.classList.contains("active") && latestResult)
    renderResultReview();
}

function changeLanguage(lang) {
  if (!["en", "mr", "hi"].includes(lang)) return;
  selectedLanguage = lang;
  localStorage.setItem("mumbaiQuizLanguage", lang);
  localizePage();
}

// Login persistence
function setLoggedIn() {
  if (user) {
    $("name").value = user.name || "";
    $("email").value = user.email || "";
    $("welcome-back").textContent =
      selectedLanguage === "mr"
        ? `${user.name} यांची माहिती या ब्राउझरमध्ये जतन केली आहे.`
        : selectedLanguage === "hi"
          ? `${user.name} की जानकारी इस ब्राउज़र में सहेजी गई है।`
          : "Saved locally as " + user.name + ".";
    $("start-quiz").disabled = false;
    $("login-hint").textContent = t("loginHint");
  }
}

// Proctoring: register a violation
function registerViolation(reason) {
  if (!proctoringActive || submitted) return;

  violations++;
  const timestamp = new Date().toLocaleTimeString();
  violationLogs.push({ reason, time: timestamp });

  $("violation-count").textContent = violations + " / " + MAX_VIOLATIONS;
  $("proctor-warning").style.display = "block";
  $("proctor-warning").textContent =
    `${t("warning")} ${toDevanagari(violations)}: ${reason}.`;
  $("proctor-status").textContent = t("flagged");

  if (violations >= MAX_VIOLATIONS) {
    $("proctor-warning").textContent =
      selectedLanguage === "mr"
        ? "कमाल नियमभंग मर्यादा पूर्ण झाली. तुमची परीक्षा सबमिट होत आहे."
        : selectedLanguage === "hi"
          ? "अधिकतम उल्लंघन सीमा पूरी हुई। आपका प्रयास जमा किया जा रहा है।"
          : "Maximum violations reached. Your attempt is being submitted.";
    proctoringActive = false;
    setTimeout(() => {
      submitQuiz(true);
    }, 1500);
  }
}

// Proctoring: tab switching detection
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    registerViolation(t("tabSwitch"));
  }
});

// Proctoring: fullscreen exit detection
document.addEventListener("fullscreenchange", () => {
  if (proctoringActive && !document.fullscreenElement && !submitted) {
    registerViolation(t("fullscreenExit"));
  }
});

// Screenshot deterrence (best-effort only)
function blurQuiz(reason) {
    if (!proctoringActive || submitted) return;

    document.body.classList.add("quiz-blurred");
    registerViolation(reason);
}

function unblurQuiz() {
    document.body.classList.remove("quiz-blurred");
}

// Detect window losing focus
window.addEventListener("blur", () => {
    blurQuiz("Browser window lost focus");
});

// Restore when window regains focus
window.addEventListener("focus", () => {
    unblurQuiz();
});

// Detect when tab becomes hidden
document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        blurQuiz("Page became hidden");
    } else {
        unblurQuiz();
    }
});

// Detect screenshot-related keyboard shortcuts where possible
document.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();

    const screenshotShortcut =
        e.key === "PrintScreen" ||
        (e.metaKey && e.shiftKey && ["3", "4", "5"].includes(key)) ||
        (e.metaKey && e.shiftKey && key === "s") ||
        (e.ctrlKey && e.shiftKey && key === "s");

    if (screenshotShortcut) {
        e.preventDefault();
        blurQuiz("Possible screenshot shortcut detected");
    }
});

document.addEventListener("keyup", (e) => {
    if (e.key === "PrintScreen") {
        blurQuiz("Print Screen key detected");
    }
});

function blurForScreenshot(reason) {
    blurQuiz(reason);

    setTimeout(() => {
        if (!document.hidden && document.hasFocus()) {
            unblurQuiz();
        }
    }, 2000);
}

// Convert Western digits to Devanagari for both Marathi and Hindi.
function toDevanagari(value) {
  if (
    !["mr", "hi"].includes(selectedLanguage) ||
    value === null ||
    value === undefined
  )
    return String(value ?? "");
  return String(value).replace(
    /[0-9]/g,
    (digit) => "०१२३४५६७८९"[Number(digit)],
  );
}

// Pick a random unused question from the requested difficulty.
function pickQuestion(difficulty) {
  const available = questions
    .map((question, index) => ({ question, index }))
    .filter(
      ({ question, index }) =>
        !usedQuestionIndexes.has(index) &&
        (question.difficulty || "easy") === difficulty,
    );

  // If a difficulty group is exhausted, use any remaining question.
  const fallback = available.length
    ? available
    : questions
        .map((question, index) => ({ question, index }))
        .filter(({ index }) => !usedQuestionIndexes.has(index));

  if (!fallback.length) return null;
  const chosen = fallback[Math.floor(Math.random() * fallback.length)];
  usedQuestionIndexes.add(chosen.index);
  return chosen.question;
}

// Determine the difficulty of the next question from the answer just given.
function chooseNextDifficulty(previousQuestion, previousAnswer) {
  if (
    !previousQuestion ||
    previousAnswer === null ||
    previousAnswer === undefined
  ) {
    consecutiveEasyCorrect = 0;
    return "easy";
  }

  const difficulty = previousQuestion.difficulty || "easy";
  const isCorrect = previousAnswer === previousQuestion.a;

  if (difficulty === "easy") {
    consecutiveEasyCorrect = isCorrect ? consecutiveEasyCorrect + 1 : 0;
    if (consecutiveEasyCorrect >= 2) {
      consecutiveEasyCorrect = 0;
      return "hard";
    }
    return "easy";
  }

  consecutiveEasyCorrect = 0;
  if (difficulty === "hard") {
    return isCorrect ? "medium" : "easy";
  }

  // Medium questions act as the bridge: correct -> hard, incorrect -> easy.
  if (difficulty === "medium") {
    return isCorrect ? "hard" : "easy";
  }

  return "easy";
}

function appendNextQuestion() {
  if (quizQuestions.length >= QUIZ_LENGTH) return false;
  const previousQuestion = quizQuestions[quizQuestions.length - 1];
  const previousAnswer = answers[answers.length - 1];
  currentDifficulty = chooseNextDifficulty(previousQuestion, previousAnswer);
  const nextQuestion = pickQuestion(currentDifficulty);
  if (!nextQuestion) return false;
  quizQuestions.push(nextQuestion);
  answers.push(null);
  return true;
}

// Rendering a single question
function renderQuestion() {
  const q = quizQuestions[current];
  if (!q) return;
  const localizedQuestion =
    selectedLanguage === "mr" ? q.mr : selectedLanguage === "hi" ? q.hi : null;
  const questionText = localizedQuestion?.q || q.q;
  const questionOptions = localizedQuestion?.o || q.o;

  $("question-number").textContent =
    selectedLanguage === "en"
      ? `QUESTION ${current + 1} OF ${QUIZ_LENGTH}`
      : `${selectedLanguage === "mr" ? "प्रश्न" : "प्रश्न"} ${toDevanagari(current + 1)} / ${toDevanagari(QUIZ_LENGTH)}`;
  $("question-text").textContent = toDevanagari(questionText);
  $("progress-bar").style.width = ((current + 1) / QUIZ_LENGTH) * 100 + "%";
  $("options").innerHTML = "";

  questionOptions.forEach((opt, i) => {
    const label = document.createElement("label");
    label.className = "option" + (answers[current] === i ? " selected" : "");
    label.innerHTML = `<input type="radio" name="answer" ${answers[current] === i ? "checked" : ""}/><span></span>`;
    label.querySelector("span").textContent = toDevanagari(opt);
    label.addEventListener("click", () => {
      answers[current] = i;
      renderQuestion();
    });
    $("options").appendChild(label);
  });

  $("prev").disabled = current === 0;
  $("next").disabled =
    current === QUIZ_LENGTH - 1 && quizQuestions.length >= QUIZ_LENGTH;
  $("next").textContent =
    current === QUIZ_LENGTH - 1 && quizQuestions.length >= QUIZ_LENGTH
      ? t("last")
      : t("next");
  const answeredTotal = answers.filter((a) => a !== null).length;
  $("answered-count").textContent =
    selectedLanguage === "en"
      ? `${answeredTotal} of ${QUIZ_LENGTH} answered`
      : `${toDevanagari(answeredTotal)} / ${toDevanagari(QUIZ_LENGTH)} ${t("answered")}`;

  // Navigator shows only questions already selected for this attempt.
  $("question-nav").innerHTML = "";
  quizQuestions.forEach((_, i) => {
    const b = document.createElement("button");
    b.className =
      "q-dot" +
      (answers[i] !== null ? " done" : "") +
      (i === current ? " current" : "");
    b.textContent = toDevanagari(i + 1);
    b.addEventListener("click", () => {
      current = i;
      renderQuestion();
    });
    $("question-nav").appendChild(b);
  });
}

// Timer
function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    timeLeft--;
    const m = String(Math.floor(timeLeft / 60)).padStart(2, "0");
    const s = String(timeLeft % 60).padStart(2, "0");
    $("timer").textContent = m + ":" + s;
    if (timeLeft <= 0) {
      clearInterval(timerId);
      submitQuiz(true);
    }
  }, 1000);
}

// Submit & score
function submitQuiz(auto) {
  if (submitted) return;
  submitted = true;
  proctoringActive = false;
  clearInterval(timerId);

  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }

  const correct = answers.reduce(
    (n, a, i) => n + (a === quizQuestions[i].a ? 1 : 0),
    0,
  );
  const wrong = quizQuestions.length - correct;
  const pct = Math.round((correct / quizQuestions.length) * 100);

  latestResult = {
    name: user.name,
    score: correct,
    total: quizQuestions.length,
    percentage: pct,
    passed: pct >= 60,
    language: selectedLanguage,
    date: new Date(),
  };

  $("result-name").textContent = user?.name || "Participant";
  $("score-percent").textContent = pct + "%";
  $("correct-count").textContent = correct;
  $("wrong-count").textContent = wrong;
  $("total-count").textContent = quizQuestions.length;

  const passed = pct >= 60;
  $("result-status").textContent = passed ? t("passed") : t("failed");
  $("result-message").textContent =
    selectedLanguage === "en"
      ? `You scored ${correct} out of ${quizQuestions.length}. ${passed ? "You achieved the demonstration passing score of 60%." : "The demonstration passing score is 60%."}`
      : `${selectedLanguage === "mr" ? "तुम्हाला" : "आपको"} ${toDevanagari(correct)} / ${toDevanagari(quizQuestions.length)} ${selectedLanguage === "mr" ? "गुण मिळाले." : "अंक मिले।"}`;
  $("certificate-note").textContent = t("certificateNote");

  // Build proctoring report
  const proctorReport = document.createElement("div");
  proctorReport.className = "notice";
  proctorReport.style.marginTop = "15px";
  proctorReport.innerHTML = `<strong>${t("proctorReport")}</strong><br>${t("totalViolations")} ${toDevanagari(violations)}<br>${t("normal")}: ${violations >= MAX_VIOLATIONS ? t("flagged") : t("normal")}`;
  violationLogs.forEach((log) => {
    const p = document.createElement("p");
    p.textContent = log.reason + " - " + log.time;
    proctorReport.appendChild(p);
  });
  $("certificate-note").after(proctorReport);

  renderResultReview();

  showPage("page-result");
}

function renderResultReview() {
  $("review-list").innerHTML = "";
  quizQuestions.forEach((q, i) => {
    const localizedQuestion =
      selectedLanguage === "mr"
        ? q.mr
        : selectedLanguage === "hi"
          ? q.hi
          : null;
    const qText = localizedQuestion?.q || q.q;
    const qOptions = localizedQuestion?.o || q.o;
    const qExplanation =
      selectedLanguage === "mr"
        ? q.eMr || q.e
        : selectedLanguage === "hi"
          ? q.eHi || q.e
          : q.e;
    const div = document.createElement("div");
    div.style.padding = "13px 0";
    div.style.borderBottom = "1px solid var(--line)";
    const p = document.createElement("p");
    p.style.fontWeight = "800";
    p.textContent = `${toDevanagari(i + 1)}. ${toDevanagari(qText)}`;
    const ans = document.createElement("p");
    ans.style.margin = "6px 0";
    ans.textContent = `${t("yourAnswer")} ${answers[i] === null ? t("notAnswered") : toDevanagari(qOptions[answers[i]])}`;
    const right = document.createElement("p");
    right.style.margin = "6px 0";
    right.style.color = "#21867b";
    right.textContent = `${t("correctAnswer")} ${toDevanagari(qOptions[q.a])}`;
    const expl = document.createElement("p");
    expl.className = "muted";
    expl.style.fontSize = "13px";
    expl.textContent = toDevanagari(qExplanation || "");
    div.append(p, ans, right, expl);
    $("review-list").appendChild(div);
  });
}

function generateCertificate() {
  if (!latestResult || !latestResult.passed) {
    alert(t("certificateOnlyPass"));
    return;
  }

  const certLang = latestResult.language || "en";
  const isMarathi = certLang === "mr";
  const isHindi = certLang === "hi";

  const certificateID = "MUM-" + Date.now().toString(36).toUpperCase();

  document.getElementById("cert-heading").textContent = isMarathi
    ? "यशाचे प्रमाणपत्र"
    : isHindi
      ? "उपलब्धि प्रमाणपत्र"
      : "Certificate of Achievement";

  document.getElementById("cert-subheading").textContent = isMarathi
    ? "हे प्रमाणपत्र सन्मानपूर्वक प्रदान करण्यात येत आहे"
    : isHindi
      ? "यह प्रमाणपत्र सम्मानपूर्वक प्रदान किया जाता है"
      : "This certificate is proudly presented to";

  document.getElementById("cert-name").textContent = latestResult.name;

  document.getElementById("cert-description").textContent = isMarathi
    ? "यशस्वीरित्या पूर्ण केल्याबद्दल"
    : isHindi
      ? "सफलतापूर्वक पूरा करने के लिए"
      : "For successfully completing the";

  document.getElementById("cert-course").textContent = isMarathi
    ? "मुंबई पर्यटन ज्ञान मूल्यांकन"
    : isHindi
      ? "मुंबई पर्यटन ज्ञान मूल्यांकन"
      : "Mumbai Tourism Knowledge Assessment";

  document.getElementById("cert-score").textContent = isMarathi
    ? `प्राप्त गुण: ${toDevanagari(latestResult.score)} / ${toDevanagari(latestResult.total)} (${toDevanagari(latestResult.percentage)}%)`
    : isHindi
      ? `प्राप्त अंक: ${toDevanagari(latestResult.score)} / ${toDevanagari(latestResult.total)} (${toDevanagari(latestResult.percentage)}%)`
      : `Score: ${latestResult.score} / ${latestResult.total} (${latestResult.percentage}%)`;

  document.getElementById("cert-date").textContent =
    (isMarathi ? "दिनांक: " : isHindi ? "दिनांक: " : "Date: ") +
    latestResult.date.toLocaleDateString(
      isMarathi ? "mr-IN" : isHindi ? "hi-IN" : "en-IN",
    );

  document.getElementById("cert-id").textContent =
    (isMarathi
      ? "प्रमाणपत्र क्रमांक: "
      : isHindi
        ? "प्रमाणपत्र क्रमांक: "
        : "Certificate ID: ") + certificateID;

  document.body.classList.add("print-certificate");

  // Wait for Eczar to load before printing
  document.fonts.ready.then(() => window.print());
}

// Restore normal website after printing
window.addEventListener("afterprint", () => {
  document.body.classList.remove("print-certificate");
});

// ── Event listeners ──────────────────────────────────────────

// Language toggle below the learning video
document.querySelectorAll("[data-language]").forEach((btn) => {
  btn.addEventListener("click", () => changeLanguage(btn.dataset.language));
});
if ($("language"))
  $("language").addEventListener("change", (e) =>
    changeLanguage(e.target.value),
  );

// Login form submit
$("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  user = {
    name: $("name").value.trim(),
    email: $("email").value.trim(),
  };
  localStorage.setItem("mumbaiQuizUser", JSON.stringify(user));
  setLoggedIn();
});

// Start quiz
$("start-quiz").addEventListener("click", async () => {
  if (!user) return;

  usedQuestionIndexes = new Set();
  quizQuestions = [];
  answers = [];
  current = 0;
  currentDifficulty = "easy";
  consecutiveEasyCorrect = 0;
  const firstQuestion = pickQuestion("easy");
  if (!firstQuestion) {
    alert("No questions are available in the question bank.");
    return;
  }
  quizQuestions.push(firstQuestion);
  answers.push(null);
  timeLeft = 600;
  submitted = false;
  violations = 0;
  violationLogs = [];

  $("violation-count").textContent = "0 / 3";
  $("proctor-warning").style.display = "none";
  $("proctor-status").textContent = "Monitoring is active.";
  $("participant-label").textContent =
    (selectedLanguage === "mr"
      ? "सहभागी: "
      : selectedLanguage === "hi"
        ? "प्रतिभागी: "
        : "Participant: ") + user.name;

  showPage("page-quiz");
  renderQuestion();
  proctoringActive = true;

  try {
    await document.documentElement.requestFullscreen();
  } catch (error) {
    $("proctor-warning").style.display = "block";
    $("proctor-warning").textContent = t("fullscreenFailed");
  }

  startTimer();
});

// Prev / Next
$("prev").addEventListener("click", () => {
  if (current > 0) {
    current--;
    renderQuestion();
  }
});

$("next").addEventListener("click", () => {
  // Move through already selected questions when reviewing earlier answers.
  if (current < quizQuestions.length - 1) {
    current++;
    renderQuestion();
    return;
  }

  // At the end of the selected sequence, choose the next question adaptively.
  if (quizQuestions.length < QUIZ_LENGTH && appendNextQuestion()) {
    current = quizQuestions.length - 1;
    renderQuestion();
  }
});

// Submit
$("submit").addEventListener("click", () => {
  const unanswered = answers.filter((a) => a === null).length;
  if (
    unanswered &&
    !confirm(
      selectedLanguage === "mr"
        ? `${toDevanagari(unanswered)} प्रश्न अनुत्तरित आहेत. तरीही सबमिट करायचे का?`
        : selectedLanguage === "hi"
          ? `${toDevanagari(unanswered)} प्रश्नों के उत्तर नहीं दिए गए हैं। फिर भी जमा करें?`
          : `You have ${unanswered} unanswered question(s). Submit anyway?`,
    )
  )
    return;
  if (confirm(t("confirmSubmit"))) submitQuiz(false);
});

// Review toggle
$("review").addEventListener("click", () => {
  const p = $("review-panel");
  p.style.display = p.style.display === "none" ? "block" : "none";
});

// Restart
$("restart").addEventListener("click", () => {
  showPage("page-login");
});

// Init
setLoggedIn();
localizePage();

// Reference PDFs are local assets; keep both available regardless of UI language.
const refEnglish = $("reference-english");
const refMarathi = $("reference-marathi");
if (refEnglish) refEnglish.href = "assets/material/Mumbai_(English).pdf";
if (refMarathi)
  refMarathi.href =
    "assets/material/" + encodeURIComponent("मुंबई_(मराठी).pdf");
