// Multi-page Mumbai Tourism quiz application. Load questions.js before this file.
import { translations } from "./translations.js";

const $ = (id) => document.getElementById(id);
const PAGE = location.pathname.split("/").pop() || "index.html";
let user = JSON.parse(localStorage.getItem("mumbaiQuizUser") || "null");
let selectedLanguage = localStorage.getItem("mumbaiQuizLanguage") || "en";
if (!["en", "mr", "hi"].includes(selectedLanguage)) selectedLanguage = "en";
const QUIZ_LENGTH = Math.min(20, questions.length);
const MAX_VIOLATIONS = 3;
let quizState = loadQuizState();
let timerId = null;
let proctoringActive = false;
let submitted = false;
let quizQuestions = [];
let answers = [];
let current = 0;
let timeLeft = 600;
let violations = 0;
let violationLogs = [];
let consecutiveEasyCorrect = 0;
let latestResult = JSON.parse(
  sessionStorage.getItem("mumbaiQuizResult") || "null",
);
let usedQuestionIndexes = new Set();

function t(key) {
  return translations[selectedLanguage]?.[key] ?? translations.en[key] ?? key;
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

document.body.classList.remove("quiz-blurred");


function toDevanagari(value) {
  if (
    !["mr", "hi"].includes(selectedLanguage) ||
    value === null ||
    value === undefined
  )
    return String(value ?? "");
  return String(value).replace(/[0-9]/g, (d) => "०१२३४५६७८९"[Number(d)]);
}
function loadQuizState() {
  try {
    return JSON.parse(sessionStorage.getItem("mumbaiQuizState") || "null");
  } catch {
    return null;
  }
}
function saveQuizState() {
  const state = {
    questionIndexes: quizQuestions.map((q) => questions.indexOf(q)),
    answers,
    current,
    timeLeft,
    violations,
    violationLogs,
    consecutiveEasyCorrect,
    submitted,
    user,
    language: selectedLanguage,
  };
  sessionStorage.setItem("mumbaiQuizState", JSON.stringify(state));
}
function restoreQuizState() {
  quizState = loadQuizState();
  if (!quizState) return false;
  quizQuestions = (quizState.questionIndexes || [])
    .map((i) => questions[i])
    .filter(Boolean);
  answers = quizState.answers || [];
  current = Math.min(
    quizState.current || 0,
    Math.max(0, quizQuestions.length - 1),
  );
  timeLeft = Number.isFinite(quizState.timeLeft) ? quizState.timeLeft : 600;
  violations = quizState.violations || 0;
  violationLogs = quizState.violationLogs || [];
  consecutiveEasyCorrect = quizState.consecutiveEasyCorrect || 0;
  submitted = !!quizState.submitted;
  usedQuestionIndexes = new Set(quizState.questionIndexes || []);
  user = quizState.user || user;
  selectedLanguage = quizState.language || selectedLanguage;
  localStorage.setItem("mumbaiQuizLanguage", selectedLanguage);
  return quizQuestions.length > 0;
}
function localizePage() {
  document.documentElement.lang = selectedLanguage;
  document.title = t("pageTitle");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (translations[selectedLanguage]?.[key] !== undefined)
      el.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (translations[selectedLanguage]?.[key] !== undefined)
      el.placeholder = t(key);
  });
  document.querySelectorAll("[data-language]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.language === selectedLanguage);
    btn.setAttribute(
      "aria-pressed",
      String(btn.dataset.language === selectedLanguage),
    );
  });
  const note = $("reference-hindi-note");
  if (note) note.hidden = selectedLanguage !== "hi";
}
function changeLanguage(lang) {
  if (!["en", "mr", "hi"].includes(lang)) return;
  selectedLanguage = lang;
  localStorage.setItem("mumbaiQuizLanguage", lang);
  if (quizQuestions.length) saveQuizState();
  localizePage();
  if (PAGE === "quiz.html" && quizQuestions.length) renderQuestion();
  if (PAGE === "result.html" && latestResult) renderResult();
}
function pickQuestion(difficulty) {
  const available = questions
    .map((question, index) => ({ question, index }))
    .filter(
      (x) =>
        !usedQuestionIndexes.has(x.index) &&
        (x.question.difficulty || "easy") === difficulty,
    );
  const remaining = available.length
    ? available
    : questions
        .map((question, index) => ({ question, index }))
        .filter((x) => !usedQuestionIndexes.has(x.index));
  if (!remaining.length) return null;
  const chosen = remaining[Math.floor(Math.random() * remaining.length)];
  usedQuestionIndexes.add(chosen.index);
  return chosen.question;
}
function nextDifficulty(q, answer) {
  if (!q || answer === null || answer === undefined) {
    consecutiveEasyCorrect = 0;
    return "easy";
  }
  const difficulty = q.difficulty || "easy";
  const correct = answer === q.a;
  if (difficulty === "easy") {
    consecutiveEasyCorrect = correct ? consecutiveEasyCorrect + 1 : 0;
    if (consecutiveEasyCorrect >= 2) {
      consecutiveEasyCorrect = 0;
      return "hard";
    }
    return "easy";
  }
  consecutiveEasyCorrect = 0;
  if (difficulty === "hard") return correct ? "medium" : "easy";
  if (difficulty === "medium") return correct ? "hard" : "easy";
  return "easy";
}
function appendNextQuestion() {
  if (quizQuestions.length >= QUIZ_LENGTH) return false;
  const q = quizQuestions[quizQuestions.length - 1];
  const next = pickQuestion(nextDifficulty(q, answers[answers.length - 1]));
  if (!next) return false;
  quizQuestions.push(next);
  answers.push(null);
  saveQuizState();
  return true;
}
function getLocalizedQuestion(q) {
  const data =
    selectedLanguage === "mr" ? q.mr : selectedLanguage === "hi" ? q.hi : null;
  return { q: data?.q || q.q, o: data?.o || q.o };
}
function renderQuestion() {
  const q = quizQuestions[current];
  if (!q) return;
  const local = getLocalizedQuestion(q);
  $("question-number").textContent =
    selectedLanguage === "en"
      ? `QUESTION ${current + 1} OF ${QUIZ_LENGTH}`
      : `प्रश्न ${toDevanagari(current + 1)} / ${toDevanagari(QUIZ_LENGTH)}`;
  $("question-text").textContent = toDevanagari(local.q);
  $("progress-bar").style.width = ((current + 1) / QUIZ_LENGTH) * 100 + "%";
  $("options").innerHTML = "";
  local.o.forEach((opt, i) => {
    const label = document.createElement("label");
    label.className = "option" + (answers[current] === i ? " selected" : "");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "answer";
    input.checked = answers[current] === i;
    const span = document.createElement("span");
    span.textContent = toDevanagari(opt);
    label.append(input, span);
    label.addEventListener("click", () => {
      answers[current] = i;
      saveQuizState();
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
  $("answered-count").textContent =
    selectedLanguage === "en"
      ? `${answers.filter((a) => a !== null).length} of ${QUIZ_LENGTH} answered`
      : `${toDevanagari(answers.filter((a) => a !== null).length)} / ${toDevanagari(QUIZ_LENGTH)} ${t("answered")}`;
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
      saveQuizState();
      renderQuestion();
    });
    $("question-nav").appendChild(b);
  });
}
function startTimer() {
  clearInterval(timerId);
  updateTimerDisplay();
  timerId = setInterval(() => {
    timeLeft--;
    updateTimerDisplay();
    saveQuizState();
    if (timeLeft <= 0) {
      clearInterval(timerId);
      submitQuiz(true);
    }
  }, 1000);
}
function updateTimerDisplay() {
  const m = String(Math.floor(timeLeft / 60)).padStart(2, "0"),
    s = String(timeLeft % 60).padStart(2, "0");
  if ($("timer"))
    $("timer").textContent =
      selectedLanguage === "en" ? `${m}:${s}` : toDevanagari(`${m}:${s}`);
}
function registerViolation(reason) {
  if (!proctoringActive || submitted) return;
  violations++;
  violationLogs.push({ reason, time: new Date().toLocaleTimeString() });
  $("violation-count").textContent =
    toDevanagari(violations) + " / " + toDevanagari(MAX_VIOLATIONS);
  $("proctor-warning").style.display = "block";
  $("proctor-warning").textContent =
    `${t("warning")} ${toDevanagari(violations)}: ${reason}`;
  $("proctor-status").textContent = t("flagged");
  saveQuizState();
  if (violations >= MAX_VIOLATIONS) {
    proctoringActive = false;
    $("proctor-warning").textContent =
      selectedLanguage === "en"
        ? "Maximum violations reached. Submitting your attempt."
        : "कमाल नियमभंग मर्यादा पूर्ण झाली. परीक्षा सबमिट होत आहे.";
    setTimeout(() => submitQuiz(true), 1200);
  }
}
function submitQuiz(auto = false) {
  if (submitted) return;
  submitted = true;
  proctoringActive = false;
  clearInterval(timerId);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const correct = answers.reduce(
    (n, a, i) => n + (a === quizQuestions[i]?.a ? 1 : 0),
    0,
  );
  const total = quizQuestions.length;
  const pct = Math.round((correct / total) * 100);
  latestResult = {
    name: user?.name || "Participant",
    score: correct,
    total,
    percentage: pct,
    passed: pct >= 60,
    language: selectedLanguage,
    date: new Date().toISOString(),
    violations,
    violationLogs,
  };
  sessionStorage.setItem("mumbaiQuizResult", JSON.stringify(latestResult));
  saveQuizState();
  location.href = "result.html";
}
function renderResult() {
  latestResult = JSON.parse(
    sessionStorage.getItem("mumbaiQuizResult") || "null",
  );
  if (!latestResult) {
    location.replace("index.html");
    return;
  }
  $("result-name").textContent = latestResult.name;
  $("score-percent").textContent = toDevanagari(latestResult.percentage) + "%";
  $("correct-count").textContent = toDevanagari(latestResult.score);
  $("wrong-count").textContent = toDevanagari(
    latestResult.total - latestResult.score,
  );
  $("total-count").textContent = toDevanagari(latestResult.total);
  $("result-status").textContent = latestResult.passed
    ? t("passed")
    : t("failed");
  $("result-message").textContent =
    selectedLanguage === "en"
      ? `You scored ${latestResult.score} out of ${latestResult.total}. ${latestResult.passed ? "You achieved the demonstration passing score of 60%." : "The demonstration passing score is 60%. "}`
      : `${toDevanagari(latestResult.score)} / ${toDevanagari(latestResult.total)} ${selectedLanguage === "mr" ? "गुण मिळाले." : "अंक मिले।"}`;
  $("certificate-note").textContent = t("certificateNote");
  $("download-certificate").disabled = !latestResult.passed;
  $("review-list").innerHTML = "";
  const st = loadQuizState();
  const qs = (st?.questionIndexes || [])
    .map((i) => questions[i])
    .filter(Boolean);
  const ans = st?.answers || [];
  qs.forEach((q, i) => {
    const local = getLocalizedQuestion(q);
    const explanation =
      selectedLanguage === "mr"
        ? q.eMr || q.e
        : selectedLanguage === "hi"
          ? q.eHi || q.e
          : q.e;
    const wrap = document.createElement("div");
    wrap.style.padding = "13px 0";
    wrap.style.borderBottom = "1px solid var(--line)";
    const p = document.createElement("p");
    p.style.fontWeight = "800";
    p.textContent = `${toDevanagari(i + 1)}. ${toDevanagari(local.q)}`;
    const a = document.createElement("p");
    a.textContent = `${t("yourAnswer")} ${ans[i] === null || ans[i] === undefined ? t("notAnswered") : toDevanagari(local.o[ans[i]])}`;
    const c = document.createElement("p");
    c.textContent = `${t("correctAnswer")} ${toDevanagari(local.o[q.a])}`;
    c.style.color = "#21867b";
    const e = document.createElement("p");
    e.className = "muted";
    e.textContent = toDevanagari(explanation || "");
    wrap.append(p, a, c, e);
    $("review-list").appendChild(wrap);
  });
  const report = document.createElement("div");
  report.className = "notice";
  report.style.marginTop = "15px";
  report.textContent = `${t("proctorReport")} — ${t("totalViolations")} ${toDevanagari(latestResult.violations || 0)} — ${(latestResult.violations || 0) >= MAX_VIOLATIONS ? t("flagged") : t("normal")}`;
  (latestResult.violationLogs || []).forEach((log) => {
    const p = document.createElement("p");
    p.textContent = `${log.reason} - ${log.time}`;
    report.appendChild(p);
  });
  $("certificate-note").after(report);
}
function generateCertificate() {
  latestResult = JSON.parse(
    sessionStorage.getItem("mumbaiQuizResult") || "null",
  );
  if (!latestResult?.passed) {
    alert(t("certificateOnlyPass"));
    return;
  }
  const lang = latestResult.language || "en";
  const mr = lang === "mr",
    hi = lang === "hi";
  $("cert-heading").textContent = mr
    ? "यशाचे प्रमाणपत्र"
    : hi
      ? "उपलब्धि प्रमाणपत्र"
      : "Certificate of Achievement";
  $("cert-subheading").textContent = mr
    ? "हे प्रमाणपत्र सन्मानपूर्वक प्रदान करण्यात येत आहे"
    : hi
      ? "यह प्रमाणपत्र सम्मानपूर्वक प्रदान किया जाता है"
      : "This certificate is proudly presented to";
  $("cert-name").textContent = latestResult.name;
  $("cert-description").textContent = mr
    ? "यशस्वीरित्या पूर्ण केल्याबद्दल"
    : hi
      ? "सफलतापूर्वक पूरा करने के लिए"
      : "For successfully completing the";
  $("cert-course").textContent =
    mr || hi
      ? "मुंबई पर्यटन ज्ञान मूल्यांकन"
      : "Mumbai Tourism Knowledge Assessment";
  $("cert-score").textContent =
    `${mr ? "प्राप्त गुण: " : hi ? "प्राप्त अंक: " : "Score: "}${toDevanagari(latestResult.score)} / ${toDevanagari(latestResult.total)} (${toDevanagari(latestResult.percentage)}%)`;
  $("cert-date").textContent =
    `${mr || hi ? "दिनांक: " : "Date: "}${new Date(latestResult.date).toLocaleDateString(mr ? "mr-IN" : hi ? "hi-IN" : "en-IN")}`;
  $("cert-id").textContent =
    `${mr ? "प्रमाणपत्र क्रमांक: " : hi ? "प्रमाणपत्र क्रमांक: " : "Certificate ID: "}MUM-${Date.now().toString(36).toUpperCase()}`;
  document.body.classList.add("print-certificate");
  document.fonts.ready.then(() => window.print());
}
window.addEventListener("afterprint", () =>
  document.body.classList.remove("print-certificate"),
);

function initIndex() {
  if (user) {
    $("name").value = user.name || "";
    $("email").value = user.email || "";
    $("start-quiz").disabled = false;
    $("welcome-back").textContent = `${user.name}`;
  }
  $("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    user = { name: $("name").value.trim(), email: $("email").value.trim() };
    localStorage.setItem("mumbaiQuizUser", JSON.stringify(user));
    $("start-quiz").disabled = false;
    $("login-hint").textContent = t("loginHint");
    $("welcome-back").textContent = user.name;
  });
  document
    .querySelectorAll("[data-language]")
    .forEach((b) =>
      b.addEventListener("click", () => changeLanguage(b.dataset.language)),
    );
  $("start-quiz").addEventListener("click", async () => {
    user = JSON.parse(localStorage.getItem("mumbaiQuizUser") || "null");
    if (!user) {
      $("login-form").reportValidity();
      return;
    }
    quizQuestions = [];
    answers = [];
    usedQuestionIndexes = new Set();
    current = 0;
    timeLeft = 600;
    violations = 0;
    violationLogs = [];
    consecutiveEasyCorrect = 0;
    submitted = false;
    const first = pickQuestion("easy");
    if (!first) {
      alert("No questions are available.");
      return;
    }
    quizQuestions.push(first);
    answers.push(null);
    saveQuizState();
    location.href = "quiz.html";
  });
}
function initQuiz() {
  if (!restoreQuizState() || submitted) {
    location.replace("index.html");
    return;
  }
  localizePage();
  $("participant-label").textContent =
    `${selectedLanguage === "en" ? "Participant" : selectedLanguage === "mr" ? "सहभागी" : "प्रतिभागी"}: ${user?.name || ""}`;
  $("violation-count").textContent =
    toDevanagari(violations) + " / " + toDevanagari(MAX_VIOLATIONS);
  renderQuestion();
  proctoringActive = true;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) registerViolation(t("tabSwitch"));
  });
  document.addEventListener("fullscreenchange", () => {
    if (proctoringActive && !document.fullscreenElement && !submitted)
      registerViolation(t("fullscreenExit"));
  });
  $("prev").addEventListener("click", () => {
    if (current > 0) {
      current--;
      saveQuizState();
      renderQuestion();
    }
  });
  $("next").addEventListener("click", () => {
    if (current < quizQuestions.length - 1) current++;
    else if (appendNextQuestion()) current = quizQuestions.length - 1;
    saveQuizState();
    renderQuestion();
  });
  $("submit").addEventListener("click", () => {
    const unanswered = answers.filter((a) => a === null).length;
    if (
      unanswered &&
      !confirm(`${toDevanagari(unanswered)} ${t("submitUnanswered")}`)
    )
      return;
    if (confirm(t("confirmSubmit"))) submitQuiz(false);
  });
  $("question-nav").setAttribute("aria-label", t("quizTitle"));
  try {
    document.documentElement.requestFullscreen().catch(() => {});
  } catch {}
  startTimer();
}
function initResult() {
  latestResult = JSON.parse(
    sessionStorage.getItem("mumbaiQuizResult") || "null",
  );
  if (!latestResult) {
    location.replace("index.html");
    return;
  }
  renderResult();
  $("review").addEventListener("click", () => {
    const p = $("review-panel");
    p.style.display = p.style.display === "none" ? "block" : "none";
  });
  $("restart").addEventListener("click", () => {
    sessionStorage.removeItem("mumbaiQuizState");
    sessionStorage.removeItem("mumbaiQuizResult");
    location.href = "index.html";
  });
  $("download-certificate").addEventListener("click", generateCertificate);
}

localizePage();
if (PAGE === "index.html") initIndex();
else if (PAGE === "quiz.html") initQuiz();
else if (PAGE === "result.html") initResult();
