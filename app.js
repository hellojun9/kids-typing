'use strict';

const KEYBOARD_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
];

const FINGERS = {
  lPinky:  { name: '左小指',   color: '#e63946' },
  lRing:   { name: '左无名指', color: '#f4a261' },
  lMiddle: { name: '左中指',   color: '#e9c46a' },
  lIndex:  { name: '左食指',   color: '#2a9d8f' },
  rIndex:  { name: '右食指',   color: '#457b9d' },
  rMiddle: { name: '右中指',   color: '#7b2cbf' },
  rRing:   { name: '右无名指', color: '#c77dff' },
  rPinky:  { name: '右小指',   color: '#ff70a6' },
  thumb:   { name: '拇指',     color: '#adb5bd' },
};

const KEY_FINGER = {};
const assignFinger = (keys, finger) => keys.forEach(k => { KEY_FINGER[k] = finger; });
assignFinger(['1', 'q', 'a', 'z'], 'lPinky');
assignFinger(['2', 'w', 's', 'x'], 'lRing');
assignFinger(['3', 'e', 'd', 'c'], 'lMiddle');
assignFinger(['4', '5', 'r', 't', 'f', 'g', 'v', 'b'], 'lIndex');
assignFinger(['6', '7', 'y', 'u', 'h', 'j', 'n', 'm'], 'rIndex');
assignFinger(['8', 'i', 'k', ','], 'rMiddle');
assignFinger(['9', 'o', 'l', '.'], 'rRing');
assignFinger(['0', 'p', ';', '/'], 'rPinky');
assignFinger([' '], 'thumb');

const LESSONS = [
  { name: '基准键位', keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'] },
  { name: '加 G H',  keys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'] },
  { name: '上排',    keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'] },
  { name: '下排',    keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'] },
  { name: '数字行',  keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] },
  { name: '全部键位', keys: [
    '1', '2', '3', '4', '5', '6', '7', '8', '9', '0',
    'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p',
    'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';',
    'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/',
  ] },
];

const SEQ_LEN = 24;
const UPCOMING_COUNT = 6;
const BEST_KEY = 'kids-typing.best.v1';

const byId = id => document.getElementById(id);

const el = {
  lessons: byId('lessons'),
  hintToggle: byId('hintToggle'),
  restart: byId('restartBtn'),
  target: byId('target'),
  upcoming: byId('upcoming'),
  fingerHint: byId('fingerHint'),
  fingerDot: byId('fingerDot'),
  fingerName: byId('fingerName'),
  progressBar: byId('progressBar'),
  statAcc: byId('statAcc'),
  statCpm: byId('statCpm'),
  statStreak: byId('statStreak'),
  keyboard: byId('keyboard'),
  legend: byId('legend'),
  overlay: byId('overlay'),
  resultTitle: byId('resultTitle'),
  stars: byId('stars'),
  resultDetail: byId('resultDetail'),
  again: byId('againBtn'),
  next: byId('nextBtn'),
};

const state = {
  lessonIndex: 0,
  sequence: [],
  index: 0,
  correct: 0,
  wrong: 0,
  streak: 0,
  startedAt: 0,
  finished: false,
  hint: true,
};

/* ---------- static UI ---------- */

function makeKey(k, wide = false) {
  const key = document.createElement('div');
  key.className = 'key' + (wide ? ' key-wide' : '');
  key.dataset.key = k;
  key.style.setProperty('--finger', FINGERS[KEY_FINGER[k]].color);
  const label = document.createElement('span');
  label.className = 'key-label';
  label.textContent = k === ' ' ? '空格' : k.toUpperCase();
  key.appendChild(label);
  return key;
}

function buildKeyboard() {
  KEYBOARD_ROWS.forEach(row => {
    const rowEl = document.createElement('div');
    rowEl.className = 'kb-row';
    row.forEach(k => rowEl.appendChild(makeKey(k)));
    el.keyboard.appendChild(rowEl);
  });
  const spaceRow = document.createElement('div');
  spaceRow.className = 'kb-row';
  spaceRow.appendChild(makeKey(' ', true));
  el.keyboard.appendChild(spaceRow);
}

function buildLegend() {
  Object.values(FINGERS).forEach(finger => {
    const chip = document.createElement('span');
    chip.className = 'chip';
    const dot = document.createElement('i');
    dot.style.background = finger.color;
    chip.append(dot, document.createTextNode(finger.name));
    el.legend.appendChild(chip);
  });
}

function buildLessons() {
  LESSONS.forEach((lesson, i) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'lesson-tab';
    tab.textContent = `${i + 1}. ${lesson.name}`;
    tab.addEventListener('click', () => startLesson(i));
    el.lessons.appendChild(tab);
  });
}

/* ---------- game flow ---------- */

const pick = list => list[Math.floor(Math.random() * list.length)];

function startLesson(i) {
  state.lessonIndex = i;
  state.sequence = Array.from({ length: SEQ_LEN }, () => pick(LESSONS[i].keys));
  state.index = 0;
  state.correct = 0;
  state.wrong = 0;
  state.streak = 0;
  state.startedAt = 0;
  state.finished = false;
  el.overlay.hidden = true;
  el.next.disabled = i >= LESSONS.length - 1;
  render();
  updateStats();
}

const currentChar = () => state.sequence[state.index];

function accuracy() {
  const total = state.correct + state.wrong;
  return total === 0 ? 100 : Math.round((state.correct / total) * 100);
}

function render() {
  const tabs = document.querySelectorAll('.lesson-tab');
  tabs.forEach((tab, i) => tab.classList.toggle('active', i === state.lessonIndex));

  const lessonKeys = new Set(LESSONS[state.lessonIndex].keys);
  const done = state.finished ? SEQ_LEN : state.index;
  el.progressBar.style.width = `${(done / SEQ_LEN) * 100}%`;

  if (state.finished) {
    el.target.textContent = '✓';
    el.target.style.color = 'var(--ok)';
    el.upcoming.textContent = '';
    el.fingerHint.hidden = true;
  } else {
    const ch = currentChar();
    el.target.textContent = ch.toUpperCase();
    el.target.style.color = '';
    el.upcoming.textContent = '';
    for (let n = 1; n <= UPCOMING_COUNT; n++) {
      const next = state.sequence[state.index + n];
      if (next === undefined) break;
      const span = document.createElement('span');
      span.className = 'upcoming-char';
      span.textContent = next.toUpperCase();
      el.upcoming.appendChild(span);
    }
    const finger = FINGERS[KEY_FINGER[ch]];
    el.fingerDot.style.background = finger.color;
    el.fingerName.textContent = finger.name;
    el.fingerHint.hidden = false;
  }

  el.keyboard.querySelectorAll('.key').forEach(key => {
    const k = key.dataset.key;
    key.classList.toggle('dim', !lessonKeys.has(k));
    key.classList.toggle('target', state.hint && !state.finished && k === currentChar());
  });
}

function updateStats() {
  el.statAcc.textContent = `${accuracy()}%`;
  el.statStreak.textContent = String(state.streak);
  let cpm = 0;
  if (state.startedAt && state.correct > 0) {
    const minutes = (Date.now() - state.startedAt) / 60000;
    cpm = Math.round(state.correct / Math.max(minutes, 0.001));
  }
  el.statCpm.textContent = String(cpm);
}

function finish() {
  state.finished = true;
  const elapsed = Math.max((Date.now() - state.startedAt) / 1000, 0.1);
  const acc = accuracy();
  const cpm = Math.round(state.correct / (elapsed / 60));
  const stars = acc >= 95 ? 3 : acc >= 85 ? 2 : 1;

  saveBest(state.lessonIndex, { acc, cpm });

  el.stars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  el.resultTitle.textContent = stars === 3 ? '太棒了！' : stars === 2 ? '完成啦！' : '继续加油！';
  el.resultDetail.textContent = `准确率 ${acc}% · 速度 ${cpm} 字/分钟 · 用时 ${Math.round(elapsed)} 秒`;
  el.overlay.hidden = false;

  updateStats();
  render();
}

function saveBest(index, result) {
  let store = {};
  try {
    store = JSON.parse(localStorage.getItem(BEST_KEY) || '{}') || {};
  } catch {
    store = {};
  }
  const prev = store[index];
  const better = !prev || result.acc > prev.acc || (result.acc === prev.acc && result.cpm > prev.cpm);
  if (better) {
    store[index] = result;
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(store));
    } catch {
      /* storage unavailable: ignore */
    }
  }
}

function keyElement(k) {
  return Array.from(el.keyboard.querySelectorAll('.key')).find(node => node.dataset.key === k);
}

function flash(node, cls) {
  if (!node) return;
  node.classList.add(cls);
  setTimeout(() => node.classList.remove(cls), 150);
}

function onKeyDown(event) {
  if (state.finished) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.isComposing || event.key === 'Process' || event.key === 'Dead') return;
  if (event.key.length !== 1) return;

  event.preventDefault();
  const pressed = event.key.toLowerCase();
  const target = currentChar();

  if (!state.startedAt) {
    state.startedAt = Date.now();
    startClock();
  }

  if (pressed === target) {
    state.correct += 1;
    state.streak += 1;
    flash(keyElement(pressed), 'ok');
    state.index += 1;
    if (state.index >= state.sequence.length) {
      finish();
    } else {
      render();
    }
  } else {
    state.wrong += 1;
    state.streak = 0;
    flash(keyElement(pressed), 'bad');
    const targetEl = keyElement(target);
    if (targetEl) {
      targetEl.classList.add('nudge');
      setTimeout(() => targetEl.classList.remove('nudge'), 320);
    }
  }
  updateStats();
}

let clockId = null;
function startClock() {
  if (clockId) return;
  clockId = setInterval(() => {
    if (!state.finished) updateStats();
  }, 1000);
}

/* ---------- events & init ---------- */

el.hintToggle.addEventListener('change', () => {
  state.hint = el.hintToggle.checked;
  render();
});

el.restart.addEventListener('click', () => startLesson(state.lessonIndex));
el.again.addEventListener('click', () => startLesson(state.lessonIndex));
el.next.addEventListener('click', () => {
  if (state.lessonIndex < LESSONS.length - 1) startLesson(state.lessonIndex + 1);
});

document.addEventListener('keydown', onKeyDown);

buildKeyboard();
buildLegend();
buildLessons();
startLesson(0);
