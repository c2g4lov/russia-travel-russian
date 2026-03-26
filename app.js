const STORAGE_KEY = "russia-travel-russian-state-v2";
const { lessons, emergencyPhraseIds, cityGuides, generalTips } = window.appData;

const defaultState = {
  activeLessonId: lessons[0].id,
  completedLessonIds: [],
  savedPhraseIds: [],
  reviewScores: {}
};

const state = loadState();

const lessonGrid = document.getElementById("lesson-grid");
const lessonTitle = document.getElementById("lesson-title");
const lessonMeta = document.getElementById("lesson-meta");
const sceneBox = document.getElementById("scene-box");
const phraseList = document.getElementById("phrase-list");
const drillBox = document.getElementById("drill-box");
const wordCloud = document.getElementById("word-cloud");
const tipBox = document.getElementById("tip-box");
const markCompleteButton = document.getElementById("mark-complete-button");
const nextLessonButton = document.getElementById("next-lesson-button");
const completedLessonsCount = document.getElementById("completed-lessons-count");
const savedPhrasesCount = document.getElementById("saved-phrases-count");
const cityGuideCount = document.getElementById("city-guide-count");
const cityGrid = document.getElementById("city-grid");
const travelTips = document.getElementById("travel-tips");
const reviewPrompt = document.getElementById("review-prompt");
const reviewAnswer = document.getElementById("review-answer");
const reviewRussian = document.getElementById("review-russian");
const reviewPronunciation = document.getElementById("review-pronunciation");
const reviewNote = document.getElementById("review-note");
const showAnswerButton = document.getElementById("show-answer-button");
const playReviewButton = document.getElementById("play-review-button");
const memoryButtons = [...document.querySelectorAll(".memory-button")];
const emergencyList = document.getElementById("emergency-list");
const emergencySearch = document.getElementById("emergency-search");
const randomEmergencyButton = document.getElementById("random-emergency-button");
const lessonCardTemplate = document.getElementById("lesson-card-template");
const phraseTemplate = document.getElementById("phrase-template");
const cityCardTemplate = document.getElementById("city-card-template");
const emergencyItemTemplate = document.getElementById("emergency-item-template");

let reviewDeck = shuffle(getAllPhrases());
let reviewIndex = 0;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...defaultState };
    }
    const parsed = JSON.parse(raw);
    return {
      ...defaultState,
      ...parsed,
      completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
      savedPhraseIds: Array.isArray(parsed.savedPhraseIds) ? parsed.savedPhraseIds : [],
      reviewScores: typeof parsed.reviewScores === "object" && parsed.reviewScores ? parsed.reviewScores : {}
    };
  } catch (error) {
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getAllPhrases() {
  return lessons.flatMap((lesson) =>
    lesson.phrases.map((phrase) => ({
      ...phrase,
      lessonId: lesson.id,
      lessonTitle: lesson.title
    }))
  );
}

function getLessonById(id) {
  return lessons.find((lesson) => lesson.id === id) ?? lessons[0];
}

function getPhraseById(id) {
  return getAllPhrases().find((phrase) => phrase.id === id);
}

function shuffle(items) {
  const cloned = [...items];
  for (let index = cloned.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [cloned[index], cloned[randomIndex]] = [cloned[randomIndex], cloned[index]];
  }
  return cloned;
}

function renderLessonGrid() {
  lessonGrid.innerHTML = "";
  lessons.forEach((lesson) => {
    const card = lessonCardTemplate.content.firstElementChild.cloneNode(true);
    card.classList.toggle("active", lesson.id === state.activeLessonId);
    card.classList.toggle("completed", state.completedLessonIds.includes(lesson.id));
    card.querySelector(".lesson-order").textContent = `第 ${lesson.order} 课`;
    card.querySelector(".lesson-card-title").textContent = lesson.title;
    card.querySelector(".lesson-card-focus").textContent = lesson.focus;
    card.addEventListener("click", () => {
      state.activeLessonId = lesson.id;
      saveState();
      render();
      document.querySelector("#lesson-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    lessonGrid.appendChild(card);
  });
}

function renderActiveLesson() {
  const lesson = getLessonById(state.activeLessonId);
  lessonTitle.textContent = lesson.title;
  lessonMeta.innerHTML = "";

  [
    `场景：${lesson.sceneTitle}`,
    `建议时长：${lesson.duration}`,
    `难度：${lesson.level}`,
    `句块数：${lesson.phrases.length}`
  ].forEach((text) => {
    const pill = document.createElement("span");
    pill.className = "meta-pill";
    pill.textContent = text;
    lessonMeta.appendChild(pill);
  });

  sceneBox.innerHTML = `
    <p class="panel-kicker">场景说明</p>
    <h3>${lesson.sceneTitle}</h3>
    <p class="hero-text">${lesson.sceneText}</p>
  `;

  phraseList.innerHTML = "";
  lesson.phrases.forEach((phrase) => {
    const card = phraseTemplate.content.firstElementChild.cloneNode(true);
    card.querySelector(".phrase-russian").textContent = phrase.ru;
    card.querySelector(".phrase-pronunciation").textContent = phrase.pronunciation;
    card.querySelector(".phrase-chinese").textContent = phrase.zh;
    card.querySelector(".phrase-note").textContent = phrase.note;

    const playButton = card.querySelector(".play-button");
    const saveButton = card.querySelector(".save-button");
    playButton.addEventListener("click", () => speak(phrase.ru));
    updateSaveButton(saveButton, phrase.id);
    saveButton.addEventListener("click", () => toggleSavedPhrase(phrase.id, saveButton));
    phraseList.appendChild(card);
  });

  drillBox.innerHTML = `<p>${lesson.drill}</p>`;
  wordCloud.innerHTML = "";
  lesson.words.forEach((word) => {
    const chip = document.createElement("span");
    chip.className = "word-chip";
    chip.textContent = word;
    wordCloud.appendChild(chip);
  });
  tipBox.innerHTML = lesson.tips.map((tip) => `<p>${tip}</p>`).join("");
  markCompleteButton.textContent = state.completedLessonIds.includes(lesson.id) ? "已完成" : "标记完成";
  markCompleteButton.disabled = state.completedLessonIds.includes(lesson.id);
}

function renderCityGuides() {
  travelTips.innerHTML = "";
  generalTips.forEach((tip) => {
    const tipCard = document.createElement("div");
    tipCard.className = "tip-tag";
    tipCard.innerHTML = `<strong>${tip.title}</strong><span>${tip.text}</span>`;
    travelTips.appendChild(tipCard);
  });

  cityGrid.innerHTML = "";
  cityGuides.forEach((city) => {
    const card = cityCardTemplate.content.firstElementChild.cloneNode(true);
    card.querySelector(".city-kicker").textContent = `城市卡片 · ${city.name}`;
    card.querySelector(".city-title").textContent = city.name;
    card.querySelector(".city-subtitle").textContent = city.subtitle;
    card.querySelector(".city-highlight").textContent = city.highlight;
    card.querySelector(".city-phrase-russian").textContent = city.starterPhrase.ru;
    card.querySelector(".city-phrase-pronunciation").textContent = city.starterPhrase.pronunciation;
    card.querySelector(".city-phrase-chinese").textContent = city.starterPhrase.zh;
    const list = card.querySelector(".culture-list");
    city.notes.forEach((note) => {
      const line = document.createElement("p");
      line.textContent = note;
      list.appendChild(line);
    });
    cityGrid.appendChild(card);
  });
}

function renderDashboard() {
  completedLessonsCount.textContent = state.completedLessonIds.length;
  savedPhrasesCount.textContent = state.savedPhraseIds.length;
  cityGuideCount.textContent = cityGuides.length;
}

function renderReviewCard() {
  if (!reviewDeck.length) {
    reviewDeck = shuffle(getAllPhrases());
    reviewIndex = 0;
  }
  if (reviewIndex >= reviewDeck.length) {
    reviewDeck = shuffle(getAllPhrases());
    reviewIndex = 0;
  }

  const phrase = reviewDeck[reviewIndex];
  reviewPrompt.textContent = `${phrase.zh} · ${phrase.lessonTitle}`;
  reviewRussian.textContent = phrase.ru;
  reviewPronunciation.textContent = phrase.pronunciation;
  reviewNote.textContent = phrase.note;
  reviewAnswer.hidden = true;
  showAnswerButton.textContent = "显示答案";
  showAnswerButton.onclick = () => {
    reviewAnswer.hidden = false;
    showAnswerButton.textContent = "已显示";
  };
  playReviewButton.onclick = () => speak(phrase.ru);

  memoryButtons.forEach((button) => {
    button.classList.remove("active");
    button.onclick = () => {
      const scoreMap = { hard: 0, good: 1, easy: 2 };
      state.reviewScores[phrase.id] = scoreMap[button.dataset.memory];
      saveState();
      button.classList.add("active");
      reviewIndex += 1;
      setTimeout(renderReviewCard, 220);
    };
  });
}

function renderEmergencyList(keyword = "") {
  const value = keyword.trim().toLowerCase();
  const phrases = emergencyPhraseIds
    .map(getPhraseById)
    .filter(Boolean)
    .filter((phrase) => {
      if (!value) {
        return true;
      }
      return [phrase.ru, phrase.zh, phrase.pronunciation].some((text) => text.toLowerCase().includes(value));
    });

  emergencyList.innerHTML = "";
  phrases.forEach((phrase) => {
    const item = emergencyItemTemplate.content.firstElementChild.cloneNode(true);
    item.querySelector(".emergency-russian").textContent = phrase.ru;
    item.querySelector(".emergency-pronunciation").textContent = phrase.pronunciation;
    item.querySelector(".emergency-chinese").textContent = phrase.zh;
    const playButton = item.querySelector(".emergency-play-button");
    const saveButton = item.querySelector(".emergency-save-button");
    playButton.addEventListener("click", () => speak(phrase.ru));
    updateSaveButton(saveButton, phrase.id);
    saveButton.addEventListener("click", () => toggleSavedPhrase(phrase.id, saveButton));
    emergencyList.appendChild(item);
  });

  if (!phrases.length) {
    const empty = document.createElement("p");
    empty.className = "panel-note";
    empty.textContent = "没有搜到对应句子，试试更短的中文关键词或俄语单词。";
    emergencyList.appendChild(empty);
  }
}

function toggleSavedPhrase(phraseId, button) {
  const saved = state.savedPhraseIds.includes(phraseId);
  if (saved) {
    state.savedPhraseIds = state.savedPhraseIds.filter((id) => id !== phraseId);
    showToast("已取消收藏");
  } else {
    state.savedPhraseIds = [...state.savedPhraseIds, phraseId];
    showToast("已加入收藏");
  }
  saveState();
  updateSaveButton(button, phraseId);
  renderDashboard();
}

function updateSaveButton(button, phraseId) {
  const saved = state.savedPhraseIds.includes(phraseId);
  button.textContent = saved ? "已收藏" : "收藏";
  button.classList.toggle("saved", saved);
}

function markLessonComplete() {
  if (state.completedLessonIds.includes(state.activeLessonId)) {
    return;
  }
  state.completedLessonIds = [...state.completedLessonIds, state.activeLessonId];
  saveState();
  render();
  showToast("这一课已完成");
}

function goToNextLesson() {
  const activeIndex = lessons.findIndex((lesson) => lesson.id === state.activeLessonId);
  const nextLesson = lessons[(activeIndex + 1) % lessons.length];
  state.activeLessonId = nextLesson.id;
  saveState();
  render();
  document.querySelector("#lesson-panel").scrollIntoView({ behavior: "smooth", block: "start" });
}

function speak(text) {
  if (!("speechSynthesis" in window)) {
    showToast("当前浏览器不支持语音播放");
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ru-RU";
  utterance.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1600);
}

function bindEvents() {
  markCompleteButton.addEventListener("click", markLessonComplete);
  nextLessonButton.addEventListener("click", goToNextLesson);
  emergencySearch.addEventListener("input", (event) => renderEmergencyList(event.target.value));
  randomEmergencyButton.addEventListener("click", () => {
    const phrases = emergencyPhraseIds.map(getPhraseById).filter(Boolean);
    const phrase = phrases[Math.floor(Math.random() * phrases.length)];
    emergencySearch.value = phrase.zh;
    renderEmergencyList(phrase.zh);
    document.querySelector("#emergency-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    showToast(`随机句：${phrase.zh}`);
  });
  document.querySelectorAll("[data-scroll-target]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = document.querySelector(button.dataset.scrollTarget);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function render() {
  renderLessonGrid();
  renderActiveLesson();
  renderCityGuides();
  renderDashboard();
  renderReviewCard();
  renderEmergencyList(emergencySearch.value);
}

bindEvents();
render();
