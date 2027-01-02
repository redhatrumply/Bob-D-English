// ============================================================
// FLIPOOZIE — ANIMAL MATCH
// Match each animal to its name with sound effects!
// ============================================================

// ===== ANIMAL DATA (improved emojis) =====
const ANIMALS = [
  { emoji: '🐱', name: 'cat',      sound: 'meow' },
  { emoji: '🐶', name: 'dog',      sound: 'woof' },
  { emoji: '🐠', name: 'fish',     sound: 'bubble' },
  { emoji: '🦜', name: 'bird',     sound: 'chirp' },
  { emoji: '🦁', name: 'lion',     sound: 'roar' },
  { emoji: '🐯', name: 'tiger',    sound: 'growl' },
  { emoji: '🐘', name: 'elephant', sound: 'trumpet' },
  { emoji: '🐒', name: 'monkey',   sound: 'chatter' },
  { emoji: '🐰', name: 'rabbit',   sound: 'thump' },
  { emoji: '🐴', name: 'horse',    sound: 'neigh' },
  { emoji: '🐮', name: 'cow',      sound: 'moo' },
  { emoji: '🐷', name: 'pig',      sound: 'oink' }
];

// ===== GAME STATE =====
let cards = [];
let matchedPairs = 0;
const TOTAL_PAIRS = 12;
let timerInterval = null;
let seconds = 0;
let gameStarted = false;
let audioCtx = null;
let processing = false;

// ===== HIGH SCORES =====
const HOF_KEY = 'flipoozie_hall_of_fame_v1';
const LAST_NAME_KEY = 'flipoozie_last_name_v1';

function loadHallOfFame() { try { const d = JSON.parse(localStorage.getItem(HOF_KEY)); return Array.isArray(d) ? d : []; } catch { return []; } }
function saveHallOfFame(hof) { try { localStorage.setItem(HOF_KEY, JSON.stringify(hof)); } catch {} }
function loadLastName() { try { return localStorage.getItem(LAST_NAME_KEY) || ''; } catch { return ''; } }
function saveLastName(name) { try { localStorage.setItem(LAST_NAME_KEY, name); } catch {} }

function addToHallOfFame(name, timeInSeconds) {
  const hof = loadHallOfFame();
  hof.push({ name: name || 'Anonymous', time: timeInSeconds, date: new Date().toLocaleDateString() });
  hof.sort((a, b) => a.time - b.time);
  const top10 = hof.slice(0, 10);
  saveHallOfFame(top10);
  return top10;
}

function renderHallOfFame(currentPlayerName, currentTime) {
  const hof = loadHallOfFame();
  const list = document.getElementById('hofList');
  list.innerHTML = '';
  if (hof.length === 0) { list.innerHTML = '<li class="hof-empty">No scores yet — be the first!</li>'; return; }
  const medals = ['🥇', '🥈', '🥉'];
  let meMarked = false;
  hof.forEach((entry, i) => {
    const li = document.createElement('li');
    if (!meMarked && entry.name === currentPlayerName && entry.time === currentTime) { li.classList.add('me'); meMarked = true; }
    const rank = document.createElement('span'); rank.className = 'hof-rank'; rank.textContent = medals[i] || (i + 1) + '.';
    const name = document.createElement('span'); name.className = 'hof-name'; name.textContent = entry.name;
    const time = document.createElement('span'); time.className = 'hof-time'; time.textContent = formatTime(entry.time);
    const date = document.createElement('span'); date.className = 'hof-date'; date.textContent = entry.date || '';
    li.appendChild(rank); li.appendChild(name); li.appendChild(time); li.appendChild(date);
    list.appendChild(li);
  });
}

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const secs = (totalSeconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

// ===== AUDIO =====
function getAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playFlipSound() {
  try {
    const ctx = getAudio();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(600, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.08);
    g.gain.setValueAtTime(0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.12);
  } catch (e) {}
}

function playUnflipSound() {
  try {
    const ctx = getAudio();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(700, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.1);
    g.gain.setValueAtTime(0.1, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.12);
  } catch (e) {}
}

// ===== ANIMAL SOUNDS (synthesized) =====
function playAnimalSound(animalName) {
  try {
    const ctx = getAudio();
    const t = ctx.currentTime;

    switch (animalName) {
      case 'cat': {
        // Meow: rising then falling tone
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(500, t);
        o.frequency.linearRampToValueAtTime(800, t + 0.15);
        o.frequency.linearRampToValueAtTime(400, t + 0.4);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.05);
        g.gain.linearRampToValueAtTime(0.15, t + 0.2);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.45);
        break;
      }
      case 'dog': {
        // Woof: two short barks
        for (let i = 0; i < 2; i++) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sawtooth';
          const start = t + i * 0.18;
          o.frequency.setValueAtTime(250, start);
          o.frequency.linearRampToValueAtTime(180, start + 0.1);
          g.gain.setValueAtTime(0, start);
          g.gain.linearRampToValueAtTime(0.15, start + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
          o.connect(g); g.connect(ctx.destination);
          o.start(start); o.stop(start + 0.12);
        }
        break;
      }
      case 'fish': {
        // Bubble: quick ascending pops
        for (let i = 0; i < 3; i++) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          const start = t + i * 0.08;
          o.frequency.setValueAtTime(400 + i * 200, start);
          o.frequency.exponentialRampToValueAtTime(800 + i * 200, start + 0.06);
          g.gain.setValueAtTime(0.12, start);
          g.gain.exponentialRampToValueAtTime(0.001, start + 0.08);
          o.connect(g); g.connect(ctx.destination);
          o.start(start); o.stop(start + 0.08);
        }
        break;
      }
      case 'bird': {
        // Chirp: high trill
        for (let i = 0; i < 4; i++) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          const start = t + i * 0.07;
          o.frequency.setValueAtTime(1200 + (i % 2) * 400, start);
          g.gain.setValueAtTime(0.1, start);
          g.gain.exponentialRampToValueAtTime(0.001, start + 0.06);
          o.connect(g); g.connect(ctx.destination);
          o.start(start); o.stop(start + 0.06);
        }
        break;
      }
      case 'lion': {
        // Roar: deep rumble with harmonics
        const o = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o2.type = 'sine';
        o.frequency.setValueAtTime(80, t);
        o.frequency.linearRampToValueAtTime(120, t + 0.3);
        o.frequency.linearRampToValueAtTime(60, t + 0.7);
        o2.frequency.setValueAtTime(160, t);
        o2.frequency.linearRampToValueAtTime(240, t + 0.3);
        o2.frequency.linearRampToValueAtTime(120, t + 0.7);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.1);
        g.gain.linearRampToValueAtTime(0.15, t + 0.4);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
        o.connect(g); o2.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.75);
        o2.start(t); o2.stop(t + 0.75);
        break;
      }
      case 'tiger': {
        // Growl: low rumbling
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(100, t);
        o.frequency.linearRampToValueAtTime(80, t + 0.5);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.08);
        g.gain.linearRampToValueAtTime(0.12, t + 0.3);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.55);
        break;
      }
      case 'elephant': {
        // Trumpet: rising bright tone
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(200, t);
        o.frequency.linearRampToValueAtTime(600, t + 0.2);
        o.frequency.linearRampToValueAtTime(500, t + 0.5);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.12, t + 0.05);
        g.gain.linearRampToValueAtTime(0.1, t + 0.3);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.55);
        break;
      }
      case 'monkey': {
        // Chatter: rapid high notes
        for (let i = 0; i < 5; i++) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'triangle';
          const start = t + i * 0.06;
          o.frequency.setValueAtTime(800 + Math.random() * 400, start);
          g.gain.setValueAtTime(0.12, start);
          g.gain.exponentialRampToValueAtTime(0.001, start + 0.05);
          o.connect(g); g.connect(ctx.destination);
          o.start(start); o.stop(start + 0.05);
        }
        break;
      }
      case 'rabbit': {
        // Thump: short low thud
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(60, t + 0.15);
        g.gain.setValueAtTime(0.25, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.2);
        break;
      }
      case 'horse': {
        // Neigh: rising whinny
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(300, t);
        o.frequency.linearRampToValueAtTime(700, t + 0.2);
        o.frequency.linearRampToValueAtTime(500, t + 0.5);
        o.frequency.linearRampToValueAtTime(300, t + 0.7);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.12, t + 0.05);
        g.gain.linearRampToValueAtTime(0.1, t + 0.4);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.75);
        break;
      }
      case 'cow': {
        // Moo: long low sustained tone
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(180, t);
        o.frequency.linearRampToValueAtTime(200, t + 0.3);
        o.frequency.linearRampToValueAtTime(160, t + 0.7);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.1);
        g.gain.linearRampToValueAtTime(0.15, t + 0.5);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.75);
        break;
      }
      case 'pig': {
        // Oink: two short grunts
        for (let i = 0; i < 2; i++) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sawtooth';
          const start = t + i * 0.2;
          o.frequency.setValueAtTime(280, start);
          o.frequency.linearRampToValueAtTime(200, start + 0.12);
          g.gain.setValueAtTime(0, start);
          g.gain.linearRampToValueAtTime(0.15, start + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
          o.connect(g); g.connect(ctx.destination);
          o.start(start); o.stop(start + 0.15);
        }
        break;
      }
    }
  } catch (e) {}
}

function playMatchSound() {
  try {
    const ctx = getAudio();
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, ctx.currentTime + i * 0.08);
      g.gain.linearRampToValueAtTime(0.18, ctx.currentTime + i * 0.08 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.3);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.08);
      o.stop(ctx.currentTime + i * 0.08 + 0.3);
    });
  } catch (e) {}
}

function playMismatchSound() {
  try {
    const ctx = getAudio();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(300, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.2);
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.25);
  } catch (e) {}
}

function playWinSound() {
  try {
    const ctx = getAudio();
    const notes = [523, 659, 784, 1047, 1319, 1568];
    notes.forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, ctx.currentTime + i * 0.1);
      g.gain.linearRampToValueAtTime(0.2, ctx.currentTime + i * 0.1 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.5);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.1);
      o.stop(ctx.currentTime + i * 0.1 + 0.5);
    });
  } catch (e) {}
}

function playSaveSound() {
  try {
    const ctx = getAudio();
    const notes = [784, 1047, 1319];
    notes.forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, ctx.currentTime + i * 0.08);
      g.gain.linearRampToValueAtTime(0.15, ctx.currentTime + i * 0.08 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.4);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.08);
      o.stop(ctx.currentTime + i * 0.08 + 0.4);
    });
  } catch (e) {}
}

// ===== SHUFFLE =====
function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ===== BUILD CARDS =====
function buildCards() {
  cards = [];
  ANIMALS.forEach(animal => {
    cards.push({
      matchId: animal.name,
      animalName: animal.name,
      type: 'image',
      content: animal.emoji,
      flipped: false,
      locked: false
    });
    cards.push({
      matchId: animal.name,
      animalName: animal.name,
      type: 'text',
      content: animal.name,
      flipped: false,
      locked: false
    });
  });
  cards = shuffle(cards);
}

// ===== RENDER GRID =====
function renderGrid() {
  const grid = document.getElementById('cardGrid');
  grid.innerHTML = '';

  cards.forEach((card, index) => {
    const cardEl = document.createElement('div');
    cardEl.className = 'card';
    cardEl.dataset.index = index;

    const inner = document.createElement('div');
    inner.className = 'card-inner';

    const front = document.createElement('div');
    front.className = 'card-front';
    front.textContent = index + 1;

    const back = document.createElement('div');
    back.className = 'card-back';
    const content = document.createElement('div');
    content.className = 'card-content ' + (card.type === 'image' ? 'animal-emoji' : 'animal-word');
    content.textContent = card.content;
    back.appendChild(content);

    inner.appendChild(front);
    inner.appendChild(back);
    cardEl.appendChild(inner);

    cardEl.addEventListener('click', () => handleCardClick(index));

    grid.appendChild(cardEl);
  });
}

// ===== CLICK HANDLER =====
function handleCardClick(index) {
  const card = cards[index];
  const cardEl = document.querySelectorAll('.card')[index];

  if (processing) return;
  if (card.locked) return;

  if (!gameStarted) {
    gameStarted = true;
    startTimer();
  }

  if (card.flipped) {
    card.flipped = false;
    cardEl.classList.remove('flipped');
    playUnflipSound();
  } else {
    card.flipped = true;
    cardEl.classList.add('flipped');
    playFlipSound();
    // Play the animal sound for this card
    playAnimalSound(card.animalName);
    checkForMatch();
  }
}

// ===== MATCH CHECK =====
function checkForMatch() {
  const flippedIndices = cards
    .map((c, i) => (c.flipped && !c.locked) ? i : -1)
    .filter(i => i !== -1);

  if (flippedIndices.length === 2) {
    const [i1, i2] = flippedIndices;

    if (cards[i1].matchId === cards[i2].matchId) {
      setTimeout(() => {
        cards[i1].locked = true;
        cards[i2].locked = true;
        matchedPairs++;
        updateMatchCounter();
        playMatchSound();

        const cardEls = document.querySelectorAll('.card');
        cardEls[i1].classList.add('matched');
        cardEls[i2].classList.add('matched');

        confettiBurst();

        if (matchedPairs === TOTAL_PAIRS) {
          setTimeout(() => {
            stopTimer();
            playWinSound();
            showCompletion();
          }, 600);
        }
      }, 300);
    } else {
      processing = true;
      playMismatchSound();

      setTimeout(() => {
        cards[i1].flipped = false;
        cards[i2].flipped = false;
        const cardEls = document.querySelectorAll('.card');
        cardEls[i1].classList.remove('flipped');
        cardEls[i2].classList.remove('flipped');
        playUnflipSound();
        processing = false;
      }, 2000);
    }
  }
}

// ===== TIMER =====
function startTimer() {
  if (timerInterval) return;
  timerInterval = setInterval(() => { seconds++; updateTimerDisplay(); }, 1000);
}
function stopTimer() { if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } }
function resetTimer() { stopTimer(); seconds = 0; updateTimerDisplay(); }
function updateTimerDisplay() { document.getElementById('timer').textContent = formatTime(seconds); }

function updateMatchCounter() {
  document.getElementById('matchCount').textContent = `${matchedPairs} / ${TOTAL_PAIRS}`;
}

// ===== RESET =====
function resetGame() {
  matchedPairs = 0;
  gameStarted = false;
  processing = false;
  resetTimer();
  updateMatchCounter();
  buildCards();
  renderGrid();
  document.getElementById('completionOverlay').classList.remove('show');
  resetNameInput();
}

function resetNameInput() {
  const nameSection = document.getElementById('nameInputSection');
  const nameInput = document.getElementById('playerNameInput');
  const saveBtn = document.getElementById('saveScoreBtn');
  nameSection.classList.remove('saved');
  nameInput.value = loadLastName();
  nameInput.disabled = false;
  saveBtn.disabled = false;
  saveBtn.textContent = '💾 SAVE SCORE';
}

// ===== COMPLETION =====
function showCompletion() {
  document.getElementById('finalTime').textContent = formatTime(seconds);
  document.getElementById('completionOverlay').classList.add('show');
  resetNameInput();
  renderHallOfFame(null, null);
  setTimeout(() => { document.getElementById('playerNameInput').focus(); }, 700);
  for (let i = 0; i < 5; i++) setTimeout(confettiBurst, i * 200);
}

function handleSaveScore() {
  const nameInput = document.getElementById('playerNameInput');
  const saveBtn = document.getElementById('saveScoreBtn');
  const nameSection = document.getElementById('nameInputSection');
  const name = nameInput.value.trim();

  if (!name) {
    nameInput.style.borderColor = 'var(--neon-red)';
    nameInput.style.boxShadow = '0 0 12px rgba(255, 51, 85, 0.6)';
    nameInput.focus();
    playMismatchSound();
    setTimeout(() => {
      nameInput.style.borderColor = 'var(--neon-cyan)';
      nameInput.style.boxShadow = '0 0 6px rgba(0, 212, 255, 0.3)';
    }, 800);
    return;
  }

  saveLastName(name);
  addToHallOfFame(name, seconds);
  playSaveSound();

  saveBtn.textContent = '✅ SAVED!';
  saveBtn.disabled = true;
  nameInput.disabled = true;
  nameSection.classList.add('saved');

  renderHallOfFame(name, seconds);
  confettiBurst();
}

// ===== CONFETTI =====
function confettiBurst() {
  const colors = ['#00d4ff', '#00ff88', '#ff00ff', '#ffff00', '#ff3355', '#ff8800'];
  for (let i = 0; i < 20; i++) {
    const c = document.createElement('div');
    c.style.cssText = `position:fixed;width:10px;height:10px;left:50%;top:50%;background:${colors[Math.floor(Math.random() * colors.length)]};border-radius:${Math.random() > 0.5 ? '50%' : '2px'};pointer-events:none;z-index:9998;box-shadow:0 0 6px currentColor;`;
    document.body.appendChild(c);
    const dx = (Math.random() - 0.5) * 800;
    const dy = -300 - Math.random() * 400;
    const rot = Math.random() * 720;
    c.animate([
      { transform: 'translate(-50%, -50%) rotate(0)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${rot}deg)`, opacity: 0 }
    ], { duration: 1500 + Math.random() * 500, easing: 'cubic-bezier(.2,.6,.3,1)' });
    setTimeout(() => c.remove(), 2000);
  }
}

// ===== BACKGROUND ANIMATIONS =====
function spawnBackgroundElements() {
  document.querySelectorAll('.bg-element').forEach(el => el.remove());
  for (let i = 0; i < 40; i++) {
    const star = document.createElement('div');
    star.className = 'bg-element bg-star';
    star.style.left = Math.random() * 100 + '%';
    star.style.top = Math.random() * 100 + '%';
    star.style.animationDelay = Math.random() * 3 + 's';
    star.style.animationDuration = (2 + Math.random() * 2) + 's';
    document.body.appendChild(star);
  }
  ANIMALS.forEach((animal) => {
    const el = document.createElement('div');
    el.className = 'bg-element bg-animal';
    el.textContent = animal.emoji;
    el.style.top = (10 + Math.random() * 80) + '%';
    el.style.animationDuration = (20 + Math.random() * 15) + 's';
    el.style.animationDelay = -(Math.random() * 20) + 's';
    if (Math.random() > 0.5) el.style.animationName = 'floatAcrossReverse';
    document.body.appendChild(el);
  });
  ANIMALS.forEach((animal, idx) => {
    if (idx % 2 === 0) {
      const el = document.createElement('div');
      el.className = 'bg-element bg-word';
      el.textContent = animal.name;
      el.style.top = (15 + Math.random() * 70) + '%';
      el.style.animationDuration = (25 + Math.random() * 15) + 's';
      el.style.animationDelay = -(Math.random() * 25) + 's';
      if (Math.random() > 0.5) el.style.animationName = 'floatAcrossReverse';
      document.body.appendChild(el);
    }
  });
}

// ===== SHARE =====
function setupShareButtons() {
  const url = window.location.href.split('?')[0].split('#')[0];
  const text = "Can you match all the animals in Flipoozie? 🎴";
  document.getElementById('waShare').href = `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`;
  document.getElementById('twShare').href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  document.getElementById('fbShare').href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  document.getElementById('liShare').href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
}

function copyLink() {
  const cleanUrl = window.location.href.split('?')[0].split('#')[0];
  navigator.clipboard.writeText(cleanUrl).then(() => {
    const toast = document.createElement('div');
    toast.style.cssText = 'position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:#0d0d0d;color:#00ff88;padding:8px 18px;border-radius:3px;font-size:0.8em;font-weight:bold;z-index:10000;border:1px solid #00ff88;box-shadow:0 0 15px rgba(0,255,136,0.5);letter-spacing:1px;text-shadow:0 0 4px rgba(0,255,136,0.6);';
    toast.textContent = '> LINK COPIED';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
  });
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  buildCards();
  renderGrid();
  updateMatchCounter();
  setupShareButtons();
  spawnBackgroundElements();

  document.getElementById('resetBtn').addEventListener('click', resetGame);
  document.getElementById('playAgainBtn').addEventListener('click', resetGame);
  document.getElementById('saveScoreBtn').addEventListener('click', handleSaveScore);
  document.getElementById('playerNameInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); handleSaveScore(); }
  });

  document.addEventListener('pointerdown', () => { getAudio(); }, { once: true });
});
