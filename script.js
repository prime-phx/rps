(() => {
  'use strict';

  const CHOICES = ['rock', 'paper', 'scissors'];
  const BEATS = {
    rock: 'scissors',
    paper: 'rock',
    scissors: 'paper',
  };
  const COUNTER = {
    rock: 'paper',
    paper: 'scissors',
    scissors: 'rock',
  };
  const LABELS = {
    rock: 'Rock',
    paper: 'Paper',
    scissors: 'Scissors',
  };
  const ACTION_VERBS = {
    'rock:scissors': 'crushes',
    'paper:rock': 'covers',
    'scissors:paper': 'cuts',
  };
  const SHORT_ICONS = {
    rock: '🪨',
    paper: '📄',
    scissors: '✂️',
  };
  const MODE_TARGETS = {
    endless: null,
    bo3: 2,
    bo5: 3,
  };
  const STORAGE_KEY = 'rps_game_state_v2';
  const MAX_HISTORY = 10;

  const CHOICE_SVGS = {
    rock: `
      <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M14 14L25 8L37 15L40 28L31 39L16 38L9 27L14 14Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M14 14L23 22L37 15" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M23 22L31 39" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M23 22L9 27" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
      </svg>`,
    paper: `
      <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M13 8H28L36 16V40H13V8Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M28 8V16H36" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
        <line x1="18" y1="23" x2="30" y2="23" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="18" y1="29" x2="30" y2="29" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="18" y1="35" x2="25" y2="35" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`,
    scissors: `
      <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="15" cy="34" r="5.5" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2.6"/>
        <circle cx="33" cy="34" r="5.5" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2.6"/>
        <path d="M18.5 29.5L34 10" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M29.5 29.5L14 10" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="24" cy="22.5" r="2" fill="currentColor"/>
      </svg>`,
  };

  // State
  const state = {
    userScore: 0,
    computerScore: 0,
    ties: 0,
    round: 1,
    streak: 0,
    bestStreak: 0,
    totalWins: 0,
    totalGames: 0,
    mode: 'endless',
    aiMode: 'random',
    soundEnabled: true,
    theme: 'dark',
    matchOver: false,
    history: [],
    playerMoveHistory: [],
  };

  let revealTimer = null;
  let audioCtx = null;

  // DOM Elements
  const els = {
    html: document.documentElement,
    userScore: document.getElementById('userScore'),
    computerScore: document.getElementById('computerScore'),
    tieScore: document.getElementById('tieScore'),
    streakValue: document.getElementById('streakValue'),
    bestStreakValue: document.getElementById('bestStreakValue'),
    winRateValue: document.getElementById('winRateValue'),
    userPips: document.getElementById('userPips'),
    cpuPips: document.getElementById('cpuPips'),
    cpuLabel: document.getElementById('cpuLabel'),
    cpuFighterTag: document.getElementById('cpuFighterTag'),
    userFighter: document.getElementById('userFighter'),
    cpuFighter: document.getElementById('cpuFighter'),
    userDisplay: document.getElementById('userDisplay'),
    cpuDisplay: document.getElementById('cpuDisplay'),
    userMoveName: document.getElementById('userMoveName'),
    cpuMoveName: document.getElementById('cpuMoveName'),
    roundCounter: document.getElementById('roundCounter'),
    resultBanner: document.getElementById('resultBanner'),
    resultTitle: document.getElementById('resultTitle'),
    resultSub: document.getElementById('resultSub'),
    playAgainBtn: document.getElementById('playAgainBtn'),
    historyList: document.getElementById('historyList'),
    resetBtn: document.getElementById('resetBtn'),
    soundToggle: document.getElementById('soundToggle'),
    themeToggle: document.getElementById('themeToggle'),
    choiceBtns: Array.from(document.querySelectorAll('.choice-btn')),
    modeBtns: Array.from(document.querySelectorAll('[data-mode]')),
    aiBtns: Array.from(document.querySelectorAll('[data-ai]')),
    confettiCanvas: document.getElementById('confettiCanvas'),
  };

  // Persistence
  function saveState() {
    try {
      const payload = {
        bestStreak: state.bestStreak,
        totalWins: state.totalWins,
        totalGames: state.totalGames,
        mode: state.mode,
        aiMode: state.aiMode,
        soundEnabled: state.soundEnabled,
        theme: state.theme,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors in private/restricted environments
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.bestStreak === 'number') state.bestStreak = saved.bestStreak;
      if (typeof saved.totalWins === 'number') state.totalWins = saved.totalWins;
      if (typeof saved.totalGames === 'number') state.totalGames = saved.totalGames;
      if (saved.mode && Object.prototype.hasOwnProperty.call(MODE_TARGETS, saved.mode)) {
        state.mode = saved.mode;
      }
      if (saved.aiMode === 'random' || saved.aiMode === 'smart') {
        state.aiMode = saved.aiMode;
      }
      if (typeof saved.soundEnabled === 'boolean') {
        state.soundEnabled = saved.soundEnabled;
      }
      if (saved.theme === 'dark' || saved.theme === 'light') {
        state.theme = saved.theme;
      }
    } catch {
      // Ignore malformed storage data
    }
  }

  // Web Audio Synthesizer (zero external files)
  function getAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = 'sine', volume = 0.08, delay = 0) {
    if (!state.soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function playSound(kind) {
    if (!state.soundEnabled) return;
    switch (kind) {
      case 'click':
        playTone(360, 0.06, 'triangle', 0.05);
        break;
      case 'win':
        playTone(523.25, 0.12, 'triangle', 0.08, 0);
        playTone(659.25, 0.16, 'triangle', 0.08, 0.07);
        break;
      case 'lose':
        playTone(311.13, 0.14, 'sawtooth', 0.05, 0);
        playTone(233.08, 0.2, 'sawtooth', 0.05, 0.09);
        break;
      case 'tie':
        playTone(440, 0.1, 'sine', 0.06, 0);
        playTone(440, 0.1, 'sine', 0.05, 0.1);
        break;
      case 'victory':
        playTone(523.25, 0.12, 'triangle', 0.09, 0);
        playTone(659.25, 0.12, 'triangle', 0.09, 0.09);
        playTone(783.99, 0.14, 'triangle', 0.09, 0.18);
        playTone(1046.5, 0.3, 'triangle', 0.1, 0.27);
        break;
      default:
        break;
    }
  }

  // Confetti burst
  let confettiParticles = [];
  let confettiFrame = null;

  function launchConfetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = els.confettiCanvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#38bdf8'];
    const cx = canvas.width / 2;
    const cy = canvas.height * 0.38;

    for (let i = 0; i < 70; i++) {
      const angle = (Math.random() * Math.PI * 2);
      const speed = 4 + Math.random() * 7;
      confettiParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        size: 5 + Math.random() * 5,
        color: colors[i % colors.length],
        rotation: Math.random() * 360,
        vr: (Math.random() - 0.5) * 12,
        alpha: 1,
      });
    }

    if (!confettiFrame) {
      const render = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiParticles = confettiParticles.filter((p) => p.alpha > 0.02);

        for (const p of confettiParticles) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.24;
          p.vx *= 0.99;
          p.rotation += p.vr;
          p.alpha -= 0.014;

          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }

        if (confettiParticles.length > 0) {
          confettiFrame = requestAnimationFrame(render);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          confettiFrame = null;
        }
      };
      confettiFrame = requestAnimationFrame(render);
    }
  }

  // Computer AI
  function pickComputerChoice() {
    if (state.aiMode === 'random' || state.playerMoveHistory.length < 3) {
      return CHOICES[Math.floor(Math.random() * CHOICES.length)];
    }

    // Smart AI: uses transition prediction (what you usually play after your last move)
    // combined with recent frequency, while keeping 25% randomness so it stays beatable.
    if (Math.random() < 0.25) {
      return CHOICES[Math.floor(Math.random() * CHOICES.length)];
    }

    const moves = state.playerMoveHistory;
    const lastMove = moves[moves.length - 1];
    const counts = { rock: 0, paper: 0, scissors: 0 };

    // Weight transitions from the same lastMove
    for (let i = 0; i < moves.length - 1; i++) {
      if (moves[i] === lastMove) {
        counts[moves[i + 1]] += 2;
      }
    }

    // Also add light weight for recent frequency (last 6 moves)
    const recent = moves.slice(-6);
    for (const m of recent) {
      counts[m] += 1;
    }

    let predicted = CHOICES[0];
    let maxScore = -1;
    for (const c of CHOICES) {
      if (counts[c] > maxScore) {
        maxScore = counts[c];
        predicted = c;
      }
    }

    return COUNTER[predicted];
  }

  // Rendering helpers
  function popElement(el) {
    el.classList.remove('score-pop');
    void el.offsetWidth;
    el.classList.add('score-pop');
  }

  function renderPips() {
    const target = MODE_TARGETS[state.mode];
    if (!target) {
      els.userPips.innerHTML = '';
      els.cpuPips.innerHTML = '';
      return;
    }

    const buildPips = (score) =>
      Array.from({ length: target }, (_, i) =>
        `<span class="pip${i < score ? ' filled' : ''}"></span>`
      ).join('');

    els.userPips.innerHTML = buildPips(state.userScore);
    els.cpuPips.innerHTML = buildPips(state.computerScore);
  }

  function renderStats() {
    els.userScore.textContent = state.userScore;
    els.computerScore.textContent = state.computerScore;
    els.tieScore.textContent = state.ties;
    els.streakValue.textContent = state.streak;
    els.bestStreakValue.textContent = state.bestStreak;

    const winRate = state.totalGames > 0
      ? Math.round((state.totalWins / state.totalGames) * 100)
      : 0;
    els.winRateValue.textContent = `${winRate}%`;

    const target = MODE_TARGETS[state.mode];
    if (target) {
      els.roundCounter.textContent = `First to ${target}`;
    } else {
      els.roundCounter.textContent = `Round ${state.round}`;
    }

    renderPips();
  }

  function renderHistory() {
    if (state.history.length === 0) {
      els.historyList.innerHTML = '<li class="history-empty">No rounds played yet.</li>';
      return;
    }

    els.historyList.innerHTML = state.history
      .map((item) => {
        const badge = item.outcome === 'win' ? 'W' : item.outcome === 'lose' ? 'L' : 'T';
        return `<li class="history-pill ${item.outcome}" title="Round ${item.round}: ${LABELS[item.user]} vs ${LABELS[item.cpu]}">
          <span>${SHORT_ICONS[item.user]}</span>
          <span>vs</span>
          <span>${SHORT_ICONS[item.cpu]}</span>
          <strong>${badge}</strong>
        </li>`;
      })
      .join('');
  }

  function renderSettings() {
    els.html.setAttribute('data-theme', state.theme);
    els.soundToggle.setAttribute('aria-pressed', String(state.soundEnabled));

    els.modeBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === state.mode);
    });

    els.aiBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.ai === state.aiMode);
    });

    const cpuText = state.aiMode === 'smart' ? 'Smart AI' : 'CPU';
    els.cpuLabel.textContent = cpuText;
    els.cpuFighterTag.textContent = cpuText;
  }

  function setChoicesDisabled(disabled) {
    els.choiceBtns.forEach((btn) => {
      btn.disabled = disabled;
    });
  }

  function resetArenaVisuals() {
    els.userFighter.classList.remove('is-winner', 'is-loser', 'is-tie', 'shaking', 'reveal');
    els.cpuFighter.classList.remove('is-winner', 'is-loser', 'is-tie', 'shaking', 'reveal');
    els.userDisplay.innerHTML = '<span class="placeholder-dot">?</span>';
    els.cpuDisplay.innerHTML = '<span class="placeholder-dot">?</span>';
    els.userMoveName.textContent = 'Ready';
    els.cpuMoveName.textContent = 'Waiting';
    els.resultBanner.className = 'result-banner';
    els.resultTitle.textContent = 'Choose your move';
    els.resultSub.textContent = 'Click a card below or press R, P, or S on your keyboard.';
    els.playAgainBtn.classList.add('hidden');
  }

  // Core Gameplay
  function resolveRound(userChoice, computerChoice) {
    let outcome = 'tie';
    if (userChoice === computerChoice) {
      outcome = 'tie';
    } else if (BEATS[userChoice] === computerChoice) {
      outcome = 'win';
    } else {
      outcome = 'lose';
    }

    state.playerMoveHistory.push(userChoice);
    if (state.playerMoveHistory.length > 50) {
      state.playerMoveHistory.shift();
    }

    state.totalGames++;

    if (outcome === 'win') {
      state.userScore++;
      state.totalWins++;
      state.streak++;
      if (state.streak > state.bestStreak) {
        state.bestStreak = state.streak;
      }
      popElement(els.userScore);
    } else if (outcome === 'lose') {
      state.computerScore++;
      state.streak = 0;
      popElement(els.computerScore);
    } else {
      state.ties++;
      popElement(els.tieScore);
    }

    state.history.unshift({
      round: state.round,
      user: userChoice,
      cpu: computerChoice,
      outcome,
    });
    if (state.history.length > MAX_HISTORY) {
      state.history.pop();
    }

    // Update arena displays
    els.userFighter.classList.remove('shaking');
    els.cpuFighter.classList.remove('shaking');

    els.userDisplay.innerHTML = CHOICE_SVGS[userChoice];
    els.cpuDisplay.innerHTML = CHOICE_SVGS[computerChoice];
    els.userMoveName.textContent = LABELS[userChoice];
    els.cpuMoveName.textContent = LABELS[computerChoice];

    els.userFighter.classList.add('reveal');
    els.cpuFighter.classList.add('reveal');

    if (outcome === 'win') {
      els.userFighter.classList.add('is-winner');
      els.cpuFighter.classList.add('is-loser');
    } else if (outcome === 'lose') {
      els.userFighter.classList.add('is-loser');
      els.cpuFighter.classList.add('is-winner');
    } else {
      els.userFighter.classList.add('is-tie');
      els.cpuFighter.classList.add('is-tie');
    }

    // Check match end for Best-of modes
    const target = MODE_TARGETS[state.mode];
    const matchWon = target !== null && state.userScore >= target;
    const matchLost = target !== null && state.computerScore >= target;

    els.resultBanner.className = `result-banner ${outcome}`;

    if (matchWon) {
      state.matchOver = true;
      setChoicesDisabled(true);
      els.resultTitle.textContent = 'Match Victory!';
      els.resultSub.textContent = `You won the match ${state.userScore}–${state.computerScore}.`;
      els.playAgainBtn.classList.remove('hidden');
      playSound('victory');
      launchConfetti();
    } else if (matchLost) {
      state.matchOver = true;
      setChoicesDisabled(true);
      els.resultTitle.textContent = 'Match Over';
      els.resultSub.textContent = `${state.aiMode === 'smart' ? 'Smart AI' : 'CPU'} won the match ${state.computerScore}–${state.userScore}.`;
      els.playAgainBtn.classList.remove('hidden');
      playSound('lose');
    } else {
      if (outcome === 'win') {
        const verb = ACTION_VERBS[`${userChoice}:${computerChoice}`];
        els.resultTitle.textContent = state.streak >= 3
          ? `You Win! 🔥 ${state.streak} in a row`
          : 'You Win!';
        els.resultSub.textContent = `${LABELS[userChoice]} ${verb} ${LABELS[computerChoice]}.`;
        playSound('win');
        if (state.streak === 3 || state.streak === 5 || state.streak === 10) {
          launchConfetti();
        }
      } else if (outcome === 'lose') {
        const verb = ACTION_VERBS[`${computerChoice}:${userChoice}`];
        els.resultTitle.textContent = 'You Lose';
        els.resultSub.textContent = `${LABELS[computerChoice]} ${verb} ${LABELS[userChoice]}.`;
        playSound('lose');
      } else {
        els.resultTitle.textContent = "It's a Tie";
        els.resultSub.textContent = `You both chose ${LABELS[userChoice]}.`;
        playSound('tie');
      }
      state.round++;
    }

    renderStats();
    renderHistory();
    saveState();
  }

  function play(userChoice) {
    if (state.matchOver || !CHOICES.includes(userChoice)) return;

    // Cancel any in-flight reveal animation if player clicks quickly
    if (revealTimer) {
      clearTimeout(revealTimer);
      revealTimer = null;
    }

    playSound('click');

    const computerChoice = pickComputerChoice();
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    els.userFighter.classList.remove('is-winner', 'is-loser', 'is-tie', 'reveal');
    els.cpuFighter.classList.remove('is-winner', 'is-loser', 'is-tie', 'reveal');

    if (reduceMotion) {
      resolveRound(userChoice, computerChoice);
      return;
    }

    // Brief snappy shake animation before reveal
    els.userDisplay.innerHTML = CHOICE_SVGS.rock;
    els.cpuDisplay.innerHTML = CHOICE_SVGS.rock;
    els.userMoveName.textContent = '...';
    els.cpuMoveName.textContent = '...';
    els.userFighter.classList.add('shaking');
    els.cpuFighter.classList.add('shaking');

    revealTimer = setTimeout(() => {
      revealTimer = null;
      resolveRound(userChoice, computerChoice);
    }, 220);
  }

  function resetMatch(clearLifetimeStats = false) {
    if (revealTimer) {
      clearTimeout(revealTimer);
      revealTimer = null;
    }
    state.userScore = 0;
    state.computerScore = 0;
    state.ties = 0;
    state.round = 1;
    state.streak = 0;
    state.matchOver = false;
    state.history = [];
    state.playerMoveHistory = [];

    if (clearLifetimeStats) {
      state.bestStreak = 0;
      state.totalWins = 0;
      state.totalGames = 0;
      saveState();
    }

    setChoicesDisabled(false);
    resetArenaVisuals();
    renderStats();
    renderHistory();
  }

  // Event Listeners
  els.choiceBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      play(btn.dataset.choice);
    });
  });

  els.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.mode;
      if (nextMode === state.mode) return;
      state.mode = nextMode;
      playSound('click');
      renderSettings();
      resetMatch(false);
      saveState();
    });
  });

  els.aiBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextAi = btn.dataset.ai;
      if (nextAi === state.aiMode) return;
      state.aiMode = nextAi;
      playSound('click');
      renderSettings();
      saveState();
    });
  });

  els.playAgainBtn.addEventListener('click', () => {
    playSound('click');
    resetMatch(false);
  });

  els.resetBtn.addEventListener('click', () => {
    playSound('click');
    resetMatch(true);
  });

  els.soundToggle.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    renderSettings();
    saveState();
    if (state.soundEnabled) playSound('click');
  });

  els.themeToggle.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    renderSettings();
    saveState();
    playSound('click');
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;

    const key = event.key.toLowerCase();

    if (key === 'r' || key === 'p' || key === 's') {
      const map = { r: 'rock', p: 'paper', s: 'scissors' };
      const choice = map[key];
      const btn = els.choiceBtns.find((b) => b.dataset.choice === choice);
      if (btn && !btn.disabled) {
        btn.classList.add('pressed');
        setTimeout(() => btn.classList.remove('pressed'), 120);
        play(choice);
      }
    } else if ((key === ' ' || key === 'enter') && state.matchOver) {
      event.preventDefault();
      playSound('click');
      resetMatch(false);
    } else if (key === 'm') {
      els.soundToggle.click();
    } else if (key === 't') {
      els.themeToggle.click();
    }
  });

  // Initialize
  loadState();
  renderSettings();
  resetArenaVisuals();
  renderStats();
  renderHistory();
})();
