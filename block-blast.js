/**
 * Block Blast — games.giongo.dev.br Edition
 * Zero external dependencies | Strict CSP & Zero-innerHTML | Procedural Web Audio
 * Pointer Events Drag & Drop | Fair Piece Generator | Safe Local Persistence
 */

const GRID_SIZE = 8;
const STORAGE_SAVE_KEY = 'block_blast_save_v1';
const LEGACY_BEST_KEY = 'bb_best_score_v1';
const LEGACY_MUTE_KEY = 'bb_muted_v1';
const MAX_STORAGE_BYTES = 2048;
const SVG_NS = 'http://www.w3.org/2000/svg';

const COLOR_HEX = Object.freeze({
  cyan: '#22d3ee',
  violet: '#c084fc',
  emerald: '#34d399',
  amber: '#fbbf24',
  rose: '#fb7185',
  sky: '#60a5fa',
  coral: '#fb923c',
});

/**
 * Curated Block Blast shape catalog:
 * 1x1, 2x2, 3x3, lines 2..5 (H/V), small & classic L/J, big 3x3 L, T, Z/S
 */
const RAW_SHAPES = [
  // Squares
  { id: '1x1', color: 'amber', weight: 5.5, m: [[1]] },
  { id: '2x2', color: 'amber', weight: 9.5, m: [[1, 1], [1, 1]] },
  { id: '3x3', color: 'coral', weight: 3.8, heavy: true, m: [[1, 1, 1], [1, 1, 1], [1, 1, 1]] },

  // Lines 2..5 (Horizontal & Vertical)
  { id: 'h2', color: 'sky', weight: 7.5, m: [[1, 1]] },
  { id: 'v2', color: 'sky', weight: 7.5, m: [[1], [1]] },
  { id: 'h3', color: 'cyan', weight: 8.5, m: [[1, 1, 1]] },
  { id: 'v3', color: 'cyan', weight: 8.5, m: [[1], [1], [1]] },
  { id: 'h4', color: 'cyan', weight: 5.8, m: [[1, 1, 1, 1]] },
  { id: 'v4', color: 'cyan', weight: 5.8, m: [[1], [1], [1], [1]] },
  { id: 'h5', color: 'rose', weight: 3.2, heavy: true, m: [[1, 1, 1, 1, 1]] },
  { id: 'v5', color: 'rose', weight: 3.2, heavy: true, m: [[1], [1], [1], [1], [1]] },

  // Small 2x2 L corners (3 blocks)
  { id: 'sl1', color: 'emerald', weight: 6, m: [[1, 0], [1, 1]] },
  { id: 'sl2', color: 'emerald', weight: 6, m: [[0, 1], [1, 1]] },
  { id: 'sl3', color: 'emerald', weight: 6, m: [[1, 1], [1, 0]] },
  { id: 'sl4', color: 'emerald', weight: 6, m: [[1, 1], [0, 1]] },

  // Classic L / J (4 blocks)
  { id: 'l1', color: 'coral', weight: 4, m: [[1, 0], [1, 0], [1, 1]] },
  { id: 'l2', color: 'coral', weight: 4, m: [[0, 1], [0, 1], [1, 1]] },
  { id: 'l3', color: 'coral', weight: 4, m: [[1, 1], [1, 0], [1, 0]] },
  { id: 'l4', color: 'coral', weight: 4, m: [[1, 1], [0, 1], [0, 1]] },
  { id: 'lh1', color: 'sky', weight: 4, m: [[1, 1, 1], [1, 0, 0]] },
  { id: 'lh2', color: 'sky', weight: 4, m: [[1, 1, 1], [0, 0, 1]] },
  { id: 'lh3', color: 'sky', weight: 4, m: [[1, 0, 0], [1, 1, 1]] },
  { id: 'lh4', color: 'sky', weight: 4, m: [[0, 0, 1], [1, 1, 1]] },

  // Big 3x3 Corner L (5 blocks)
  { id: 'bl1', color: 'violet', weight: 2.3, heavy: true, m: [[1, 0, 0], [1, 0, 0], [1, 1, 1]] },
  { id: 'bl2', color: 'violet', weight: 2.3, heavy: true, m: [[0, 0, 1], [0, 0, 1], [1, 1, 1]] },
  { id: 'bl3', color: 'violet', weight: 2.3, heavy: true, m: [[1, 1, 1], [1, 0, 0], [1, 0, 0]] },
  { id: 'bl4', color: 'violet', weight: 2.3, heavy: true, m: [[1, 1, 1], [0, 0, 1], [0, 0, 1]] },

  // T shapes (4 blocks)
  { id: 't1', color: 'violet', weight: 5, m: [[1, 1, 1], [0, 1, 0]] },
  { id: 't2', color: 'violet', weight: 5, m: [[0, 1, 0], [1, 1, 1]] },
  { id: 't3', color: 'violet', weight: 5, m: [[1, 0], [1, 1], [1, 0]] },
  { id: 't4', color: 'violet', weight: 5, m: [[0, 1], [1, 1], [0, 1]] },

  // Z & S shapes (4 blocks)
  { id: 'z1', color: 'rose', weight: 4.5, m: [[1, 1, 0], [0, 1, 1]] },
  { id: 'z2', color: 'emerald', weight: 4.5, m: [[0, 1, 1], [1, 1, 0]] },
  { id: 'z3', color: 'rose', weight: 4.5, m: [[0, 1], [1, 1], [1, 0]] },
  { id: 'z4', color: 'emerald', weight: 4.5, m: [[1, 0], [1, 1], [0, 1]] },
];

const SHAPES = Object.freeze(
  RAW_SHAPES.map((s) => {
    const rows = s.m.length;
    const cols = s.m[0].length;
    const cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (s.m[r][c]) cells.push([r, c]);
      }
    }
    return Object.freeze({
      id: s.id,
      color: s.color,
      weight: s.weight,
      heavy: Boolean(s.heavy),
      matrix: s.m,
      rows,
      cols,
      cells,
      count: cells.length,
    });
  })
);

/* ==========================================================================
   Safe DOM & Sanitization Helpers (Zero innerHTML)
   ========================================================================== */
function clampInt(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  const i = Math.trunc(n);
  return Math.max(min, Math.min(max, i));
}

function sanitizeRelativeHref(href) {
  if (typeof href !== 'string') return '';
  const trimmed = href.trim();
  if (
    (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../')
  ) {
    return trimmed;
  }
  return '';
}

function createEl(tag, className = '', attrs = null) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (attrs) {
    for (const [key, val] of Object.entries(attrs)) {
      if (val === undefined || val === null || val === false) continue;
      if (val === true) {
        el.setAttribute(key, '');
      } else {
        el.setAttribute(key, String(val));
      }
    }
  }
  return el;
}

function createSvg(viewBox, specs, attrs = null) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === true) {
        svg.setAttribute(k, '');
      } else if (v !== false && v !== null && v !== undefined) {
        svg.setAttribute(k, String(v));
      }
    }
  }
  for (const spec of specs) {
    const node = document.createElementNS(SVG_NS, spec.tag);
    for (const [k, v] of Object.entries(spec)) {
      if (k !== 'tag') node.setAttribute(k, String(v));
    }
    svg.appendChild(node);
  }
  return svg;
}

/* ==========================================================================
   Validated Local Storage Persistence (Schema-Checked + Legacy Migration)
   ========================================================================== */
function createDefaultSave() {
  return {
    best: 0,
    bestCombo: 0,
    totalLines: 0,
    gamesPlayed: 0,
    muted: false,
  };
}

class SaveStore {
  constructor() {
    this.data = this.load();
  }

  load() {
    const base = createDefaultSave();
    try {
      const raw = localStorage.getItem(STORAGE_SAVE_KEY);
      if (typeof raw === 'string' && raw.length > 0 && raw.length <= MAX_STORAGE_BYTES) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          base.best = clampInt(parsed.best, 0, 100_000_000);
          base.bestCombo = clampInt(parsed.bestCombo, 0, 9_999);
          base.totalLines = clampInt(parsed.totalLines, 0, 10_000_000);
          base.gamesPlayed = clampInt(parsed.gamesPlayed, 0, 10_000_000);
          base.muted = parsed.muted === true;
          return base;
        }
      }

      // One-time safe migration from legacy keys if present
      const legacyBest = localStorage.getItem(LEGACY_BEST_KEY);
      const legacyMute = localStorage.getItem(LEGACY_MUTE_KEY);
      if (legacyBest !== null || legacyMute !== null) {
        base.best = clampInt(parseInt(legacyBest || '0', 10), 0, 100_000_000);
        base.muted = legacyMute === '1';
      }
    } catch {
      // Ignore storage access failures (private mode / blocked storage)
    }
    return base;
  }

  save() {
    try {
      const payload = JSON.stringify({
        best: clampInt(this.data.best, 0, 100_000_000),
        bestCombo: clampInt(this.data.bestCombo, 0, 9_999),
        totalLines: clampInt(this.data.totalLines, 0, 10_000_000),
        gamesPlayed: clampInt(this.data.gamesPlayed, 0, 10_000_000),
        muted: Boolean(this.data.muted),
      });
      localStorage.setItem(STORAGE_SAVE_KEY, payload);
    } catch {
      // Ignore quota / security errors gracefully
    }
  }

  resetStats() {
    this.data.best = 0;
    this.data.bestCombo = 0;
    this.data.totalLines = 0;
    this.data.gamesPlayed = 0;
    this.save();
  }
}

/* ==========================================================================
   Procedural Web Audio Synthesizer (Zero External Audio Files)
   ========================================================================== */
class ProceduralAudio {
  constructor(store) {
    this.store = store;
    this.ctx = null;
    this.muted = Boolean(store.data.muted);
  }

  toggleMute() {
    this.muted = !this.muted;
    this.store.data.muted = this.muted;
    this.store.save();
    if (!this.muted) {
      this.unlock();
      this.playPickup();
    }
    return this.muted;
  }

  unlock() {
    if (this.muted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx || this.ctx.state === 'closed') {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  _tone(freq, endFreq, duration, type = 'sine', peakGain = 0.12, delay = 0) {
    if (this.muted || !this.ctx || this.ctx.state === 'closed') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  playPickup() {
    this._tone(290, 410, 0.055, 'sine', 0.08);
  }

  playSnap() {
    this._tone(165, 95, 0.085, 'triangle', 0.16);
    this._tone(520, 380, 0.055, 'sine', 0.08, 0.008);
  }

  playInvalid() {
    this._tone(195, 135, 0.11, 'triangle', 0.09);
  }

  playClear(comboStreak, linesCleared, isMultiCross) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0];
    const baseIdx = Math.min(scale.length - 3, Math.max(0, comboStreak - 1));
    const root = scale[baseIdx];
    const third = scale[Math.min(scale.length - 1, baseIdx + 1)];
    const fifth = scale[Math.min(scale.length - 1, baseIdx + 2)];

    this._tone(root * 0.5, root * 0.5, 0.18, 'triangle', 0.12, 0);
    this._tone(root, root * 1.01, 0.22, 'sine', 0.14, 0);
    this._tone(third, third * 1.01, 0.22, 'sine', 0.12, 0.045);
    this._tone(fifth, fifth * 1.02, 0.28, 'sine', 0.13, 0.09);

    if (linesCleared >= 2 || isMultiCross) {
      const shimmer = fifth * 1.5;
      this._tone(shimmer, shimmer * 1.03, 0.34, 'triangle', 0.1, 0.135);
    }
  }

  playGameOver() {
    this._tone(392.0, 370.0, 0.22, 'triangle', 0.1, 0);
    this._tone(329.63, 311.13, 0.24, 'triangle', 0.1, 0.14);
    this._tone(261.63, 220.0, 0.38, 'sine', 0.12, 0.28);
  }
}

/* ==========================================================================
   Pure Board Logic & Fair Piece Generator
   ========================================================================== */
function canPlace(board, shape, baseR, baseC) {
  if (baseR < 0 || baseC < 0 || baseR + shape.rows > GRID_SIZE || baseC + shape.cols > GRID_SIZE) {
    return false;
  }
  const cells = shape.cells;
  for (let i = 0; i < cells.length; i++) {
    const r = baseR + cells[i][0];
    const c = baseC + cells[i][1];
    if (board[r * GRID_SIZE + c] !== null) return false;
  }
  return true;
}

function canFitAnywhere(board, shape) {
  const maxR = GRID_SIZE - shape.rows;
  const maxC = GRID_SIZE - shape.cols;
  for (let r = 0; r <= maxR; r++) {
    for (let c = 0; c <= maxC; c++) {
      if (canPlace(board, shape, r, c)) return true;
    }
  }
  return false;
}

function simulateBestPlacement(board, shape) {
  const maxR = GRID_SIZE - shape.rows;
  const maxC = GRID_SIZE - shape.cols;
  let bestScore = -Infinity;
  let bestBoard = null;

  for (let r = 0; r <= maxR; r++) {
    for (let c = 0; c <= maxC; c++) {
      if (!canPlace(board, shape, r, c)) continue;
      const next = board.slice();
      for (let i = 0; i < shape.cells.length; i++) {
        const rr = r + shape.cells[i][0];
        const cc = c + shape.cells[i][1];
        next[rr * GRID_SIZE + cc] = 1;
      }

      const fullRows = [];
      const fullCols = [];
      for (let rr = 0; rr < GRID_SIZE; rr++) {
        let full = true;
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          if (next[rr * GRID_SIZE + cc] === null) {
            full = false;
            break;
          }
        }
        if (full) fullRows.push(rr);
      }
      for (let cc = 0; cc < GRID_SIZE; cc++) {
        let full = true;
        for (let rr = 0; rr < GRID_SIZE; rr++) {
          if (next[rr * GRID_SIZE + cc] === null) {
            full = false;
            break;
          }
        }
        if (full) fullCols.push(cc);
      }

      const clears = fullRows.length + fullCols.length;
      if (clears > 0) {
        for (const rr of fullRows) {
          for (let cc = 0; cc < GRID_SIZE; cc++) next[rr * GRID_SIZE + cc] = null;
        }
        for (const cc of fullCols) {
          for (let rr = 0; rr < GRID_SIZE; rr++) next[rr * GRID_SIZE + cc] = null;
        }
      }

      const metric = clears * 100 + r + c * 0.1;
      if (metric > bestScore) {
        bestScore = metric;
        bestBoard = { board: next, clears };
      }
    }
  }
  return bestBoard;
}

function pickWeighted(pool) {
  let total = 0;
  for (let i = 0; i < pool.length; i++) total += pool[i].weight;
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= pool[i].weight;
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function rollRawTriplet(allowHeavy = true) {
  const result = [];
  let heavyCount = 0;
  for (let i = 0; i < 3; i++) {
    const pool = !allowHeavy || heavyCount >= 1
      ? SHAPES.filter((s) => !s.heavy)
      : SHAPES;
    const picked = pickWeighted(pool);
    if (picked.heavy) heavyCount++;
    result.push(picked);
  }
  return result;
}

/**
 * Fair Tray Generator:
 * - Prevents multiple oversized pieces in a single hand.
 * - While board has reasonable space (>= 9 empty cells), guarantees at least 1 piece
 *   fits immediately (preferring pieces that can clear lines when tight).
 * - When >= 17 cells are free, attempts to roll a 3-piece hand with a valid full sequence.
 */
function generateFairTray(board) {
  let emptyCount = 0;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) emptyCount++;
  }

  const allowHeavy = emptyCount >= 18;

  if (emptyCount >= 17) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const hand = rollRawTriplet(allowHeavy);
      if (!hand.some((p) => canFitAnywhere(board, p))) continue;

      const orders = [
        [0, 1, 2],
        [1, 0, 2],
        [2, 0, 1],
      ];
      for (const ord of orders) {
        const s1 = simulateBestPlacement(board, hand[ord[0]]);
        if (!s1) continue;
        const s2 = simulateBestPlacement(s1.board, hand[ord[1]]);
        if (!s2) continue;
        if (canFitAnywhere(s2.board, hand[ord[2]])) {
          return hand.map((s) => ({ ...s }));
        }
      }
    }
  }

  const hand = rollRawTriplet(allowHeavy);

  if (emptyCount >= 9 && !hand.some((p) => canFitAnywhere(board, p))) {
    const fitting = SHAPES.filter((s) => canFitAnywhere(board, s));
    if (fitting.length > 0) {
      const nonTrivial = fitting.filter((s) => s.count >= 2);
      const candidates = nonTrivial.length > 0 ? nonTrivial : fitting;

      const weightedCandidates = candidates.map((s) => {
        const sim = simulateBestPlacement(board, s);
        const clearBoost = sim && sim.clears > 0 ? 3.2 : 1;
        return { ...s, weight: s.weight * clearBoost };
      });

      const rescue = pickWeighted(weightedCandidates);
      const replaceIdx = Math.floor(Math.random() * 3);
      hand[replaceIdx] = rescue;
    }
  }

  return hand.map((s) => ({ ...s }));
}

/* ==========================================================================
   BlockBlastGame Instance Controller
   ========================================================================== */
export class BlockBlastGame {
  constructor(rootEl, options = {}) {
    this.root = rootEl;
    this.options = {
      hideControls: Boolean(options.hideControls || rootEl.hasAttribute('hide-controls')),
      showTitle: Boolean(options.showTitle || rootEl.hasAttribute('show-title')),
      hubUrl: sanitizeRelativeHref(options.hubUrl ?? rootEl.getAttribute('hub-url') ?? ''),
    };

    this.store = new SaveStore();
    this.audio = new ProceduralAudio(this.store);

    this.board = new Array(GRID_SIZE * GRID_SIZE).fill(null);
    this.tray = [null, null, null];
    this.score = 0;
    this.displayedScore = 0;
    this.bestScore = this.store.data.best;
    this.isNewRecordRun = false;
    this.comboStreak = 0;
    this.maxCombo = 0;
    this.runLinesCleared = 0;
    this.hasMovedInRun = false;
    this.gameOver = false;
    this.inTitle = this.options.showTitle;

    this.isVisible = true;
    this.rafId = 0;
    this.lastFrameTime = 0;
    this.particles = [];
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.clearTimers = new Set();
    this.gameOverTimer = null;
    this.bumpTimer = null;

    this.drag = null;
    this.scratchBoard = new Array(GRID_SIZE * GRID_SIZE);

    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onWindowBlur = this._handleWindowBlur.bind(this);
    this._onVisibilityChange = this._handleVisibilityChange.bind(this);
    this._onResize = this._resizeCanvas.bind(this);

    this._buildDOM();
    this._setupObservers();

    if (this.inTitle) {
      this._showTitleScreen();
    } else {
      this.restart(false);
    }
  }

  _buildDOM() {
    this.refs = {};

    const widget = createEl('div', 'bb-widget', {
      'data-paused': 'false',
      'data-hide-controls': this.options.hideControls ? 'true' : 'false',
    });

    /* --- Header HUD (Score | Combo | Best [+ optional internal actions]) --- */
    const header = createEl('header', 'bb-header');
    const scores = createEl('div', 'bb-scores');

    // Current Score Card
    const currentCard = createEl('div', 'bb-score-card bb-score-card--current');
    const currentLabel = createEl('span', 'bb-score-label');
    currentLabel.textContent = 'Pontos';
    const currentVal = createEl('span', 'bb-score-value');
    currentVal.textContent = '0';
    currentCard.append(currentLabel, currentVal);
    this.refs.scoreCard = currentCard;
    this.refs.score = currentVal;

    // Center Combo Pill
    const comboWrap = createEl('div', 'bb-combo-wrap');
    const comboPill = createEl('div', 'bb-combo-pill', { 'aria-live': 'polite' });
    comboPill.textContent = 'GRID 8×8';
    comboWrap.appendChild(comboPill);
    this.refs.comboPill = comboPill;

    // Best Score Card
    const bestCard = createEl('div', 'bb-score-card bb-score-card--best');
    const bestLabel = createEl('span', 'bb-score-label');
    const starSvg = createSvg(
      '0 0 24 24',
      [{ tag: 'path', d: 'M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z' }],
      { width: 11, height: 11, fill: 'currentColor', stroke: 'none' }
    );
    bestLabel.append(starSvg, document.createTextNode('Recorde'));
    const bestVal = createEl('span', 'bb-score-value');
    bestVal.textContent = this.bestScore.toLocaleString('pt-BR');
    bestCard.append(bestLabel, bestVal);
    this.refs.bestCard = bestCard;
    this.refs.best = bestVal;

    scores.append(currentCard, comboWrap, bestCard);
    header.appendChild(scores);

    // Optional Standalone Internal Actions (hidden when topbar controls are used)
    const actions = createEl('div', 'bb-actions');
    const muteBtn = createEl('button', 'bb-icon-btn', {
      type: 'button',
      'aria-label': 'Alternar som',
      title: 'Som',
    });
    const muteIconOn = createSvg('0 0 24 24', [
      { tag: 'polygon', points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' },
      { tag: 'path', d: 'M15.54 8.46a5 5 0 0 1 0 7.07' },
      { tag: 'path', d: 'M19.07 4.93a10 10 0 0 1 0 14.14' },
    ]);
    const muteIconOff = createSvg(
      '0 0 24 24',
      [
        { tag: 'polygon', points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' },
        { tag: 'line', x1: 23, y1: 9, x2: 17, y2: 15 },
        { tag: 'line', x1: 17, y1: 9, x2: 23, y2: 15 },
      ],
      { hidden: true }
    );
    muteBtn.append(muteIconOn, muteIconOff);

    const resetBtn = createEl('button', 'bb-icon-btn', {
      type: 'button',
      'aria-label': 'Reiniciar partida',
      title: 'Reiniciar',
    });
    resetBtn.appendChild(
      createSvg('0 0 24 24', [
        { tag: 'path', d: 'M3 12a9 9 0 1 0 3-6.7L3 8' },
        { tag: 'path', d: 'M3 3v5h5' },
      ])
    );

    actions.append(muteBtn, resetBtn);
    header.appendChild(actions);
    this.refs.muteBtn = muteBtn;
    this.refs.muteIconOn = muteIconOn;
    this.refs.muteIconOff = muteIconOff;
    this.refs.resetBtn = resetBtn;

    /* --- Stage (Board + FX Canvas + Floaters + Overlays) --- */
    const stage = createEl('div', 'bb-stage');
    const board = createEl('div', 'bb-board', {
      role: 'grid',
      'aria-label': 'Tabuleiro 8 por 8',
    });
    const canvas = createEl('canvas', 'bb-fx-canvas');
    const floaters = createEl('div', 'bb-floaters');

    // Populate 64 grid cells
    this.cellEls = [];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
      const cell = createEl('div', 'bb-cell');
      frag.appendChild(cell);
      this.cellEls.push(cell);
    }
    board.appendChild(frag);

    // Title Screen Overlay
    const titleOverlay = createEl('div', 'bb-overlay', { 'aria-hidden': 'true' });
    const titleModal = createEl('div', 'bb-modal', {
      role: 'dialog',
      'aria-labelledby': 'bbTitleHeading',
    });
    const titleLogo = createEl('div', 'bb-title-logo', { 'aria-hidden': 'true' });
    for (let i = 0; i < 4; i++) titleLogo.appendChild(createEl('span'));

    const titleHeading = createEl('h1', 'bb-title-heading', { id: 'bbTitleHeading' });
    titleHeading.textContent = 'BLOCK BLAST';

    const titleSub = createEl('p', 'bb-title-sub');
    titleSub.textContent = 'Grid 8×8 · Combos & Multi-Clear';

    const titleRecord = createEl('div', 'bb-title-record', { hidden: true });
    this.refs.titleRecord = titleRecord;

    const startBtn = createEl('button', 'bb-btn bb-btn--primary', { type: 'button' });
    startBtn.append(
      createSvg(
        '0 0 24 24',
        [{ tag: 'polygon', points: '5 3 19 12 5 21 5 3', fill: 'currentColor' }],
        { width: 17, height: 17, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2 }
      ),
      document.createTextNode('Jogar')
    );

    const titleHint = createEl('p', 'bb-title-hint');
    titleHint.textContent = 'Arraste as peças para o tabuleiro · Complete linhas ou colunas';

    titleModal.append(titleLogo, titleHeading, titleSub, titleRecord, startBtn, titleHint);
    titleOverlay.appendChild(titleModal);
    this.refs.titleOverlay = titleOverlay;
    this.refs.startBtn = startBtn;

    // Game Over Overlay
    const overlay = createEl('div', 'bb-overlay', { 'aria-hidden': 'true' });
    const modal = createEl('div', 'bb-modal', {
      role: 'dialog',
      'aria-labelledby': 'bbModalTitle',
    });

    const modalBadge = createEl('span', 'bb-modal-badge');
    modalBadge.textContent = 'Fim de Jogo';

    const modalTitle = createEl('h2', 'bb-modal-title', { id: 'bbModalTitle' });
    modalTitle.textContent = 'Sem mais movimentos!';

    const modalStats = createEl('div', 'bb-modal-stats');
    const makeStatBox = (labelText, extraClass = '') => {
      const box = createEl('div', `bb-stat-box${extraClass ? ` ${extraClass}` : ''}`);
      const lbl = createEl('span', 'bb-stat-label');
      lbl.textContent = labelText;
      const val = createEl('span', 'bb-stat-val');
      val.textContent = '0';
      box.append(lbl, val);
      return { box, val };
    };

    const stScore = makeStatBox('Pontuação');
    const stBest = makeStatBox('Recorde', 'bb-stat-box--best');
    const stLines = makeStatBox('Linhas');
    const stCombo = makeStatBox('Melhor Combo');
    modalStats.append(stScore.box, stBest.box, stLines.box, stCombo.box);

    const btnStack = createEl('div', 'bb-btn-stack');
    const replayBtn = createEl('button', 'bb-btn bb-btn--primary', { type: 'button' });
    replayBtn.append(
      createSvg(
        '0 0 24 24',
        [{ tag: 'polygon', points: '5 3 19 12 5 21 5 3', fill: 'currentColor' }],
        { width: 17, height: 17, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2 }
      ),
      document.createTextNode('Jogar Novamente')
    );
    btnStack.appendChild(replayBtn);

    if (this.options.hubUrl) {
      const hubLink = createEl('a', 'bb-btn bb-btn--ghost', { href: this.options.hubUrl });
      hubLink.textContent = '← Voltar aos Jogos';
      btnStack.appendChild(hubLink);
    }

    modal.append(modalBadge, modalTitle, modalStats, btnStack);
    overlay.appendChild(modal);

    stage.append(board, canvas, floaters, titleOverlay, overlay);
    this.refs.stage = stage;
    this.refs.board = board;
    this.refs.canvas = canvas;
    this.refs.floaters = floaters;
    this.refs.overlay = overlay;
    this.refs.modalBadge = modalBadge;
    this.refs.finalScore = stScore.val;
    this.refs.finalBest = stBest.val;
    this.refs.finalLines = stLines.val;
    this.refs.finalCombo = stCombo.val;
    this.refs.replayBtn = replayBtn;

    /* --- Bottom 3-Piece Tray --- */
    const tray = createEl('div', 'bb-tray', { 'aria-label': 'Peças disponíveis' });
    this.slotEls = [];
    for (let i = 0; i < 3; i++) {
      const slot = createEl('div', 'bb-slot', { 'data-slot': String(i) });
      slot.addEventListener('pointerdown', (e) => this._handleSlotPointerDown(e, i));
      tray.appendChild(slot);
      this.slotEls.push(slot);
    }
    this.refs.tray = tray;

    widget.append(header, stage, tray);
    this.root.replaceChildren(widget);
    this.widgetEl = widget;

    /* --- Event Listeners --- */
    this.refs.board.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    this.refs.tray.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

    this.refs.muteBtn.addEventListener('click', () => this.toggleMute());

    this.refs.resetBtn.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playPickup();
      this.restart(true);
    });

    this.refs.startBtn.addEventListener('click', () => this.startFromTitle());

    this.refs.replayBtn.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playPickup();
      this.restart(true);
    });

    this._renderMuteButton();
    this._resizeCanvas();
  }

  _emitStateChange() {
    this.root.dispatchEvent(
      new CustomEvent('bb:statechange', {
        bubbles: true,
        detail: {
          muted: this.audio.muted,
          inTitle: this.inTitle,
          gameOver: this.gameOver,
          stats: this.getStats(),
        },
      })
    );
  }

  toggleMute() {
    const muted = this.audio.toggleMute();
    this._renderMuteButton();
    this._emitStateChange();
    return muted;
  }

  isMuted() {
    return this.audio.muted;
  }

  getStats() {
    return {
      best: this.store.data.best,
      bestCombo: this.store.data.bestCombo,
      totalLines: this.store.data.totalLines,
      gamesPlayed: this.store.data.gamesPlayed,
    };
  }

  resetSavedStats() {
    this.store.resetStats();
    this.bestScore = 0;
    this.isNewRecordRun = false;
    this.refs.best.textContent = '0';
    this.refs.bestCard.classList.remove('is-new-best');
    this._updateTitleRecord();
    this._emitStateChange();
  }

  _renderMuteButton() {
    const muted = this.audio.muted;
    this.refs.muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    this.refs.muteBtn.title = muted ? 'Ativar som' : 'Silenciar som';
    this.refs.muteIconOn.toggleAttribute('hidden', muted);
    this.refs.muteIconOff.toggleAttribute('hidden', !muted);
  }

  _updateTitleRecord() {
    const el = this.refs.titleRecord;
    if (!el) return;
    if (this.bestScore > 0) {
      el.textContent = `★ Recorde: ${this.bestScore.toLocaleString('pt-BR')}`;
      el.removeAttribute('hidden');
    } else {
      el.textContent = '';
      el.setAttribute('hidden', '');
    }
  }

  _showTitleScreen() {
    this.inTitle = true;
    this._updateTitleRecord();
    this.refs.titleOverlay.classList.add('is-visible');
    this.refs.titleOverlay.setAttribute('aria-hidden', 'false');

    // Render empty decorative tray until player clicks Jogar
    this.tray = [null, null, null];
    this._renderTray(false);
    this._emitStateChange();
  }

  startFromTitle() {
    if (!this.inTitle) return;
    this.inTitle = false;
    this.refs.titleOverlay.classList.remove('is-visible');
    this.refs.titleOverlay.setAttribute('aria-hidden', 'true');
    this.audio.unlock();
    this.audio.playPickup();
    this.restart(true);
  }

  _setupObservers() {
    if ('IntersectionObserver' in window) {
      this.io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            this.isVisible = entry.isIntersecting;
            this._syncPauseState();
          }
        },
        { threshold: 0.05 }
      );
      this.io.observe(this.root);
    }

    if ('ResizeObserver' in window) {
      this.ro = new ResizeObserver(() => this._resizeCanvas());
      this.ro.observe(this.refs.stage);
    } else {
      window.addEventListener('resize', this._onResize, { passive: true });
    }

    window.addEventListener('blur', this._onWindowBlur);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  _handleWindowBlur() {
    this._cancelDrag();
  }

  _handleVisibilityChange() {
    if (document.hidden) {
      this._cancelDrag();
    }
    this._syncPauseState();
  }

  _syncPauseState() {
    const shouldPause = !this.isVisible || document.hidden;
    if (this.widgetEl) {
      this.widgetEl.dataset.paused = shouldPause ? 'true' : 'false';
    }
    if (shouldPause) {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.audio.suspend();
    } else if (this._needsLoop()) {
      this._ensureLoop();
    }
  }

  _resizeCanvas() {
    if (!this.refs.canvas || !this.refs.stage) return;
    const rect = this.refs.stage.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvasW = rect.width;
    this.canvasH = rect.height;
    this.refs.canvas.width = Math.round(rect.width * dpr);
    this.refs.canvas.height = Math.round(rect.height * dpr);
    this.ctx2d = this.refs.canvas.getContext('2d');
    if (this.ctx2d) {
      this.ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  /* ========================================================================
     Game Lifecycle
     ======================================================================== */
  restart(animateSpawn = true) {
    this._cancelDrag();
    for (const timer of this.clearTimers) clearTimeout(timer);
    this.clearTimers.clear();
    if (this.gameOverTimer) {
      clearTimeout(this.gameOverTimer);
      this.gameOverTimer = null;
    }
    if (this.bumpTimer) {
      clearTimeout(this.bumpTimer);
      this.bumpTimer = null;
    }

    if (this.inTitle) {
      this.inTitle = false;
      this.refs.titleOverlay.classList.remove('is-visible');
      this.refs.titleOverlay.setAttribute('aria-hidden', 'true');
    }

    this.board.fill(null);
    this.score = 0;
    this.displayedScore = 0;
    this.bestScore = this.store.data.best;
    this.isNewRecordRun = false;
    this.comboStreak = 0;
    this.maxCombo = 0;
    this.runLinesCleared = 0;
    this.hasMovedInRun = false;
    this.gameOver = false;
    this.particles.length = 0;
    this.shakeTimer = 0;
    this.refs.stage.style.transform = '';

    if (this.ctx2d && this.canvasW) {
      this.ctx2d.clearRect(0, 0, this.canvasW, this.canvasH);
    }
    this.refs.floaters.replaceChildren();

    this.refs.score.textContent = '0';
    this.refs.best.textContent = this.bestScore.toLocaleString('pt-BR');
    this.refs.bestCard.classList.remove('is-new-best');
    this.refs.scoreCard.classList.remove('is-bump');
    this._updateComboPill();
    this._hideGameOver();

    for (let i = 0; i < this.cellEls.length; i++) {
      const cell = this.cellEls[i];
      cell.className = 'bb-cell';
      delete cell.dataset.color;
    }

    this._spawnNewTray(animateSpawn);
    this._emitStateChange();
  }

  _spawnNewTray(animate = true) {
    this.tray = generateFairTray(this.board);
    this._renderTray(animate);
    this._evaluateRemainingMoves();
  }

  _renderTray(animate = false) {
    for (let i = 0; i < 3; i++) {
      const slotEl = this.slotEls[i];
      const piece = this.tray[i];
      slotEl.replaceChildren();
      slotEl.classList.remove('is-empty', 'is-dragging', 'is-unfit', 'is-spawn', 'is-shake');

      if (!piece) {
        slotEl.classList.add('is-empty');
        continue;
      }

      const maxDim = Math.max(piece.rows, piece.cols);
      const miniSize = maxDim >= 5 ? 11 : maxDim === 4 ? 13 : 16;

      const mini = createEl('div', 'bb-mini-piece');
      mini.style.setProperty('--cols', String(piece.cols));
      mini.style.setProperty('--rows', String(piece.rows));
      mini.style.setProperty('--mini-size', `${miniSize}px`);

      for (let r = 0; r < piece.rows; r++) {
        for (let c = 0; c < piece.cols; c++) {
          const cell = createEl('div', piece.matrix[r][c] ? 'bb-mini-cell is-on' : 'bb-mini-cell');
          if (piece.matrix[r][c]) {
            cell.dataset.color = piece.color;
          }
          mini.appendChild(cell);
        }
      }

      slotEl.appendChild(mini);
      if (animate) {
        slotEl.style.animationDelay = `${i * 45}ms`;
        slotEl.classList.add('is-spawn');
      }
    }
  }

  _evaluateRemainingMoves() {
    let activePieces = 0;
    let playablePieces = 0;

    for (let i = 0; i < 3; i++) {
      const piece = this.tray[i];
      const slotEl = this.slotEls[i];
      if (!piece) {
        slotEl.classList.remove('is-unfit');
        continue;
      }
      activePieces++;
      const fits = canFitAnywhere(this.board, piece);
      slotEl.classList.toggle('is-unfit', !fits);
      if (fits) playablePieces++;
    }

    if (activePieces > 0 && playablePieces === 0 && !this.gameOver) {
      this._triggerGameOver();
    }
  }

  _triggerGameOver() {
    this.gameOver = true;
    this.gameOverTimer = setTimeout(() => {
      this.audio.playGameOver();
      this.refs.finalScore.textContent = this.score.toLocaleString('pt-BR');
      this.refs.finalBest.textContent = this.bestScore.toLocaleString('pt-BR');
      this.refs.finalLines.textContent = this.runLinesCleared.toLocaleString('pt-BR');
      this.refs.finalCombo.textContent = `x${this.maxCombo}`;

      if (this.isNewRecordRun && this.score > 0) {
        this.refs.modalBadge.textContent = '🏆 Novo Recorde!';
        this.refs.modalBadge.classList.add('is-record');
      } else {
        this.refs.modalBadge.textContent = 'Fim de Jogo';
        this.refs.modalBadge.classList.remove('is-record');
      }

      this.refs.overlay.classList.add('is-visible');
      this.refs.overlay.setAttribute('aria-hidden', 'false');
      this._emitStateChange();
    }, 420);
  }

  _hideGameOver() {
    this.refs.overlay.classList.remove('is-visible');
    this.refs.overlay.setAttribute('aria-hidden', 'true');
  }

  /* ========================================================================
     Pointer Events Drag & Drop (Mouse & Touch with Vertical Offset)
     ======================================================================== */
  _handleSlotPointerDown(e, slotIndex) {
    if (this.gameOver || this.inTitle) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const piece = this.tray[slotIndex];
    if (!piece) return;

    e.preventDefault();
    this.audio.unlock();

    if (!canFitAnywhere(this.board, piece)) {
      this.audio.playInvalid();
      const slotEl = this.slotEls[slotIndex];
      slotEl.classList.remove('is-shake');
      void slotEl.offsetWidth;
      slotEl.classList.add('is-shake');
      return;
    }

    this._cancelDrag();
    this.audio.playPickup();

    const c00 = this.cellEls[0].getBoundingClientRect();
    const c11 = this.cellEls[GRID_SIZE + 1].getBoundingClientRect();
    const boardRect = this.refs.board.getBoundingClientRect();

    const cellSize = c00.width;
    const stepX = c11.left - c00.left;
    const stepY = c11.top - c00.top;
    const gap = Math.max(2, stepX - cellSize);

    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    const offsetY = isTouch ? -Math.max(82, cellSize * 2.15) : -8;

    const proxy = createEl('div', 'bb-drag-proxy');
    const inner = createEl('div', 'bb-drag-inner');
    inner.style.setProperty('--cols', String(piece.cols));
    inner.style.setProperty('--rows', String(piece.rows));
    inner.style.setProperty('--cell-size', `${cellSize.toFixed(2)}px`);
    inner.style.setProperty('--cell-gap', `${gap.toFixed(2)}px`);

    for (let r = 0; r < piece.rows; r++) {
      for (let c = 0; c < piece.cols; c++) {
        const dc = createEl('div', piece.matrix[r][c] ? 'bb-drag-cell is-on' : 'bb-drag-cell');
        if (piece.matrix[r][c]) {
          dc.dataset.color = piece.color;
        }
        inner.appendChild(dc);
      }
    }
    proxy.appendChild(inner);
    document.body.appendChild(proxy);

    this.slotEls[slotIndex].classList.add('is-dragging');

    const pieceW = piece.cols * cellSize + (piece.cols - 1) * gap;
    const pieceH = piece.rows * cellSize + (piece.rows - 1) * gap;

    this.drag = {
      pointerId: e.pointerId,
      slotIndex,
      piece,
      proxy,
      offsetY,
      cellSize,
      stepX,
      stepY,
      gap,
      pieceW,
      pieceH,
      gridLeft: c00.left,
      gridTop: c00.top,
      boardRect,
      targetRow: null,
      targetCol: null,
    };

    this._updateDragPosition(e.clientX, e.clientY);

    window.addEventListener('pointermove', this._onPointerMove, { passive: false });
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  _handlePointerMove(e) {
    if (!this.drag || e.pointerId !== this.drag.pointerId) return;
    e.preventDefault();
    this._updateDragPosition(e.clientX, e.clientY);
  }

  _updateDragPosition(clientX, clientY) {
    const d = this.drag;
    if (!d) return;

    const visualX = clientX;
    const visualY = clientY + d.offsetY;
    d.proxy.style.transform = `translate3d(${visualX.toFixed(1)}px, ${visualY.toFixed(1)}px, 0)`;

    const pad = d.cellSize * 0.9;
    const nearBoard =
      visualX >= d.boardRect.left - pad &&
      visualX <= d.boardRect.right + pad &&
      visualY >= d.boardRect.top - pad &&
      visualY <= d.boardRect.bottom + pad;

    let validRow = null;
    let validCol = null;

    if (nearBoard) {
      const pieceLeft = visualX - d.pieceW * 0.5;
      const pieceTop = visualY - d.pieceH * 0.5;
      const rawCol = (pieceLeft - d.gridLeft) / d.stepX;
      const rawRow = (pieceTop - d.gridTop) / d.stepY;

      const primaryRow = Math.round(rawRow);
      const primaryCol = Math.round(rawCol);

      if (canPlace(this.board, d.piece, primaryRow, primaryCol)) {
        validRow = primaryRow;
        validCol = primaryCol;
      } else {
        let bestDist = 0.42;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = primaryRow + dr;
            const nc = primaryCol + dc;
            if (!canPlace(this.board, d.piece, nr, nc)) continue;
            const dist = Math.hypot(rawRow - nr, rawCol - nc);
            if (dist < bestDist) {
              bestDist = dist;
              validRow = nr;
              validCol = nc;
            }
          }
        }
      }
    }

    if (validRow !== d.targetRow || validCol !== d.targetCol) {
      d.targetRow = validRow;
      d.targetCol = validCol;
      this._renderPreview(d.piece, validRow, validCol);
    }
  }

  _renderPreview(piece, baseR, baseC) {
    for (let i = 0; i < this.cellEls.length; i++) {
      const el = this.cellEls[i];
      el.classList.remove('is-ghost', 'is-clear-preview');
      if (this.board[i] === null && !el.classList.contains('is-clearing')) {
        delete el.dataset.color;
      } else if (this.board[i] !== null) {
        el.dataset.color = this.board[i];
      }
    }

    if (baseR === null || baseC === null) return;

    for (let i = 0; i < this.board.length; i++) {
      this.scratchBoard[i] = this.board[i];
    }

    for (let i = 0; i < piece.cells.length; i++) {
      const r = baseR + piece.cells[i][0];
      const c = baseC + piece.cells[i][1];
      const idx = r * GRID_SIZE + c;
      this.scratchBoard[idx] = piece.color;
      const cellEl = this.cellEls[idx];
      cellEl.classList.add('is-ghost');
      cellEl.dataset.color = piece.color;
    }

    for (let r = 0; r < GRID_SIZE; r++) {
      let full = true;
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.scratchBoard[r * GRID_SIZE + c] === null) {
          full = false;
          break;
        }
      }
      if (full) {
        for (let c = 0; c < GRID_SIZE; c++) {
          this.cellEls[r * GRID_SIZE + c].classList.add('is-clear-preview');
        }
      }
    }

    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (this.scratchBoard[r * GRID_SIZE + c] === null) {
          full = false;
          break;
        }
      }
      if (full) {
        for (let r = 0; r < GRID_SIZE; r++) {
          this.cellEls[r * GRID_SIZE + c].classList.add('is-clear-preview');
        }
      }
    }
  }

  _handlePointerUp(e) {
    if (!this.drag || e.pointerId !== this.drag.pointerId) return;

    const { slotIndex, piece, targetRow, targetCol, boardRect, offsetY } = this.drag;
    const isCancel = e.type === 'pointercancel';
    const dropX = e.clientX;
    const dropY = e.clientY + offsetY;

    this._cancelDrag();

    if (!isCancel && targetRow !== null && targetCol !== null) {
      this._commitPlacement(slotIndex, piece, targetRow, targetCol);
    } else {
      const wasOverBoard =
        dropX >= boardRect.left &&
        dropX <= boardRect.right &&
        dropY >= boardRect.top &&
        dropY <= boardRect.bottom;
      if (wasOverBoard) {
        this.audio.playInvalid();
        const slotEl = this.slotEls[slotIndex];
        slotEl.classList.remove('is-shake');
        void slotEl.offsetWidth;
        slotEl.classList.add('is-shake');
      }
    }
  }

  _cancelDrag() {
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);

    if (this.drag) {
      if (this.drag.proxy && this.drag.proxy.parentNode) {
        this.drag.proxy.parentNode.removeChild(this.drag.proxy);
      }
      const slotEl = this.slotEls[this.drag.slotIndex];
      if (slotEl) slotEl.classList.remove('is-dragging');
      this.drag = null;
      this._renderPreview(null, null, null);
    }
  }

  /* ========================================================================
     Placement, Line Clears, Combos, Multi-Clear & Juice
     ======================================================================== */
  _commitPlacement(slotIndex, piece, baseR, baseC) {
    if (!this.hasMovedInRun) {
      this.hasMovedInRun = true;
      this.store.data.gamesPlayed += 1;
      this.store.save();
    }

    this.tray[slotIndex] = null;
    const slotEl = this.slotEls[slotIndex];
    slotEl.replaceChildren();
    slotEl.classList.remove('is-dragging', 'is-spawn', 'is-unfit');
    slotEl.classList.add('is-empty');

    for (let i = 0; i < piece.cells.length; i++) {
      const r = baseR + piece.cells[i][0];
      const c = baseC + piece.cells[i][1];
      const idx = r * GRID_SIZE + c;
      this.board[idx] = piece.color;

      const cellEl = this.cellEls[idx];
      cellEl.classList.remove('is-clearing', 'is-ghost', 'is-clear-preview', 'is-placed-pop');
      cellEl.dataset.color = piece.color;
      void cellEl.offsetWidth;
      cellEl.classList.add('is-filled', 'is-placed-pop');
    }

    const fullRows = [];
    const fullCols = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      let full = true;
      for (let c = 0; c < GRID_SIZE; c++) {
        if (this.board[r * GRID_SIZE + c] === null) {
          full = false;
          break;
        }
      }
      if (full) fullRows.push(r);
    }

    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (this.board[r * GRID_SIZE + c] === null) {
          full = false;
          break;
        }
      }
      if (full) fullCols.push(c);
    }

    const totalLines = fullRows.length + fullCols.length;
    const basePlacePts = piece.count * 10;

    if (totalLines === 0) {
      this.comboStreak = 0;
      this._updateComboPill();
      this.audio.playSnap();
      this._addScore(basePlacePts);
    } else {
      this.comboStreak += 1;
      this.runLinesCleared += totalLines;
      if (this.comboStreak > this.maxCombo) this.maxCombo = this.comboStreak;

      this.store.data.totalLines += totalLines;
      if (this.comboStreak > this.store.data.bestCombo) {
        this.store.data.bestCombo = this.comboStreak;
      }
      this.store.save();

      this._updateComboPill();

      const isCrossMultiClear = fullRows.length > 0 && fullCols.length > 0;
      const lineScoreTable = [0, 100, 260, 480, 760, 1100, 1500];
      const lineBase = lineScoreTable[Math.min(lineScoreTable.length - 1, totalLines)];
      const multiClearBonus = isCrossMultiClear
        ? 150 * fullRows.length * fullCols.length
        : totalLines >= 2
          ? 50 * totalLines
          : 0;

      const clearedSet = new Set();
      for (const r of fullRows) {
        for (let c = 0; c < GRID_SIZE; c++) clearedSet.add(r * GRID_SIZE + c);
      }
      for (const c of fullCols) {
        for (let r = 0; r < GRID_SIZE; r++) clearedSet.add(r * GRID_SIZE + c);
      }

      const stageRect = this.refs.stage.getBoundingClientRect();
      let sumX = 0;
      let sumY = 0;
      const burstItems = [];

      for (const idx of clearedSet) {
        const colorName = this.board[idx] || piece.color;
        this.board[idx] = null;

        const cellEl = this.cellEls[idx];
        const cr = cellEl.getBoundingClientRect();
        const cx = cr.left - stageRect.left + cr.width * 0.5;
        const cy = cr.top - stageRect.top + cr.height * 0.5;
        sumX += cx;
        sumY += cy;
        burstItems.push({ idx, cx, cy, color: COLOR_HEX[colorName] || '#38bdf8' });

        cellEl.classList.remove('is-placed-pop', 'is-filled');
        cellEl.classList.add('is-clearing');
      }

      const clearTimer = setTimeout(() => {
        this.clearTimers.delete(clearTimer);
        for (const item of burstItems) {
          if (this.board[item.idx] === null) {
            const el = this.cellEls[item.idx];
            el.classList.remove('is-clearing');
            if (!el.classList.contains('is-ghost')) {
              delete el.dataset.color;
            }
          }
        }
      }, 250);
      this.clearTimers.add(clearTimer);

      const isBoardSweep = this.board.every((cell) => cell === null);
      const sweepBonus = isBoardSweep ? 1000 : 0;
      const clearTotal = (lineBase + multiClearBonus) * this.comboStreak + sweepBonus;
      const totalEarned = basePlacePts + clearTotal;

      this._addScore(totalEarned);
      this.audio.playClear(this.comboStreak, totalLines, isCrossMultiClear);

      this._spawnParticles(burstItems);
      if (totalLines >= 2 || this.comboStreak >= 2 || isBoardSweep) {
        const power = Math.min(8.5, 2.2 + this.comboStreak * 1.15 + totalLines * 1.3);
        this._triggerShake(power, 0.28);
      }

      const centerX = burstItems.length ? sumX / burstItems.length : stageRect.width * 0.5;
      const centerY = burstItems.length ? sumY / burstItems.length : stageRect.height * 0.5;
      const clampedX = Math.max(stageRect.width * 0.24, Math.min(stageRect.width * 0.76, centerX));
      const clampedY = Math.max(stageRect.height * 0.24, Math.min(stageRect.height * 0.76, centerY));

      let verticalOffset = 0;
      if (this.comboStreak >= 2) {
        this._spawnFloater(`COMBO x${this.comboStreak}!`, 'combo', clampedX, clampedY - 16);
        verticalOffset = 26;
      }

      if (isBoardSweep) {
        this._spawnFloater('TABULEIRO LIMPO!', 'multi', clampedX, clampedY - 40);
      } else if (isCrossMultiClear) {
        this._spawnFloater('MULTI-CLEAR!', 'multi', clampedX, clampedY - 14 - verticalOffset);
      } else if (totalLines >= 2) {
        this._spawnFloater(`${totalLines}x LINHAS!`, 'multi', clampedX, clampedY - 14 - verticalOffset);
      }

      this._spawnFloater(`+${totalEarned}`, 'points', clampedX, clampedY + 16);
    }

    if (this.tray[0] === null && this.tray[1] === null && this.tray[2] === null) {
      this._spawnNewTray(true);
    } else {
      this._evaluateRemainingMoves();
    }

    this._emitStateChange();
  }

  _addScore(points) {
    this.score += points;
    const scoreCard = this.refs.scoreCard;
    if (scoreCard) {
      if (this.bumpTimer) clearTimeout(this.bumpTimer);
      scoreCard.classList.remove('is-bump');
      void scoreCard.offsetWidth;
      scoreCard.classList.add('is-bump');
      this.bumpTimer = setTimeout(() => {
        this.bumpTimer = null;
        scoreCard.classList.remove('is-bump');
      }, 180);
    }

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewRecordRun = true;
      this.store.data.best = this.bestScore;
      this.store.save();
      this.refs.bestCard.classList.add('is-new-best');
    }

    this._ensureLoop();
  }

  _updateComboPill() {
    const pill = this.refs.comboPill;
    if (!pill) return;
    pill.classList.remove('is-active', 'is-streak');
    if (this.comboStreak >= 2) {
      pill.textContent = `🔥 COMBO x${this.comboStreak}`;
      pill.classList.add('is-active');
    } else if (this.comboStreak === 1) {
      pill.textContent = '⚡ STREAK x1';
      pill.classList.add('is-streak');
    } else {
      pill.textContent = 'GRID 8×8';
    }
  }

  _spawnFloater(text, variant, x, y) {
    if (!this.isVisible || document.hidden) return;
    const el = createEl('div', `bb-floater bb-floater--${variant}`);
    el.textContent = text;
    el.style.left = `${x.toFixed(0)}px`;
    el.style.top = `${y.toFixed(0)}px`;
    this.refs.floaters.appendChild(el);
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }

  _spawnParticles(burstItems) {
    if (!this.isVisible || document.hidden) return;
    const perCell = burstItems.length > 16 ? 4 : 7;
    const maxTotal = 140;

    for (let i = 0; i < burstItems.length; i++) {
      if (this.particles.length >= maxTotal) break;
      const { cx, cy, color } = burstItems[i];
      for (let p = 0; p < perCell; p++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 55 + Math.random() * 165;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 12,
          y: cy + (Math.random() - 0.5) * 12,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          size: 3 + Math.random() * 4.5,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 9,
          life: 1,
          decay: 1.8 + Math.random() * 1.1,
          color: p === 0 ? '#ffffff' : color,
        });
      }
    }
    this._ensureLoop();
  }

  _triggerShake(intensity, durationSec) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    this.shakeIntensity = intensity;
    this.shakeTimer = durationSec;
    this._ensureLoop();
  }

  /* ========================================================================
     On-Demand Animation Loop (0% Idle CPU + Paused Offscreen)
     ======================================================================== */
  _needsLoop() {
    return (
      this.particles.length > 0 ||
      this.displayedScore !== this.score ||
      this.shakeTimer > 0
    );
  }

  _ensureLoop() {
    if (this.rafId || !this.isVisible || document.hidden) return;
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame((now) => this._tick(now));
  }

  _tick(now) {
    this.rafId = 0;
    if (!this.isVisible || document.hidden) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    if (this.displayedScore !== this.score) {
      const diff = this.score - this.displayedScore;
      const step = Math.max(1, Math.ceil(diff * Math.min(1, dt * 16)));
      this.displayedScore = Math.min(this.score, this.displayedScore + step);
      this.refs.score.textContent = this.displayedScore.toLocaleString('pt-BR');
      if (this.isNewRecordRun) {
        this.refs.best.textContent = Math.max(this.displayedScore, this.bestScore).toLocaleString('pt-BR');
      }
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) {
        this.refs.stage.style.transform = '';
      } else {
        const mag = this.shakeIntensity * (this.shakeTimer / 0.28);
        const dx = (Math.random() * 2 - 1) * mag;
        const dy = (Math.random() * 2 - 1) * mag;
        this.refs.stage.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      }
    }

    if (this.ctx2d && this.canvasW) {
      this.ctx2d.clearRect(0, 0, this.canvasW, this.canvasH);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= p.decay * dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += 320 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        this.ctx2d.save();
        this.ctx2d.globalAlpha = Math.max(0, p.life);
        this.ctx2d.translate(p.x, p.y);
        this.ctx2d.rotate(p.rot);
        this.ctx2d.fillStyle = p.color;
        const s = p.size * (0.5 + p.life * 0.5);
        this.ctx2d.fillRect(-s * 0.5, -s * 0.5, s, s);
        this.ctx2d.restore();
      }
    }

    if (this._needsLoop()) {
      this.rafId = requestAnimationFrame((nextNow) => this._tick(nextNow));
    }
  }

  destroy() {
    this._cancelDrag();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    for (const timer of this.clearTimers) clearTimeout(timer);
    this.clearTimers.clear();
    if (this.gameOverTimer) clearTimeout(this.gameOverTimer);
    if (this.bumpTimer) clearTimeout(this.bumpTimer);
    if (this.io) this.io.disconnect();
    if (this.ro) this.ro.disconnect();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('blur', this._onWindowBlur);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    this.audio.suspend();
  }
}

/* ==========================================================================
   Custom Element (<block-blast>) & Imperative Mount Helper
   ========================================================================== */
export class BlockBlastElement extends HTMLElement {
  connectedCallback() {
    if (!this.game) {
      this.game = new BlockBlastGame(this);
    }
  }

  disconnectedCallback() {
    if (this.game) {
      this.game.destroy();
      this.game = null;
    }
  }
}

if (typeof window !== 'undefined' && 'customElements' in window) {
  if (!customElements.get('block-blast')) {
    customElements.define('block-blast', BlockBlastElement);
  }
}

export function mountBlockBlast(container, options = {}) {
  const target = typeof container === 'string' ? document.querySelector(container) : container;
  if (!target) throw new Error('BlockBlast container not found');
  return new BlockBlastGame(target, options);
}

/* ==========================================================================
   Arcade Shell Integration (Topbar Controls, Help Modal & Keyboard Shortcuts)
   ========================================================================== */
function initArcadeShell() {
  const gameEl = document.getElementById('game');
  if (!gameEl || !gameEl.game) return;
  const game = gameEl.game;

  const btnMute = document.getElementById('btn-mute');
  const btnRestart = document.getElementById('btn-restart');
  const btnHelp = document.getElementById('btn-help');
  const helpModal = document.getElementById('help-modal');
  const btnHelpClose = document.getElementById('btn-help-close');
  const btnHelpOk = document.getElementById('btn-help-ok');
  const btnResetData = document.getElementById('btn-reset-data');

  const statBest = document.getElementById('stat-best');
  const statCombo = document.getElementById('stat-combo');
  const statLines = document.getElementById('stat-lines');
  const statGames = document.getElementById('stat-games');

  let resetArmed = false;
  let resetConfirmTimer = null;

  const disarmReset = () => {
    resetArmed = false;
    if (resetConfirmTimer) {
      clearTimeout(resetConfirmTimer);
      resetConfirmTimer = null;
    }
    if (btnResetData) {
      btnResetData.textContent = 'Resetar Recorde';
      btnResetData.classList.remove('is-confirm');
    }
  };

  const syncTopbar = () => {
    const muted = game.isMuted();
    if (btnMute) {
      btnMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
      btnMute.title = muted ? 'Ativar som (M)' : 'Silenciar som (M)';
      const onSvg = btnMute.querySelector('.icon-sound-on');
      const offSvg = btnMute.querySelector('.icon-sound-off');
      if (onSvg) onSvg.toggleAttribute('hidden', muted);
      if (offSvg) offSvg.toggleAttribute('hidden', !muted);
    }

    const stats = game.getStats();
    if (statBest) statBest.textContent = stats.best.toLocaleString('pt-BR');
    if (statCombo) statCombo.textContent = `x${stats.bestCombo}`;
    if (statLines) statLines.textContent = stats.totalLines.toLocaleString('pt-BR');
    if (statGames) statGames.textContent = stats.gamesPlayed.toLocaleString('pt-BR');
  };

  const openHelp = () => {
    if (!helpModal) return;
    disarmReset();
    syncTopbar();
    helpModal.removeAttribute('hidden');
    helpModal.setAttribute('aria-hidden', 'false');
    if (btnHelpOk) btnHelpOk.focus();
  };

  const closeHelp = () => {
    if (!helpModal) return;
    disarmReset();
    helpModal.setAttribute('hidden', '');
    helpModal.setAttribute('aria-hidden', 'true');
  };

  if (btnMute) {
    btnMute.addEventListener('click', () => {
      game.toggleMute();
      syncTopbar();
    });
  }

  if (btnRestart) {
    btnRestart.addEventListener('click', () => {
      game.audio.unlock();
      game.audio.playPickup();
      game.restart(true);
    });
  }

  if (btnHelp) {
    btnHelp.addEventListener('click', openHelp);
  }

  if (btnHelpClose) {
    btnHelpClose.addEventListener('click', closeHelp);
  }

  if (btnHelpOk) {
    btnHelpOk.addEventListener('click', closeHelp);
  }

  if (helpModal) {
    helpModal.addEventListener('click', (e) => {
      if (e.target === helpModal) closeHelp();
    });
  }

  if (btnResetData) {
    btnResetData.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        btnResetData.textContent = 'Confirmar Reset?';
        btnResetData.classList.add('is-confirm');
        resetConfirmTimer = setTimeout(disarmReset, 3500);
        return;
      }
      game.resetSavedStats();
      disarmReset();
      syncTopbar();
    });
  }

  gameEl.addEventListener('bb:statechange', syncTopbar);

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const modalOpen = helpModal && !helpModal.hasAttribute('hidden');

    if (e.key === 'Escape' && modalOpen) {
      e.preventDefault();
      closeHelp();
      return;
    }

    if (modalOpen) return;

    const lower = e.key.toLowerCase();
    if (lower === 'm') {
      e.preventDefault();
      game.toggleMute();
      syncTopbar();
    } else if (lower === 'r') {
      e.preventDefault();
      game.audio.unlock();
      game.audio.playPickup();
      game.restart(true);
    } else if ((e.key === 'Enter' || e.key === ' ') && game.inTitle) {
      e.preventDefault();
      game.startFromTitle();
    } else if ((e.key === 'Enter' || e.key === ' ') && game.gameOver) {
      e.preventDefault();
      game.audio.unlock();
      game.audio.playPickup();
      game.restart(true);
    }
  });

  syncTopbar();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initArcadeShell, { once: true });
  } else {
    initArcadeShell();
  }
}
