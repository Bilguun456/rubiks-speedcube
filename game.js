// SpeedCube Game Controller

// Default keybinds: move name -> key
const DEFAULT_KEYBINDS = {
  'R':  'r', 'L':  'l', 'U':  'u', 'D':  'd', 'F':  'f', 'B':  'b',
  'M':  'm', 'E':  'e', 'S':  's',
  'y':  'ArrowRight', "y'": 'ArrowLeft',
  'x':  'ArrowUp',   "x'": 'ArrowDown',
  'z':  'z',
  'wide': 'Control',
  'prime': 'Shift',
  'double': 'Alt',
};

const MOVE_KEYS = ['R','L','U','D','F','B','M','E','S','x',"x'",'y',"y'",'z'];

// States
const STATE_IDLE = 'idle';
const STATE_INSPECT = 'inspect';
const STATE_SOLVING = 'solving';
const STATE_DONE = 'done';
const STATE_SHOWCASE = 'showcase';
const STATE_CUSTOM = 'custom'; // custom scramble mode

class SpeedCubeGame {
  constructor() {
    this.cube = new RubiksCube();
    this.solveCube = null; // cube state at solve start
    this.scramble = [];
    this.solution = [];
    this.state = STATE_IDLE;
    this.timerStart = 0;
    this.timerValue = 0;
    this.timerInterval = null;
    this.keybinds = { ...DEFAULT_KEYBINDS };
    this.loadKeybinds();

    this.renderer = null;
    this.customScrambleMoves = [];

    // Inspection tilt tracking
    this.rotationHeld = {};
    this.tiltAngle = 0;

    // Showcase replay
    this.showcaseIndex = 0;
    this.showcaseInterval = null;
  }

  init() {
    const canvas = document.getElementById('cube-canvas');
    this.renderer = new CubeRenderer(canvas);
    this.renderer.setCube(this.cube);
    this.renderer.onAnimDone = () => this.onAnimationDone();

    this.setupUI();
    this.setupKeyboard();
    this.setupTabs();
    this.updateKeybindUI();

    this.setState(STATE_IDLE);
  }

  // ---- State machine ----
  setState(s) {
    this.state = s;
    const timerEl = document.getElementById('timer-display');
    const statusEl = document.getElementById('timer-status');
    const startBtn = document.getElementById('start-btn');
    const showcaseBtn = document.getElementById('showcase-btn');
    const solSection = document.getElementById('solution-section');

    timerEl.className = '';
    showcaseBtn.style.display = 'none';
    solSection.style.display = 'none';

    if (s === STATE_IDLE) {
      statusEl.textContent = 'Ready';
      startBtn.textContent = 'START / SPACE';
      startBtn.className = '';
      this.setTimerDisplay(0);
    } else if (s === STATE_INSPECT) {
      statusEl.textContent = 'Inspecting...';
      startBtn.textContent = 'CANCEL';
      startBtn.className = 'danger';
      timerEl.classList.add('inspecting');
      this.setTimerDisplay(0);
      this.renderer.setInspectTilt(0);
    } else if (s === STATE_SOLVING) {
      statusEl.textContent = 'Solving...';
      startBtn.textContent = 'GIVE UP';
      startBtn.className = 'danger';
      timerEl.classList.add('running');
    } else if (s === STATE_DONE) {
      statusEl.textContent = 'Solved!';
      startBtn.textContent = 'NEW SOLVE';
      startBtn.className = '';
      timerEl.classList.add('done');
      showcaseBtn.style.display = 'block';
      solSection.style.display = 'block';
    } else if (s === STATE_SHOWCASE) {
      statusEl.textContent = 'Replaying...';
      startBtn.textContent = 'STOP';
      startBtn.className = 'danger';
    }
  }

  // ---- Start button handler ----
  handleStart() {
    if (this.state === STATE_IDLE) {
      this.startSolve();
    } else if (this.state === STATE_INSPECT) {
      this.cancelSolve();
    } else if (this.state === STATE_SOLVING) {
      this.cancelSolve();
    } else if (this.state === STATE_DONE) {
      this.startSolve();
    } else if (this.state === STATE_SHOWCASE) {
      this.stopShowcase();
    } else if (this.state === STATE_CUSTOM) {
      this.startFromCustom();
    }
  }

  startSolve() {
    const tab = document.querySelector('.tab-btn.active')?.dataset.tab;
    if (tab === 'scramble') {
      // Will be handled by custom tab's own flow
      return;
    }
    this.cube.reset();
    this.cube.moveHistory = [];
    this.scramble = generateScramble(20);
    this.cube.applyMoves(this.scramble, false);
    this.renderer.setCube(this.cube);
    this.renderer.clearQueue();

    document.getElementById('scramble-display').textContent = this.scramble.join(' ');
    document.getElementById('solution-section').style.display = 'none';
    document.getElementById('showcase-btn').style.display = 'none';
    document.getElementById('move-indicator').textContent = '';

    this.solution = [];
    this.setState(STATE_INSPECT);
    this.renderer.setInspectTilt(0);
  }

  startTimer() {
    this.setState(STATE_SOLVING);
    this.solveCube = this.cube.clone();
    this.timerStart = performance.now();
    this.timerInterval = setInterval(() => {
      this.timerValue = (performance.now() - this.timerStart) / 1000;
      this.setTimerDisplay(this.timerValue);
    }, 10);
  }

  stopTimer() {
    clearInterval(this.timerInterval);
    this.timerValue = (performance.now() - this.timerStart) / 1000;
    this.setTimerDisplay(this.timerValue);
  }

  cancelSolve() {
    clearInterval(this.timerInterval);
    this.cube.reset();
    this.renderer.setCube(this.cube);
    this.renderer.clearQueue();
    document.getElementById('scramble-display').textContent = 'Press Start to generate scramble';
    document.getElementById('move-indicator').textContent = '';
    this.setState(STATE_IDLE);
    this.renderer.setInspectTilt(0);
  }

  onSolved() {
    this.stopTimer();
    this.setState(STATE_DONE);
    this.renderer.setInspectTilt(0);

    const solEl = document.getElementById('solution-display');
    const cntEl = document.getElementById('move-count');
    solEl.textContent = this.solution.join(' ');
    cntEl.textContent = `${this.solution.length} moves`;
    document.getElementById('move-indicator').textContent = '✓';
  }

  // ---- Moves ----
  executeMove(move) {
    if (this.state !== STATE_SOLVING && this.state !== STATE_INSPECT && this.state !== STATE_CUSTOM) return;

    if (this.state === STATE_INSPECT) {
      this.startTimer();
    }

    const before = this.cube.clone();
    this.cube.applyMove(move, true);
    const after = this.cube.clone();

    // Adapt animation speed based on move rate
    const duration = this.getMoveDuration();
    this.renderer.queueMove(move, before, after, duration);
    this.renderer.cube = this.cube;

    if (this.state === STATE_SOLVING) {
      this.solution.push(move);
      document.getElementById('move-indicator').textContent = move;

      if (this.cube.isSolved()) {
        // Wait a tiny bit for the last animation
        setTimeout(() => this.onSolved(), 200);
      }
    } else if (this.state === STATE_CUSTOM) {
      this.customScrambleMoves.push(move);
    }
  }

  lastMoveTimes = [];
  getMoveDuration() {
    const now = performance.now();
    this.lastMoveTimes.push(now);
    if (this.lastMoveTimes.length > 10) this.lastMoveTimes.shift();
    if (this.lastMoveTimes.length < 2) return 150;
    const avg = (this.lastMoveTimes[this.lastMoveTimes.length-1] - this.lastMoveTimes[0]) / (this.lastMoveTimes.length - 1);
    // Fast moves -> shorter animation (60ms min), slow -> longer (200ms max)
    return Math.max(60, Math.min(200, avg * 0.4));
  }

  setTimerDisplay(t) {
    const el = document.getElementById('timer-display');
    el.textContent = t.toFixed(3);
  }

  // ---- Showcase ----
  showSolution() {
    if (!this.solveCube) return;
    this.stopShowcase();
    this.setState(STATE_SHOWCASE);

    // Restore cube to pre-solve state
    this.cube = this.solveCube.clone();
    this.renderer.setCube(this.cube);
    this.renderer.clearQueue();
    this.showcaseIndex = 0;

    this.showcaseInterval = setInterval(() => {
      if (this.showcaseIndex >= this.solution.length) {
        clearInterval(this.showcaseInterval);
        this.setState(STATE_DONE);
        return;
      }
      const move = this.solution[this.showcaseIndex++];
      const before = this.cube.clone();
      this.cube.applyMove(move, false);
      const after = this.cube.clone();
      this.renderer.queueMove(move, before, after, 400);
      this.renderer.cube = this.cube;
    }, 500);
  }

  stopShowcase() {
    clearInterval(this.showcaseInterval);
    this.renderer.clearQueue();
  }

  // ---- Keyboard ----
  setupKeyboard() {
    const held = new Set();
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      const key = e.key;

      if (key === ' ') {
        e.preventDefault();
        this.handleStart();
        return;
      }

      if (held.has(key)) return; // prevent repeat
      held.add(key);

      // Inspection tilt: on rotation key press
      const isModifier = key === this.keybinds.prime || key === this.keybinds.wide || key === this.keybinds.double;

      // Check if this is a move key
      const move = this.resolveMoveKey(key, held);
      if (move) {
        e.preventDefault();
        this.executeMove(move);
        if (this.state === STATE_INSPECT) {
          this.renderer.setInspectTilt(1);
        }
      }
    });

    document.addEventListener('keyup', (e) => {
      held.delete(e.key);
      const rotKeys = [this.keybinds.x, this.keybinds["x'"], this.keybinds.y, this.keybinds["y'"], this.keybinds.z];
      if (rotKeys.includes(e.key)) {
        this.renderer.setInspectTilt(0);
      }
    });
  }

  resolveMoveKey(key, held) {
    const isWide = held.has(this.keybinds.wide);
    const isPrime = held.has(this.keybinds.prime);
    const isDouble = held.has(this.keybinds.double);

    // Find which move this key corresponds to (exact match first)
    let baseMoveKey = null;
    for (const mk of MOVE_KEYS) {
      const boundKey = this.keybinds[mk] || '';
      if (boundKey === key || boundKey.toLowerCase() === key.toLowerCase()) {
        baseMoveKey = mk;
        break;
      }
    }

    if (!baseMoveKey) return null;

    // Keys like "x'" and "y'" are already the full move name — don't add modifiers
    if (baseMoveKey.endsWith("'")) return baseMoveKey;

    const isRotation = ['x','y','z'].includes(baseMoveKey);
    const isSlice = ['M','E','S'].includes(baseMoveKey);

    let move = baseMoveKey;

    if (isWide && !isRotation && !isSlice) {
      move = baseMoveKey + 'w';
    }

    if (isDouble) {
      move = move + '2';
    } else if (isPrime) {
      move = move + "'";
    }

    return move;
  }

  // ---- UI Setup ----
  setupUI() {
    document.getElementById('start-btn').addEventListener('click', () => this.handleStart());

    document.getElementById('reset-btn').addEventListener('click', () => {
      if (this.state === STATE_IDLE || this.state === STATE_DONE) {
        this.cube.reset();
        this.renderer.setCube(this.cube);
        this.renderer.clearQueue();
        document.getElementById('scramble-display').textContent = 'Press Start to generate scramble';
        document.getElementById('solution-section').style.display = 'none';
        document.getElementById('showcase-btn').style.display = 'none';
        document.getElementById('move-indicator').textContent = '';
        this.setState(STATE_IDLE);
        this.setTimerDisplay(0);
      }
    });

    document.getElementById('showcase-btn').addEventListener('click', () => this.showSolution());

    // Custom scramble tab
    document.getElementById('apply-scramble-btn').addEventListener('click', () => {
      const input = document.getElementById('custom-scramble-input').value;
      const moves = parseScramble(input);
      if (moves.length === 0) return;

      this.cube.reset();
      this.cube.moveHistory = [];
      this.cube.applyMoves(moves, false);
      this.scramble = moves;
      this.renderer.setCube(this.cube);
      this.renderer.clearQueue();
      this.customScrambleMoves = [];
      document.getElementById('custom-scramble-preview').textContent = 'Scramble applied: ' + moves.join(' ');
    });

    document.getElementById('reset-keybinds-btn').addEventListener('click', () => {
      this.keybinds = { ...DEFAULT_KEYBINDS };
      this.saveKeybinds();
      this.updateKeybindUI();
    });
  }

  // ---- Custom tab start ----
  startFromCustom() {
    // Switch to solve tab visually, begin inspection
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.style.display = 'none');
    document.querySelector('[data-tab="solve"]').classList.add('active');
    document.getElementById('main').style.display = 'flex';

    document.getElementById('scramble-display').textContent = this.scramble.join(' ');
    this.solution = [];
    this.setState(STATE_INSPECT);
  }

  // ---- Tabs ----
  setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        document.getElementById('main').style.display = 'none';
        document.querySelectorAll('.tab-content').forEach(t => t.style.display = 'none');

        if (tab === 'solve') {
          document.getElementById('main').style.display = 'flex';
        } else if (tab === 'scramble') {
          document.getElementById('tab-scramble').style.display = 'block';
          // Show cube in custom tab by embedding the canvas
          this.state = STATE_CUSTOM;
          if (this.scramble.length === 0) {
            this.cube.reset();
            this.renderer.setCube(this.cube);
            this.customScrambleMoves = [];
          }
          // Change start button behavior
          document.getElementById('start-btn')?.setAttribute('data-custom', '1');
        } else if (tab === 'settings') {
          document.getElementById('tab-settings').style.display = 'block';
        }
      });
    });
  }

  // ---- Keybind UI ----
  updateKeybindUI() {
    const grid = document.getElementById('keybinds-grid');
    grid.innerHTML = '';

    const labels = {
      'R': 'R', 'L': 'L', 'U': 'U', 'D': 'D', 'F': 'F', 'B': 'B',
      'M': 'M (slice)', 'E': 'E (slice)', 'S': 'S (slice)',
      'y': 'y → (rot right)', "y'": "y' ← (rot left)",
      'x': 'x ↑ (tilt up)', "x'": "x' ↓ (tilt down)",
      'z': 'z (rot)', 'wide': 'Wide (hold)', 'prime': "Prime ' (hold)", 'double': '2 (hold)',
    };

    for (const [move, label] of Object.entries(labels)) {
      const row = document.createElement('div');
      row.className = 'keybind-row';

      const name = document.createElement('span');
      name.className = 'keybind-name';
      name.textContent = label;

      const key = document.createElement('span');
      key.className = 'keybind-key';
      key.textContent = this.formatKey(this.keybinds[move] || '?');
      key.title = 'Click to rebind';

      key.addEventListener('click', () => {
        if (key.classList.contains('listening')) return;
        key.classList.add('listening');
        key.textContent = '...';

        const onKey = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const k = e.key;
          // Don't allow Space (reserved for start)
          if (k === ' ') {
            key.classList.remove('listening');
            key.textContent = this.formatKey(this.keybinds[move]);
            document.removeEventListener('keydown', onKey, true);
            return;
          }
          this.keybinds[move] = k;
          this.saveKeybinds();
          key.classList.remove('listening');
          key.textContent = this.formatKey(k);
          document.removeEventListener('keydown', onKey, true);
        };
        document.addEventListener('keydown', onKey, true);
      });

      row.appendChild(name);
      row.appendChild(key);
      grid.appendChild(row);
    }
  }

  formatKey(k) {
    if (!k) return '?';
    if (k === 'ArrowRight') return '→';
    if (k === 'ArrowLeft') return '←';
    if (k === 'ArrowUp') return '↑';
    if (k === 'ArrowDown') return '↓';
    if (k === 'Control') return 'Ctrl';
    if (k === 'Shift') return 'Shift';
    if (k === 'Alt') return 'Alt';
    if (k.length === 1) return k.toUpperCase();
    return k;
  }

  loadKeybinds() {
    try {
      const saved = localStorage.getItem('speedcube_keybinds');
      if (saved) this.keybinds = { ...DEFAULT_KEYBINDS, ...JSON.parse(saved) };
    } catch (e) {}
  }

  saveKeybinds() {
    try {
      localStorage.setItem('speedcube_keybinds', JSON.stringify(this.keybinds));
    } catch (e) {}
  }

  onAnimationDone() {
    // Hook for post-animation callbacks if needed
  }
}

// Boot
const game = new SpeedCubeGame();
document.addEventListener('DOMContentLoaded', () => game.init());
