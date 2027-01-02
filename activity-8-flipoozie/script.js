// ============================================================
// FLIPOOZIE — ANIMAL MATCH
// A memory matching game: match each animal to its name
// ============================================================

// ===== ANIMAL DATA (12 pairs = 24 cards) =====
const ANIMALS = [
  { emoji: '🐱', name: 'cat' },
  { emoji: '🐶', name: 'dog' },
  { emoji: '🐟', name: 'fish' },
  { emoji: '🐦', name: 'bird' },
  { emoji: '🦁', name: 'lion' },
  { emoji: '🐯', name: 'tiger' },
  { emoji: '🐘', name: 'elephant' },
  { emoji: '🐵', name: 'monkey' },
  { emoji: '🐰', name: 'rabbit' },
  { emoji: '🐴', name: 'horse' },
  { emoji: '🐮', name: 'cow' },
  { emoji: '🐷', name: 'pig' }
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

// ===== AUDIO =====
function getAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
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
      type: 'image',
      content: animal.emoji,
      flipped: false,
      locked: false
    });
    cards.push({
      matchId: animal.name,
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
  timerInterval = setInterval(() => {
    seconds++;
    updateTimerDisplay();
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function resetTimer() {
  stopTimer();
  seconds = 0;
  updateTimerDisplay();
}

function updateTimerDisplay() {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  document.getElementById('timer').textContent = `${mins}:${secs}`;
}

function getTimeString() {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

// ===== MATCH COUNTER =====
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
}

// ===== COMPLETION =====
function showCompletion() {
  document.getElementById('finalTime').textContent = getTimeString();
  document.getElementById('completionOverlay').classList.add('show');
  for (let i = 0; i < 5; i++) {
    setTimeout(confettiBurst, i * 200);
  }
}

// ===== CONFETTI =====
function confettiBurst() {
  const colors = ['#00d4ff', '#00ff88', '#ff00ff', '#ffff00', '#ff3355', '#ff8800'];
  for (let i = 0; i < 20; i++) {
    const c = document.createElement('div');
    c.style.cssText = `
      position: fixed;
      width: 10px; height: 10px;
      left: 50%; top: 50%;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
      pointer-events: none;
      z-index: 9998;
      box-shadow: 0 0 6px currentColor;
    `;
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
  // Remove existing background elements
  document.querySelectorAll('.bg-element').forEach(el => el.remove());

  // Spawn twinkling stars
  for (let i = 0; i < 40; i++) {
    const star = document.createElement('div');
    star.className = 'bg-element bg-star';
    star.style.left = Math.random() * 100 + '%';
    star.style.top = Math.random() * 100 + '%';
    star.style.animationDelay = Math.random() * 3 + 's';
    star.style.animationDuration = (2 + Math.random() * 2) + 's';
    document.body.appendChild(star);
  }

  // Spawn floating animals
  ANIMALS.forEach((animal, idx) => {
    const el = document.createElement('div');
    el.className = 'bg-element bg-animal';
    el.textContent = animal.emoji;
    el.style.top = (10 + Math.random() * 80) + '%';
    el.style.animationDuration = (20 + Math.random() * 15) + 's';
    el.style.animationDelay = -(Math.random() * 20) + 's';
    
    if (Math.random() > 0.5) {
      el.style.animationName = 'floatAcrossReverse';
    }
    
    document.body.appendChild(el);
  });

  // Spawn floating words
  ANIMALS.forEach((animal, idx) => {
    if (idx % 2 === 0) { // Only half the words to avoid clutter
      const el = document.createElement('div');
      el.className = 'bg-element bg-word';
      el.textContent = animal.name;
      el.style.top = (15 + Math.random() * 70) + '%';
      el.style.animationDuration = (25 + Math.random() * 15) + 's';
      el.style.animationDelay = -(Math.random() * 25) + 's';
      
      if (Math.random() > 0.5) {
        el.style.animationName = 'floatAcrossReverse';
      }
      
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

  document.addEventListener('pointerdown', () => { getAudio(); }, { once: true });
});
