const DATA_URL = "./data/andrii-b1-everyday.json";
const STORAGE_KEY = "wortwerk-progress-v1";
const CUSTOM_SETS_KEY = "wortwerk-custom-sets-v1";

const state = { data: null, catalog: [], lesson: null, itemIndex: 0, progress: loadProgress(), customSets: loadCustomSets() };
const $ = (selector) => document.querySelector(selector);

function loadProgress() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}
function loadCustomSets() {
  try { return JSON.parse(localStorage.getItem(CUSTOM_SETS_KEY)) || []; }
  catch { return []; }
}
function saveProgress() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress)); }
function saveCustomSets() { localStorage.setItem(CUSTOM_SETS_KEY, JSON.stringify(state.customSets)); }
function lessonItems() { return state.lesson?.items || []; }
function itemKey() { return `${state.data.id}:${state.lesson.id}:${lessonItems()[state.itemIndex].id}`; }
function learnedCount() { return Object.values(state.progress).filter(Boolean).length; }
function totalCount() { return state.catalog.reduce((sum, set) => sum + set.lessons.reduce((lessonSum, lesson) => lessonSum + lesson.items.length, 0), 0); }
function percent() { return totalCount() ? Math.round((learnedCount() / totalCount()) * 100) : 0; }
function escapeHtml(value) { return value.replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" })[char]); }
function setWordCount(set) { return set.lessons.reduce((sum, lesson) => sum + lesson.items.length, 0); }
function setIsCustom(set) { return state.customSets.some((customSet) => customSet.id === set.id); }

function updateHomeStats() {
  const learned = learnedCount();
  const total = totalCount();
  $("#learnedCount").textContent = learned;
  $("#totalCount").textContent = total;
  $("#heroProgress").style.width = `${percent()}%`;
  $("#progressSummary").textContent = `${percent()}% прогресу`;
  $("#lastActivity").textContent = learned ? `Опрацьовано ${learned} з ${total} слів.` : "Почни з першої серії.";
}

function renderSetList() {
  $("#setList").innerHTML = state.catalog.map((set) => {
    const done = set.lessons.reduce((sum, lesson) => sum + lesson.items.filter((item) => state.progress[`${set.id}:${lesson.id}:${item.id}`]).length, 0);
    const total = setWordCount(set);
    const deleteButton = setIsCustom(set) ? `<button class="set-card-delete" data-delete-set="${escapeHtml(set.id)}" type="button">Видалити</button>` : "";
    return `<article class="set-card" data-set="${escapeHtml(set.id)}">
      ${deleteButton}<span class="eyebrow">${escapeHtml(set.level)} · ${total} СЛІВ · ${setIsCustom(set) ? "МІЙ НАБІР" : "ВБУДОВАНИЙ"}</span>
      <h3>${escapeHtml(set.title)}</h3><p>${escapeHtml(set.description)}</p>
      <div class="set-card-footer"><span>${done}/${total} опрацьовано</span><strong>${Math.round(done / total * 100)}%</strong></div>
    </article>`;
  }).join("");
  document.querySelectorAll(".set-card").forEach((card) => card.addEventListener("click", () => startSet(card.dataset.set)));
  document.querySelectorAll("[data-delete-set]").forEach((button) => button.addEventListener("click", (event) => {
    event.stopPropagation(); deleteCustomSet(button.dataset.deleteSet);
  }));
}

function speak(text) {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "de-DE"; utterance.rate = .86; window.speechSynthesis.speak(utterance);
  }
}

function renderLesson() {
  const item = lessonItems()[state.itemIndex];
  const done = Boolean(state.progress[itemKey()]);
  $("#lessonSetLabel").textContent = `${state.data.title} · ${state.lesson.title}`;
  $("#lessonCounter").textContent = `${state.itemIndex + 1} / ${lessonItems().length}`;
  $("#lessonProgress").style.width = `${((state.itemIndex + 1) / lessonItems().length) * 100}%`;
  $("#lessonContent").innerHTML = `<div class="word-layout">
    <article class="word-card">
      <span class="word-type">${escapeHtml(item.partOfSpeech)}</span>
      <div class="word-title"><h2>${escapeHtml(item.word)}</h2><button class="sound-button" id="speakWord" title="Прослухати" type="button">◉</button></div>
      <p class="meaning">${escapeHtml(item.translation)}</p>
      <div class="examples">${item.examples.map((example) => `<div class="example"><p>${highlightWord(example.de, item.word)}</p><small>${escapeHtml(example.uk)}</small></div>`).join("")}</div>
    </article>
    <aside class="grammar-card"><p class="eyebrow">ГРАМАТИКА В КОНТЕКСТІ</p><h3>${escapeHtml(item.grammar.title)}</h3><p>${escapeHtml(item.grammar.explanation)}</p>
      ${item.grammar.examples.map((example) => `<div class="grammar-example">${escapeHtml(example.de)}<span>${escapeHtml(example.uk)}</span></div>`).join("")}
      <button id="markLearned" class="button ${done ? "button-secondary" : "button-primary"}" type="button">${done ? "✓ Опрацьовано" : "Позначити як вивчене"}</button>
    </aside>
  </div>`;
  $("#speakWord").addEventListener("click", () => speak(item.word));
  $("#markLearned").addEventListener("click", () => {
    state.progress[itemKey()] = !done; saveProgress(); renderLesson(); updateHomeStats();
  });
  $("#previousWord").disabled = state.itemIndex === 0;
  $("#nextWord").textContent = state.itemIndex === lessonItems().length - 1 ? "Завершити серію ✓" : "Наступне слово →";
}

function highlightWord(sentence, word) {
  const escaped = escapeHtml(sentence);
  const target = escapeHtml(word).replace(/^sich /, "(sich )?");
  return escaped.replace(new RegExp(`(${target})`, "gi"), "<strong>$1</strong>");
}
function startSet(setId) {
  state.data = state.catalog.find((set) => set.id === setId) || state.catalog[0];
  state.lesson = state.data.lessons[0];
  state.itemIndex = 0; $("#startScreen").classList.add("hidden"); $("#lessonScreen").classList.remove("hidden"); renderLesson();
}
function showHome() { $("#lessonScreen").classList.add("hidden"); $("#startScreen").classList.remove("hidden"); updateHomeStats(); renderSetList(); }

function validateSet(candidate) {
  if (!candidate || typeof candidate !== "object") throw new Error("JSON має містити об'єкт набору.");
  for (const field of ["id", "title", "description", "level", "lessons"]) {
    if (!candidate[field]) throw new Error(`Відсутнє обов'язкове поле: ${field}.`);
  }
  if (!Array.isArray(candidate.lessons) || !candidate.lessons.length) throw new Error("Набір має містити хоча б одну серію.");
  if (state.catalog.some((set) => set.id === candidate.id)) throw new Error(`Набір з id "${candidate.id}" уже існує.`);
  candidate.lessons.forEach((lesson) => {
    if (!lesson.id || !lesson.title || !Array.isArray(lesson.items) || !lesson.items.length) throw new Error("Кожна серія має мати id, title та items.");
    if (lesson.items.length > 10) throw new Error(`Серія "${lesson.title}" містить більше 10 слів.`);
    lesson.items.forEach((item) => {
      if (!item.id || !item.word || !item.translation || !Array.isArray(item.examples) || item.examples.length < 5 || !item.grammar) {
        throw new Error(`Слово "${item.word || item.id || "без назви"}" має містити translation, grammar і щонайменше 5 examples.`);
      }
    });
  });
  return candidate;
}

function setStatus(message, isError = false) {
  const status = $("#setStatus"); status.textContent = message; status.style.color = isError ? "#a34c4c" : "";
}

function deleteCustomSet(setId) {
  const set = state.customSets.find((candidate) => candidate.id === setId);
  if (!set || !window.confirm(`Видалити набір «${set.title}» і його локальний прогрес?`)) return;
  state.customSets = state.customSets.filter((candidate) => candidate.id !== setId);
  Object.keys(state.progress).filter((key) => key.startsWith(`${setId}:`)).forEach((key) => delete state.progress[key]);
  saveCustomSets(); saveProgress(); state.catalog = [state.catalog.find((candidate) => !setIsCustom(candidate)), ...state.customSets].filter(Boolean);
  renderSetList(); updateHomeStats(); setStatus(`Набір «${set.title}» видалено.`);
}

async function importSet(file) {
  try {
    const candidate = validateSet(JSON.parse(await file.text()));
    state.customSets.push(candidate); saveCustomSets(); state.catalog.push(candidate);
    renderSetList(); updateHomeStats(); setStatus(`Набір «${candidate.title}» додано.`);
  } catch (error) {
    setStatus(error.message || "Не вдалося прочитати JSON-файл.", true);
  }
}

async function init() {
  const builtInSets = window.WORTWERK_DATASETS || [window.WORTWERK_DATA || await fetch(DATA_URL).then((response) => response.json())];
  state.catalog = [...builtInSets, ...state.customSets];
  state.data = builtInSets[0];
  updateHomeStats(); renderSetList();
  $("#startLatest").addEventListener("click", () => startSet(state.catalog[0].id));
  $("#showSets").addEventListener("click", () => $("#setPicker").classList.toggle("hidden"));
  $("#backHome").addEventListener("click", showHome);
  $("#uploadSetButton").addEventListener("click", () => $("#setFileInput").click());
  $("#setFileInput").addEventListener("change", (event) => { if (event.target.files[0]) importSet(event.target.files[0]); event.target.value = ""; });
  $("#previousWord").addEventListener("click", () => { if (state.itemIndex > 0) { state.itemIndex -= 1; renderLesson(); } });
  $("#nextWord").addEventListener("click", () => {
    if (state.itemIndex < lessonItems().length - 1) { state.itemIndex += 1; renderLesson(); }
    else showHome();
  });
  $("#resetProgress").addEventListener("click", () => {
    if (window.confirm("Скинути весь локальний прогрес?")) { state.progress = {}; saveProgress(); updateHomeStats(); renderSetList(); }
  });
}
init().catch((error) => { console.error(error); $("#lessonContent").innerHTML = "<p>Не вдалося завантажити навчальний набір.</p>"; });
