(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  // HUD & UI Elements
  const objectivePanel = document.getElementById("objective-panel");
  const hudLevelBadge = document.getElementById("hud-level-badge");
  const hudLevelName = document.getElementById("hud-level-name");
  const hudObjectiveText = document.getElementById("hud-objective-text");
  const hudPuzzlePill = document.getElementById("hud-puzzle-pill");
  const hudFragmentsPill = document.getElementById("hud-fragments-pill");
  const hudCrystalPill = document.getElementById("hud-crystal-pill");
  const hudPortalPill = document.getElementById("hud-portal-pill");
  const hudScorePill = document.getElementById("hud-score-pill");
  const interactionToast = document.getElementById("interaction-toast");
  const topRightControls = document.getElementById("top-right-controls");
  const soundToggleBtn = document.getElementById("sound-toggle-button");
  const pauseBtn = document.getElementById("pause-button");

  const contextPanel = document.getElementById("context-interact-panel");
  const contextMechName = document.getElementById("context-mech-name");
  const contextMechPitch = document.getElementById("context-mech-pitch");
  const ctxRotateLeft = document.getElementById("ctx-rotate-left");
  const ctxStrikeBtn = document.getElementById("ctx-strike-btn");
  const ctxRotateRight = document.getElementById("ctx-rotate-right");
  const ctxTiltLeft = document.getElementById("ctx-tilt-left");
  const ctxTiltRight = document.getElementById("ctx-tilt-right");
  const ctxConfirmBtn = document.getElementById("ctx-confirm-btn");

  const mobileJoystick = document.getElementById("mobile-joystick");
  const joystickBase = document.getElementById("joystick-base");
  const joystickKnob = document.getElementById("joystick-knob");
  const mobileActions = document.getElementById("mobile-actions");
  const mobileInteractBtn = document.getElementById("mobile-interact-btn");
  const mobileJumpBtn = document.getElementById("mobile-jump-btn");
  const mobileRunBtn = document.getElementById("mobile-run-btn");

  const titleScreen = document.getElementById("title-screen");
  const pauseScreen = document.getElementById("pause-screen");
  const completionScreen = document.getElementById("completion-screen");
  const startGameBtn = document.getElementById("start-game-btn");
  const resumeGameBtn = document.getElementById("resume-game-btn");
  const restartLevelBtn = document.getElementById("restart-level-btn");
  const nextLevelBtn = document.getElementById("next-level-btn");
  const replayLevelBtn = document.getElementById("replay-level-btn");
  const mainMenuBtn = document.getElementById("main-menu-btn");
  const completionTitle = document.getElementById("completion-title");
  const completionStats = document.getElementById("completion-stats");
  const savedProgressNote = document.getElementById("saved-progress-note");

  const STORAGE_KEY = "marimba_planisphere_adventure_save";
  const PITCHES = ["C", "D", "E", "F", "G", "A", "B"];
  const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  // Web Audio API Marimba Sound Engine
  const soundEngine = {
    ctx: null,
    masterGain: null,
    enabled: true,
    volume: 0.75,
    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.volume;
          this.masterGain.connect(this.ctx.destination);
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch((err) => console.warn("AudioContext resume failed:", err));
      }
      return this.ctx;
    },
    setVolume(v) {
      this.volume = Math.max(0, Math.min(1, v));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
      }
      try {
        localStorage.setItem("marimba_audio_prefs", JSON.stringify({ enabled: this.enabled, volume: this.volume }));
      } catch {}
    },
    playMarimba(pitch, octave = 4, volume = 0.25) {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const semi = SEMITONES[pitch] ?? 0;
      const freq = 440 * Math.pow(2, (semi - 9) / 12 + (octave - 4));

      const osc = ac.createOscillator();
      const overtone = ac.createOscillator();
      const gain = ac.createGain();
      const overGain = ac.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 4, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.9);

      overGain.gain.setValueAtTime(0.001, now);
      overGain.gain.exponentialRampToValueAtTime(volume * 0.25, now + 0.008);
      overGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(this.masterGain || ac.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 0.95);
      overtone.stop(now + 0.22);
    },
    playPortalChime() {
      ["C", "E", "G", "B"].forEach((p, idx) => {
        setTimeout(() => this.playMarimba(p, 5, 0.18), idx * 90);
      });
    },
    playDampenBuzz() {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(110, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain || ac.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    },
  };

  // 5 Progressive Levels
  const LEVELS = [
    {
      name: "Forgotten Amphitheater",
      objective: "Approach each golden marimba disc, rotate it to its target pitch, and enter the sky portal.",
      targets: ["C", "E", "G"],
      dampeners: 0,
      envForce: 0.05,
      platforms: [
        { x: 0.08, y: 0.78, w: 0.84, h: 0.04 },
        { x: 0.14, y: 0.60, w: 0.20, h: 0.03 },
        { x: 0.40, y: 0.48, w: 0.20, h: 0.03 },
        { x: 0.66, y: 0.60, w: 0.20, h: 0.03 },
      ],
      mechanisms: [
        { x: 0.24, y: 0.54, name: "Outer Disc", color: "#f5cf73", target: "C", targetDeg: 45, octave: 4 },
        { x: 0.50, y: 0.42, name: "Orbit Disc", color: "#8ce0d6", target: "E", targetDeg: 120, octave: 4 },
        { x: 0.76, y: 0.54, name: "Inner Disc", color: "#c8b4ff", target: "G", targetDeg: 225, octave: 5 },
      ],
      portal: { x: 0.86, y: 0.70 },
    },
    {
      name: "Resonance Chamber",
      objective: "Tune 4 marimba discs while avoiding the orbiting acoustic dampener.",
      targets: ["D", "F", "A", "C"],
      dampeners: 1,
      envForce: 0.12,
      platforms: [
        { x: 0.06, y: 0.80, w: 0.88, h: 0.04 },
        { x: 0.12, y: 0.62, w: 0.18, h: 0.03 },
        { x: 0.36, y: 0.50, w: 0.22, h: 0.03 },
        { x: 0.64, y: 0.42, w: 0.20, h: 0.03 },
        { x: 0.72, y: 0.64, w: 0.18, h: 0.03 },
      ],
      mechanisms: [
        { x: 0.21, y: 0.56, name: "Disc I · Solar", color: "#f5cf73", target: "D", octave: 4 },
        { x: 0.47, y: 0.44, name: "Disc II · Lunar", color: "#8ce0d6", target: "F", octave: 4 },
        { x: 0.74, y: 0.36, name: "Disc III · Celestial", color: "#c8b4ff", target: "A", octave: 5 },
        { x: 0.81, y: 0.58, name: "Disc IV · Harmonic", color: "#9effd8", target: "C", octave: 5 },
      ],
      portal: { x: 0.88, y: 0.72 },
    },
    {
      name: "The Shattered Observatory",
      objective: "Explore the Shattered Observatory and reach the Ancient Telescope.",
      targets: ["C", "E", "G", "B", "D"],
      dampeners: 2,
      envForce: 0.20,
      platforms: [
        { x: 0.05, y: 0.80, w: 0.18, h: 0.04 },
        { x: 0.25, y: 0.70, w: 0.14, h: 0.03 },
        { x: 0.42, y: 0.58, w: 0.16, h: 0.03 },
        { x: 0.60, y: 0.46, w: 0.14, h: 0.03 },
        { x: 0.76, y: 0.58, w: 0.16, h: 0.03 },
        { x: 0.84, y: 0.76, w: 0.14, h: 0.04 },
      ],
      mechanisms: [
        { x: 0.14, y: 0.74, name: "Observatory Disc", color: "#8ce0d6", target: "C", octave: 4 },
        { x: 0.32, y: 0.64, name: "Bridge Disc", color: "#c8b4ff", target: "E", octave: 4 },
        { x: 0.50, y: 0.52, name: "Garden Disc", color: "#9effd8", target: "G", octave: 5 },
        { x: 0.67, y: 0.40, name: "Ring Disc", color: "#f5cf73", target: "B", octave: 5 },
        { x: 0.84, y: 0.52, name: "Telescope Disc", color: "#a4e0ff", target: "D", octave: 5 },
      ],
      portal: { x: 0.90, y: 0.70 },
    },
    {
      name: "The Symphony Temple",
      objective: "Restore the forgotten melodies and awaken the Symphony Temple.",
      targets: ["C", "D", "E", "G", "A", "B"],
      dampeners: 3,
      envForce: 0.28,
      platforms: [
        { x: 0.05, y: 0.82, w: 0.90, h: 0.04, type: "static" },
        { x: 0.08, y: 0.64, w: 0.15, h: 0.03, type: "cyan_note", note: "C" },
        { x: 0.26, y: 0.50, w: 0.15, h: 0.03, type: "golden_rhythm", note: "E" },
        { x: 0.44, y: 0.38, w: 0.15, h: 0.03, type: "purple_echo", note: "G" },
        { x: 0.62, y: 0.50, w: 0.15, h: 0.03, type: "horizontal", note: "A" },
        { x: 0.78, y: 0.64, w: 0.15, h: 0.03, type: "cyan_note", note: "B" },
      ],
      mechanisms: [
        { x: 0.15, y: 0.58, target: "C", octave: 4 },
        { x: 0.33, y: 0.44, target: "D", octave: 4 },
        { x: 0.51, y: 0.32, target: "E", octave: 5 },
        { x: 0.69, y: 0.44, target: "G", octave: 5 },
        { x: 0.85, y: 0.58, target: "A", octave: 5 },
        { x: 0.50, y: 0.74, target: "B", octave: 6 },
      ],
      portal: { x: 0.88, y: 0.74 },
    },
    {
      name: "Grand Celestial Finale",
      objective: "Master all 7 marimba mechanisms, balance the crystal, and awaken the Grand Sky Portal.",
      targets: ["C", "D", "E", "F", "G", "A", "B"],
      dampeners: 3,
      envForce: 0.35,
      platforms: [
        { x: 0.05, y: 0.82, w: 0.90, h: 0.04 },
        { x: 0.08, y: 0.66, w: 0.14, h: 0.03 },
        { x: 0.24, y: 0.54, w: 0.14, h: 0.03 },
        { x: 0.42, y: 0.40, w: 0.16, h: 0.03 },
        { x: 0.60, y: 0.54, w: 0.14, h: 0.03 },
        { x: 0.76, y: 0.66, w: 0.14, h: 0.03 },
      ],
      mechanisms: [
        { x: 0.15, y: 0.60, target: "C", octave: 4 },
        { x: 0.31, y: 0.48, target: "D", octave: 4 },
        { x: 0.50, y: 0.34, target: "E", octave: 5 },
        { x: 0.67, y: 0.48, target: "F", octave: 5 },
        { x: 0.83, y: 0.60, target: "G", octave: 5 },
        { x: 0.34, y: 0.74, target: "A", octave: 6 },
        { x: 0.66, y: 0.74, target: "B", octave: 6 },
      ],
      portal: { x: 0.50, y: 0.72 },
    },
  ];

  // Game State
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let gameMode = "title"; // title | playing | paused | complete
  let currentLevelIdx = 0;
  let score = 0;
  let nearbyMechIdx = -1;
  let interactingMechIdx = -1;
  let portalUnlocked = false;
  let portalPulse = 0;

  const keys = { left: false, right: false, jump: false, run: false };
  let joystickInputX = 0;

  const camera = {
    x: 0,
    y: 0,
    worldScale: 1.28, // 28% wider explorable amphitheater
  };

  const player = {
    x: 0.15,
    y: 0.68,
    vx: 0,
    vy: 0,
    w: 24,
    h: 36,
    onGround: false,
    wasOnGround: false,
    facing: 1,
    animState: "idle",
    animTime: 0,
    landTimer: 0,
    interactTimer: 0,
    blinkTimer: 2.5,
    invulnTimer: 0,
    hp: 3,
  };

  const crystalBeam = {
    angle: 0,
    angVel: 0,
    pos: 0,
    vel: 0,
    tiltInput: 0,
    cwLeft: -0.5,
    cwRight: 0.5,
    stage: 1,
    stageTimer: 0,
    stability: 100,
  };

  let mechanisms = [];
  let dampeners = [];
  let crystalFragments = [];
  let ampGears = [];
  let levelTraps = [];
  let checkpoints = [];
  let activeCheckpoint = { x: 0.12, y: 0.68 };
  const silentConductor = {
    active: false,
    x: 0.50,
    y: 0.26,
    health: 100,
    defeated: false,
    phase: "SONIC PULSE",
    waveTimer: 2.2,
    rhythmPhase: 0,
    flashTimer: 0,
    waves: [],
    shields: [],
  };
  let gravityMode = "NORMAL"; // NORMAL | LOW | REVERSE
  let gravityCrystals = [];
  const asterionBoss = {
    active: false,
    x: 0.50,
    y: 0.24,
    health: 100,
    defeated: false,
    coreExposed: false,
    counterSeq: ["D", "F", "A", "D", "F", "A"],
    counterStep: 0,
    attackTimer: 2.2,
    projectiles: [],
  };
  const planetaryGuardians = {
    active: false,
    cosmicEnergy: 0,
    awakened: false,
    chambers: [],
  };
  const melodiaBoss = {
    active: false,
    x: 0.50,
    y: 0.22,
    health: 100,
    defeated: false,
    coreExposed: false,
    counterSeq: ["C", "E", "G", "B", "D", "F", "A"],
    counterStep: 0,
    attackTimer: 2.5,
    projectiles: [],
  };
  const giantMarimba = {
    active: false,
    layer: 0, // 0: Melody, 1: Harmony, 2: Grand Symphony, 3: Complete
    step: 0,
    sequences: [
      ["C", "E", "G", "B"],
      ["D", "F", "A", "C"],
      ["C", "E", "G", "B", "D", "F", "A", "C"],
    ],
    barFlashes: [0, 0, 0, 0, 0, 0, 0],
  };
  const rhythmEngine = {
    bpm: 100,
    lastBeatMs: 0,
    beatIndex: 0,
    lastGrade: "",
    flashTimer: 0,
    melody: ["C", "E", "G", "A", "C"],
    melodyStep: 0,
    melodyDone: false,
  };
  const astraeusBoss = {
    active: false,
    x: 0.50,
    y: 0.24,
    health: 100,
    defeated: false,
    coreExposed: false,
    counterSeq: ["D", "F", "A"],
    counterStep: 0,
    attackTimer: 2.4,
    projectiles: [],
  };
  const celestialCore = {
    active: false,
    x: 0.50,
    y: 0.28,
    stability: 0,
    restored: false,
    stations: [],
  };
  const ancientTelescope = {
    active: false,
    interacting: false,
    x: 0.80,
    y: 0.50,
    selectedRing: 0,
    solved: false,
    beamAlpha: 0,
    rings: [
      { name: "Solar Ring", color: "#f5cf73", angle: 0, targetDeg: 90 },
      { name: "Lunar Ring", color: "#8ce0d6", angle: 0.8, targetDeg: 180 },
      { name: "Astral Ring", color: "#c8b4ff", angle: 1.6, targetDeg: 270 },
    ],
  };
  const resonanceWaves = [];
  let toastTimer = 0;
  let levelStartTime = 0;
  let musicalAttempts = 0;
  let musicalHits = 0;
  const sequenceState = {
    target: ["D", "F", "A", "C"],
    step: 0,
    completed: false,
  };
  const stars = Array.from({ length: 240 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.3 + 0.4,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * 1.4 + 0.4,
    depth: Math.random() * 0.25 + 0.05,
  }));
  const particles = [];

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { unlockedLevel: 0, highScore: 0 };
    } catch {
      return { unlockedLevel: 0, highScore: 0 };
    }
  }

  function writeSave(lvl, pts) {
    try {
      const prev = loadSave();
      const next = {
        unlockedLevel: Math.max(prev.unlockedLevel || 0, lvl),
        highScore: Math.max(prev.highScore || 0, pts),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  function initLevel(idx) {
    currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const lvl = LEVELS[currentLevelIdx];

    player.x = 0.12;
    player.y = 0.68;
    player.vx = 0;
    player.vy = 0;
    player.onGround = false;
    player.hp = 3;

    crystalBeam.angle = 0.05;
    crystalBeam.angVel = 0;
    crystalBeam.pos = 0.12;
    crystalBeam.vel = 0;
    crystalBeam.cwLeft = -0.5;
    crystalBeam.cwRight = 0.5;
    crystalBeam.stage = 1;
    crystalBeam.stageTimer = 0;
    crystalBeam.stability = 100;

    mechanisms = lvl.mechanisms.map((m, i) => ({
      ...m,
      id: i,
      pitchIdx: (i * 2 + 1) % PITCHES.length,
      rotation: ((i * 2 + 1) / PITCHES.length) * Math.PI * 2,
      pulse: 0,
      dampened: 0,
    }));

    dampeners = Array.from({ length: lvl.dampeners }, (_, i) => ({
      x: 0.25 + i * 0.22,
      y: 0.45 + (i % 2) * 0.16,
      vx: (i % 2 === 0 ? 1 : -1) * (0.09 + currentLevelIdx * 0.02),
      radius: 26,
      phase: i * 1.7,
    }));

    crystalFragments = currentLevelIdx === 2
      ? [
          { x: 0.10, y: 0.72, collected: false, phase: 0.2 },
          { x: 0.18, y: 0.72, collected: false, phase: 0.7 },
          { x: 0.27, y: 0.62, collected: false, phase: 1.2 },
          { x: 0.35, y: 0.62, collected: false, phase: 1.7 },
          { x: 0.45, y: 0.50, collected: false, phase: 2.2 },
          { x: 0.53, y: 0.50, collected: false, phase: 2.7 },
          { x: 0.62, y: 0.38, collected: false, phase: 3.2 },
          { x: 0.70, y: 0.38, collected: false, phase: 3.7 },
          { x: 0.79, y: 0.50, collected: false, phase: 4.2 },
          { x: 0.87, y: 0.50, collected: false, phase: 4.7 },
          { x: 0.86, y: 0.68, collected: false, phase: 5.2 },
          { x: 0.92, y: 0.68, collected: false, phase: 5.7 },
        ]
      : [
          { x: 0.20, y: 0.50, collected: false, phase: 0.3 },
          { x: 0.44, y: 0.38, collected: false, phase: 1.4 },
          { x: 0.68, y: 0.46, collected: false, phase: 2.5 },
          { x: 0.52, y: 0.68, collected: false, phase: 3.6 },
        ];

    ampGears = [
      { x: 0.12, y: 0.34, r: 34, teeth: 10, speed: 0.45, glow: 0 },
      { x: 0.88, y: 0.32, r: 38, teeth: 12, speed: -0.38, glow: 0 },
      { x: 0.32, y: 0.72, r: 24, teeth: 8, speed: 0.6, glow: 0 },
      { x: 0.70, y: 0.72, r: 26, teeth: 9, speed: -0.55, glow: 0 },
    ];

    activeCheckpoint = { x: 0.12, y: 0.68 };
    checkpoints = currentLevelIdx >= 1
      ? [
          { x: 0.12, y: 0.74, active: true },
          { x: 0.48, y: 0.44, active: false },
          { x: 0.84, y: 0.66, active: false },
        ]
      : [];

    levelTraps = currentLevelIdx >= 1
      ? [
          { type: "spikes", x: 0.30, y: 0.79, w: 0.06, cycle: 3.2, phase: 0.2, state: "dormant" },
          { type: "hammer", x: 0.54, y: 0.26, len: 0.18, speed: 1.8, angle: 0 },
          { type: "barrier", x: 0.68, y: 0.52, h: 0.14, cycle: 3.6, phase: 1.1, state: "dormant" },
        ]
      : [];

    silentConductor.active = currentLevelIdx === 1;
    silentConductor.health = 100;
    silentConductor.defeated = false;
    silentConductor.phase = "SONIC PULSE";
    silentConductor.waveTimer = 2.0;
    silentConductor.waves = [];
    silentConductor.shields = [
      { seq: ["D", "F"], step: 0, hp: 100, broken: false },
      { seq: ["A", "C"], step: 0, hp: 100, broken: false },
      { seq: ["D", "F", "A", "C"], step: 0, hp: 100, broken: false },
    ];

    ancientTelescope.active = currentLevelIdx === 2;
    ancientTelescope.interacting = false;
    ancientTelescope.selectedRing = 0;
    ancientTelescope.solved = false;
    ancientTelescope.beamAlpha = 0;
    ancientTelescope.rings[0].angle = 0.2;
    ancientTelescope.rings[1].angle = 1.1;
    ancientTelescope.rings[2].angle = 2.0;

    gravityMode = "NORMAL";
    gravityCrystals = currentLevelIdx === 2
      ? [
          { x: 0.28, y: 0.62, type: "LOW", color: "#f5cf73", active: false },
          { x: 0.52, y: 0.50, type: "REVERSE", color: "#8ce0d6", active: false },
          { x: 0.72, y: 0.38, type: "STABILIZE", color: "#c8b4ff", active: false },
        ]
      : [];

    celestialCore.active = currentLevelIdx === 2;
    celestialCore.stability = 0;
    celestialCore.restored = false;
    astraeusBoss.active = currentLevelIdx === 2;
    astraeusBoss.health = 100;
    astraeusBoss.defeated = false;
    astraeusBoss.coreExposed = false;
    astraeusBoss.counterStep = 0;
    astraeusBoss.attackTimer = 2.4;
    astraeusBoss.projectiles = [];

    rhythmEngine.lastBeatMs = performance.now();
    rhythmEngine.beatIndex = 0;
    rhythmEngine.lastGrade = "";
    rhythmEngine.flashTimer = 0;
    rhythmEngine.melodyStep = 0;
    rhythmEngine.melodyDone = false;

    giantMarimba.active = currentLevelIdx === 3;
    giantMarimba.layer = 0;
    giantMarimba.step = 0;
    giantMarimba.barFlashes = [0, 0, 0, 0, 0, 0, 0];

    melodiaBoss.active = currentLevelIdx === 3;
    melodiaBoss.health = 100;
    melodiaBoss.defeated = false;
    melodiaBoss.coreExposed = false;
    melodiaBoss.counterStep = 0;
    melodiaBoss.attackTimer = 2.5;
    melodiaBoss.projectiles = [];

    asterionBoss.active = currentLevelIdx === 4;
    asterionBoss.health = 100;
    asterionBoss.defeated = false;
    asterionBoss.coreExposed = false;
    asterionBoss.counterStep = 0;
    asterionBoss.attackTimer = 2.2;
    asterionBoss.projectiles = [];

    planetaryGuardians.active = currentLevelIdx === 4;
    planetaryGuardians.cosmicEnergy = 0;
    planetaryGuardians.awakened = false;
    planetaryGuardians.chambers = currentLevelIdx === 4
      ? [
          { id: "solar", name: "Solar Guardian", x: 0.22, y: 0.68, color: "#f5cf73", progress: 0, solved: false },
          { id: "lunar", name: "Lunar Guardian", x: 0.50, y: 0.54, color: "#8ce0d6", progress: 0, solved: false },
          { id: "astral", name: "Astral Guardian", x: 0.78, y: 0.68, color: "#c8b4ff", progress: 0, solved: false },
        ]
      : [];
    celestialCore.stations = currentLevelIdx === 2
      ? [
          { id: "solar", name: "Solar Station", x: 0.22, y: 0.72, color: "#f5cf73", progress: 0, restored: false },
          { id: "lunar", name: "Lunar Station", x: 0.50, y: 0.60, color: "#8ce0d6", progress: 0, restored: false },
          { id: "astral", name: "Astral Station", x: 0.78, y: 0.72, color: "#c8b4ff", progress: 0, restored: false },
        ]
      : [];

    lvl.platforms.forEach((p, idx) => {
      p.baseX = p.x;
      p.baseY = p.y;
      p.fallTimer = 0;
      p.respawnTimer = 0;
      if (currentLevelIdx >= 1 && idx === 1) p.type = "horizontal";
      else if (currentLevelIdx >= 1 && idx === 2) p.type = "vertical";
      else if (currentLevelIdx >= 1 && idx === 3) p.type = "falling";
      else p.type = p.type || "static";
    });

    portalUnlocked = false;
    nearbyMechIdx = -1;
    interactingMechIdx = -1;
    levelStartTime = performance.now();
    musicalAttempts = 0;
    musicalHits = 0;
    sequenceState.step = 0;
    sequenceState.completed = false;
    hudLevelBadge.textContent = `LEVEL ${currentLevelIdx + 1}`;
    hudLevelName.textContent = lvl.name;
    hudObjectiveText.textContent = lvl.objective;
    updateHud();
  }

  function showToast(msg) {
    if (!interactionToast) return;
    interactionToast.textContent = msg;
    interactionToast.hidden = false;
    toastTimer = 2.0;
  }

  function platCurrentY(plat, idx, sec) {
    if (idx === 0) return plat.y;
    return plat.y + Math.sin(sec * 1.3 + idx * 1.4) * 0.009;
  }

  function emitBurst(nx, ny, color) {
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2;
      const spd = 40 + Math.random() * 90;
      particles.push({
        x: nx * viewW,
        y: ny * viewH,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.6,
        maxLife: 0.6,
        color,
      });
    }
  }

  function rotateMechanism(idx, dir) {
    const m = mechanisms[idx];
    if (!m) return;
    if (m.dampened > 0) {
      soundEngine.playDampenBuzz();
      return;
    }
    m.pitchIdx = (m.pitchIdx + dir + PITCHES.length) % PITCHES.length;
    m.rotation += dir * ((Math.PI * 2) / PITCHES.length);
    m.pulse = 1;
    const pitch = PITCHES[m.pitchIdx];
    soundEngine.playMarimba(pitch, m.octave, 0.25);
    musicalAttempts += 1;
    if (pitch === m.target) {
      musicalHits += 1;
      score += 50;
      crystalBeam.pos *= 0.45;
      crystalBeam.vel = 0;
      emitBurst(m.x, m.y, m.color || "#8ce0d6");
      resonanceWaves.push({ x: m.x, y: m.y, r: 18, alpha: 0.9, color: m.color || "#8ce0d6" });
      showToast(`✦ ${m.name || "Disc"} tuned to ${pitch}!`);
    } else {
      crystalBeam.vel += dir * 0.18;
    }
    updateHud();
  }

  function strikeMechanism(idx) {
    const m = mechanisms[idx];
    if (!m) return;
    if (m.dampened > 0) {
      soundEngine.playDampenBuzz();
      return;
    }
    m.pulse = 1;
    const pitch = PITCHES[m.pitchIdx];
    soundEngine.playMarimba(pitch, m.octave, 0.3);
    emitBurst(m.x, m.y, m.color || "#f5cf73");
    resonanceWaves.push({ x: m.x, y: m.y, r: 16, alpha: 0.85, color: m.color || "#8ce0d6" });
    if (currentLevelIdx >= 1 && !sequenceState.completed) {
      if (pitch === sequenceState.target[sequenceState.step]) {
        sequenceState.step += 1;
        if (sequenceState.step >= sequenceState.target.length) {
          sequenceState.completed = true;
          score += 200;
          soundEngine.playPortalChime();
          showToast("✦ 4-Note Resonance Sequence Complete (+200)");
        }
      } else {
        sequenceState.step = 0;
      }
    }

    // Boss Musical Counterattack & Rhythm Timing
    if (silentConductor.active && !silentConductor.defeated) {
      const activeShield = silentConductor.shields.find((s) => !s.broken);
      if (activeShield && pitch === activeShield.seq[activeShield.step]) {
        const timingErr = Math.abs(silentConductor.rhythmPhase - 0.5);
        const grade = timingErr < 0.18 ? "PERFECT" : timingErr < 0.34 ? "GOOD" : "MISS";
        if (grade !== "MISS") {
          activeShield.step += 1;
          const dmg = grade === "PERFECT" ? 35 : 22;
          activeShield.hp = Math.max(0, activeShield.hp - dmg);
          silentConductor.health = Math.max(0, silentConductor.health - (grade === "PERFECT" ? 14 : 9));
          silentConductor.flashTimer = 0.25;
          crystalBeam.pos *= 0.65;
          showToast(`✦ ${grade} Counterattack!`);
          if (activeShield.step >= activeShield.seq.length) {
            activeShield.broken = true;
            silentConductor.health = Math.max(0, silentConductor.health - 20);
            score += 250;
            soundEngine.playPortalChime();
            showToast("✦ Boss Shield Shattered (+250)!");
          }
          if (silentConductor.health <= 0) {
            silentConductor.defeated = true;
            silentConductor.waves = [];
            score += 500;
            soundEngine.playPortalChime();
            resonanceWaves.push({ x: silentConductor.x, y: silentConductor.y, r: 24, alpha: 1, color: "#9effd8" });
            showToast("✦ THE SILENT CONDUCTOR DEFEATED (+500)!");
          }
        }
      }
    }

    // Astraeus Musical Counterattack (Level 3: D -> F -> A)
    if (astraeusBoss.active && !astraeusBoss.defeated) {
      if (pitch === astraeusBoss.counterSeq[astraeusBoss.counterStep]) {
        astraeusBoss.counterStep += 1;
        soundEngine.playMarimba(pitch, 5, 0.28);
        if (astraeusBoss.counterStep >= astraeusBoss.counterSeq.length) {
          astraeusBoss.coreExposed = true;
          astraeusBoss.counterStep = 0;
          astraeusBoss.health = Math.max(0, astraeusBoss.health - 34);
          score += 200;
          emitBurst(astraeusBoss.x, astraeusBoss.y, "#f5cf73");
          showToast(
            astraeusBoss.health <= 0
              ? "✦ THE CELESTIAL GUARDIAN HAS FALLEN (+600)!"
              : "✦ THE GUARDIAN CORE IS EXPOSED! (-34% HP)",
          );
          if (astraeusBoss.health <= 0) {
            astraeusBoss.defeated = true;
            astraeusBoss.projectiles = [];

    rhythmEngine.lastBeatMs = performance.now();
    rhythmEngine.beatIndex = 0;
    rhythmEngine.lastGrade = "";
    rhythmEngine.flashTimer = 0;
    rhythmEngine.melodyStep = 0;
    rhythmEngine.melodyDone = false;

    giantMarimba.active = currentLevelIdx === 3;
    giantMarimba.layer = 0;
    giantMarimba.step = 0;
    giantMarimba.barFlashes = [0, 0, 0, 0, 0, 0, 0];

    melodiaBoss.active = currentLevelIdx === 3;
    melodiaBoss.health = 100;
    melodiaBoss.defeated = false;
    melodiaBoss.coreExposed = false;
    melodiaBoss.counterStep = 0;
    melodiaBoss.attackTimer = 2.5;
    melodiaBoss.projectiles = [];

    asterionBoss.active = currentLevelIdx === 4;
    asterionBoss.health = 100;
    asterionBoss.defeated = false;
    asterionBoss.coreExposed = false;
    asterionBoss.counterStep = 0;
    asterionBoss.attackTimer = 2.2;
    asterionBoss.projectiles = [];

    planetaryGuardians.active = currentLevelIdx === 4;
    planetaryGuardians.cosmicEnergy = 0;
    planetaryGuardians.awakened = false;
    planetaryGuardians.chambers = currentLevelIdx === 4
      ? [
          { id: "solar", name: "Solar Guardian", x: 0.22, y: 0.68, color: "#f5cf73", progress: 0, solved: false },
          { id: "lunar", name: "Lunar Guardian", x: 0.50, y: 0.54, color: "#8ce0d6", progress: 0, solved: false },
          { id: "astral", name: "Astral Guardian", x: 0.78, y: 0.68, color: "#c8b4ff", progress: 0, solved: false },
        ]
      : [];
            score += 400;
            soundEngine.playPortalChime();
          }
        }
      } else {
        astraeusBoss.counterStep = 0;
      }
    }

    // Rhythm Engine Beat Timing & Forgotten Melody (Level 4)
    if (currentLevelIdx === 3) {
      const beatMs = 60000 / rhythmEngine.bpm;
      const nowMs = performance.now();
      const sinceBeat = (nowMs - rhythmEngine.lastBeatMs) % beatMs;
      const errMs = Math.min(sinceBeat, beatMs - sinceBeat);
      rhythmEngine.lastGrade = errMs <= 100 ? "PERFECT" : errMs <= 220 ? "GOOD" : "MISS";
      rhythmEngine.flashTimer = 0.45;
      if (!rhythmEngine.melodyDone) {
        if (pitch === rhythmEngine.melody[rhythmEngine.melodyStep]) {
          rhythmEngine.melodyStep += 1;
          if (rhythmEngine.melodyStep >= rhythmEngine.melody.length) {
            rhythmEngine.melodyDone = true;
            score += 300;
            soundEngine.playPortalChime();
            hudObjectiveText.textContent = "DISCOVER THE HIDDEN SYMPHONY CHAMBER.";
            showToast("✦ THE FORGOTTEN MELODY COMPLETE (+300)!");
          }
        } else {
          rhythmEngine.melodyStep = 0;
        }
      }
    }
  }

  function updateHud() {
    const solvedCount = mechanisms.filter((m) => PITCHES[m.pitchIdx] === m.target).length;
    hudPuzzlePill.textContent = `PUZZLE ${solvedCount}/${mechanisms.length}`;
    if (hudFragmentsPill) {
      const colCount = crystalFragments.filter((f) => f.collected).length;
      hudFragmentsPill.textContent = `SHARDS ${colCount}/${crystalFragments.length}`;
    }
    hudCrystalPill.textContent = `CRYSTAL ${Math.round(crystalBeam.stability)}%`;
    hudCrystalPill.classList.toggle("is-warning", crystalBeam.stability < 45);
    if (hudPortalPill) {
      hudPortalPill.textContent = portalUnlocked ? "PORTAL OPEN" : "PORTAL LOCKED";
      hudPortalPill.classList.toggle("is-warning", !portalUnlocked);
    }
    hudScorePill.textContent = `SCORE ${score}`;

    const activeIdx = interactingMechIdx >= 0 ? interactingMechIdx : nearbyMechIdx;
    if (activeIdx >= 0 && mechanisms[activeIdx]) {
      const m = mechanisms[activeIdx];
      contextPanel.hidden = false;
      const deg = Math.round(((m.rotation * 180) / Math.PI % 360 + 360) % 360);
      contextMechName.textContent = `${m.name || `Disc ${activeIdx + 1}`} · ${deg}° (Target: ${m.target})`;
      contextMechPitch.textContent = PITCHES[m.pitchIdx];
    } else {
      contextPanel.hidden = true;
    }
  }

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function update(dt, nowSec) {
    if (gameMode !== "playing") return;
    const lvl = LEVELS[currentLevelIdx];

    // 1. Player Movement & Platform Collisions (locked while tuning a disc or telescope)
    const rawMove =
      interactingMechIdx >= 0 || ancientTelescope.interacting
        ? 0
        : (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + joystickInputX;
    if (ancientTelescope.interacting) {
      const rotInput = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (rotInput !== 0) {
        ancientTelescope.rings[ancientTelescope.selectedRing].angle += rotInput * dt * 1.8;
      }
      const allRingsAligned = ancientTelescope.rings.every((ring) => {
        const deg = ((ring.angle * 180) / Math.PI % 360 + 360) % 360;
        const diff = Math.min(Math.abs(deg - ring.targetDeg), 360 - Math.abs(deg - ring.targetDeg));
        return diff <= 14;
      });
      if (allRingsAligned && !ancientTelescope.solved) {
        ancientTelescope.solved = true;
        ancientTelescope.beamAlpha = 1;
        ancientTelescope.interacting = false;
        score += 300;
        soundEngine.playPortalChime();
        hudObjectiveText.textContent = "FOLLOW THE LOST CONSTELLATION.";
        showToast("✦ THE LOST CONSTELLATION HAS AWAKENED (+300)!");
      }
    }
    const clampedMove = Math.max(-1, Math.min(1, rawMove));
    const maxSpeed = keys.run ? 0.40 : 0.27;
    const targetVx = clampedMove * maxSpeed;
    const accel = player.onGround ? 10 : 6.5;
    player.vx += (targetVx - player.vx) * Math.min(1, accel * dt);
    if (Math.abs(clampedMove) > 0.05) player.facing = Math.sign(clampedMove);

    if (interactingMechIdx >= 0) {
      const rotInput = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (rotInput !== 0) {
        mechanisms[interactingMechIdx].rotation += rotInput * dt * 2.2;
      }
    }

    if (keys.jump && player.onGround && interactingMechIdx < 0 && !ancientTelescope.interacting) {
      player.vy = gravityMode === "REVERSE" ? 0.50 : gravityMode === "LOW" ? -0.52 : -0.58;
      player.onGround = false;
    player.hp = 3;
      emitBurst(player.x, player.y + 0.02, "#f5cf73");
    }

    const gravAccel = gravityMode === "REVERSE" ? -1.15 : gravityMode === "LOW" ? 0.72 : 1.38;
    player.vy += gravAccel * dt; // gravity
    const prevY = player.y;
    player.wasOnGround = player.onGround;
    player.x = Math.max(0.03, Math.min(0.97, player.x + player.vx * dt));
    player.y += player.vy * dt;
    player.onGround = false;
    player.hp = 3;

    const footOffset = (player.h * 0.5) / viewH;
    lvl.platforms.forEach((plat, pIdx) => {
      if (plat.respawnTimer > 0) return;
      const py = platCurrentY(plat, pIdx, nowSec);
      const px = plat.type === "horizontal" ? plat.baseX + Math.sin(nowSec * 1.1) * 0.06 : plat.x;
      plat.x = px;
      const withinX = player.x >= px && player.x <= px + plat.w;
      const wasAbove = prevY + footOffset <= py + 0.015;
      const nowBelow = player.y + footOffset >= py;
      if (withinX && wasAbove && nowBelow && player.vy >= 0) {
        player.y = py - footOffset;
        player.vy = 0;
        player.onGround = true;
        if (!player.wasOnGround && plat.note) {
          soundEngine.playMarimba(plat.note, 5, 0.2);
          emitBurst(player.x, py, "#8ce0d6");
          if (plat.type === "purple_echo") {
            setTimeout(() => soundEngine.playMarimba(plat.note, 6, 0.14), 220);
          }
        }
        if (plat.type === "falling" && plat.fallTimer === 0) {
          plat.fallTimer = 0.65;
        }
      }
    });

    // Update falling platforms
    lvl.platforms.forEach((plat) => {
      if (plat.fallTimer > 0) {
        plat.fallTimer -= dt;
        if (plat.fallTimer <= 0) {
          plat.fallTimer = 0;
          plat.respawnTimer = 2.8;
        }
      } else if (plat.respawnTimer > 0) {
        plat.respawnTimer = Math.max(0, plat.respawnTimer - dt);
      }
    });

    // Checkpoints & Respawn
    checkpoints.forEach((cp) => {
      if (!cp.active && Math.hypot(player.x - cp.x, player.y - cp.y) < 0.06) {
        cp.active = true;
        activeCheckpoint = { x: cp.x, y: cp.y - 0.04 };
        emitBurst(cp.x, cp.y, "#9effd8");
        showToast("✦ Checkpoint Saved");
      }
    });

    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);

    // Timed Mechanical Traps
    levelTraps.forEach((trap) => {
      let hit = false;
      if (trap.type === "spikes" || trap.type === "barrier") {
        const t = (nowSec + trap.phase) % trap.cycle;
        trap.state = t < trap.cycle * 0.25 ? "warning" : t < trap.cycle * 0.55 ? "active" : "dormant";
        if (trap.state === "active") {
          if (trap.type === "spikes" && Math.abs(player.x - trap.x) < trap.w && Math.abs(player.y - trap.y) < 0.05) {
            hit = true;
          } else if (trap.type === "barrier" && Math.abs(player.x - trap.x) < 0.03 && Math.abs(player.y - trap.y) < trap.h * 0.5) {
            hit = true;
          }
        }
      } else if (trap.type === "hammer") {
        trap.angle = Math.sin(nowSec * trap.speed) * 0.85;
        const hx = trap.x + Math.sin(trap.angle) * trap.len;
        const hy = trap.y + Math.cos(trap.angle) * trap.len;
        if (Math.hypot(player.x - hx, player.y - hy) < 0.055) {
          hit = true;
        }
      }

      if (hit && player.invulnTimer <= 0) {
        player.invulnTimer = 1.0;
        player.vy = -0.32;
        player.vx = -player.facing * 0.28;
        crystalBeam.vel += (Math.random() > 0.5 ? 1 : -1) * 0.35;
        soundEngine.playDampenBuzz();
        showToast("⚠ Mechanical Hazard! Crystal Stability Shaken");
      }
    });

    if (player.onGround && !player.wasOnGround) {
      player.landTimer = 0.22;
      emitBurst(player.x, player.y + footOffset, "rgba(219, 234, 255, 0.7)");
    }

    if (player.y > 0.96) {
      player.x = activeCheckpoint.x;
      player.y = activeCheckpoint.y;
      player.vx = 0;
      player.vy = 0;
    }

    // Character Animation State
    player.animTime += dt;
    if (player.landTimer > 0) player.landTimer = Math.max(0, player.landTimer - dt);
    if (player.interactTimer > 0) player.interactTimer = Math.max(0, player.interactTimer - dt);
    player.blinkTimer -= dt;
    if (player.blinkTimer < -0.14) player.blinkTimer = 2.2 + Math.random() * 2.5;

    if (player.interactTimer > 0 || interactingMechIdx >= 0) {
      player.animState = "interact";
    } else if (!player.onGround) {
      player.animState = player.vy < 0 ? "jump" : "fall";
    } else if (player.landTimer > 0) {
      player.animState = "land";
    } else if (Math.abs(player.vx) > 0.04) {
      player.animState = keys.run && Math.abs(player.vx) > 0.24 ? "run" : "walk";
      if (player.animState === "run" && Math.random() < 0.28) {
        particles.push({
          x: player.x * viewW,
          y: (player.y + footOffset) * viewH,
          vx: -player.facing * (20 + Math.random() * 30),
          vy: -10 - Math.random() * 20,
          life: 0.35,
          maxLife: 0.35,
          color: "rgba(245, 207, 115, 0.6)",
        });
      }
    } else {
      player.animState = "idle";
    }

    // Smooth Side-Scrolling Camera Follow
    const worldW = viewW * camera.worldScale;
    const targetCamX = Math.max(0, Math.min(worldW - viewW, player.x * worldW - viewW * 0.5));
    const targetCamY = Math.max(-24, Math.min(24, (player.y - 0.62) * 40));
    camera.x += (targetCamX - camera.x) * Math.min(1, dt * 6.5);
    camera.y += (targetCamY - camera.y) * Math.min(1, dt * 4.5);

    // 2. Nearby Mechanism Detection
    nearbyMechIdx = -1;
    let bestDist = 0.085;
    mechanisms.forEach((m, idx) => {
      if (m.pulse > 0) m.pulse = Math.max(0, m.pulse - dt * 2.2);
      if (m.dampened > 0) m.dampened = Math.max(0, m.dampened - dt);
      const d = Math.hypot(player.x - m.x, player.y - m.y);
      if (d < bestDist) {
        bestDist = d;
        nearbyMechIdx = idx;
      }
    });

    // 3. Acoustic Dampeners
    dampeners.forEach((d) => {
      d.x += d.vx * dt;
      if (d.x < 0.12 || d.x > 0.88) d.vx *= -1;
      mechanisms.forEach((m) => {
        const dist = Math.hypot((d.x - m.x) * viewW, (d.y - m.y) * viewH);
        if (dist < d.radius + 22) {
          m.dampened = 0.4;
        }
      });
    });

    // 4. Crystal Balancing Physics with Counterweights & 3-Stage Challenge
    const envTorque = Math.sin(nowSec * 1.1) * lvl.envForce;
    const cwTorque = (crystalBeam.cwLeft + crystalBeam.cwRight) * 1.9;
    const alpha =
      crystalBeam.pos * 1.8 +
      cwTorque +
      crystalBeam.tiltInput * 2.4 +
      envTorque -
      crystalBeam.angle * 2.2 -
      crystalBeam.angVel * 3.0;
    crystalBeam.angVel += alpha * dt;
    crystalBeam.angle = Math.max(-0.45, Math.min(0.45, crystalBeam.angle + crystalBeam.angVel * dt));

    const crystalAccel = Math.sin(crystalBeam.angle) * 2.6 - crystalBeam.vel * 1.8;
    crystalBeam.vel += crystalAccel * dt;
    crystalBeam.pos = Math.max(-0.95, Math.min(0.95, crystalBeam.pos + crystalBeam.vel * dt));
    crystalBeam.stability = Math.max(0, Math.min(100, 100 - Math.abs(crystalBeam.pos) * 85));

    if (currentLevelIdx >= 1 && crystalBeam.stage <= 3) {
      const inCenter = Math.abs(crystalBeam.pos) <= 0.25 && crystalBeam.stability >= 65;
      if (inCenter) {
        crystalBeam.stageTimer += dt;
        const req = crystalBeam.stage === 1 ? 5 : crystalBeam.stage === 2 ? 3 : 4;
        if (crystalBeam.stageTimer >= req) {
          crystalBeam.stageTimer = 0;
          crystalBeam.stage += 1;
          score += 150;
          soundEngine.playPortalChime();
          showToast(
            crystalBeam.stage <= 3
              ? `✦ Crystal Balance Stage ${crystalBeam.stage - 1} Cleared!`
              : "✦ All Crystal Balance Stages Mastered (+150)!",
          );
        }
      } else {
        crystalBeam.stageTimer = Math.max(0, crystalBeam.stageTimer - dt * 0.5);
      }
    }
    if (crystalBeam.stability <= 0) {
      showToast("⚠ Crystal Destabilized! Re-centering beam...");
      crystalBeam.pos = 0.12;
      crystalBeam.vel = 0;
      crystalBeam.angle = 0;
      crystalBeam.angVel = 0;
      crystalBeam.stability = 65;
    }

    // The Silent Conductor Boss AI & Soundwave Attacks
    if (silentConductor.active && !silentConductor.defeated) {
      silentConductor.rhythmPhase = (silentConductor.rhythmPhase + dt * 0.85) % 1;
      if (silentConductor.flashTimer > 0) silentConductor.flashTimer = Math.max(0, silentConductor.flashTimer - dt);
      silentConductor.phase =
        silentConductor.health > 69 ? "SONIC PULSE" : silentConductor.health > 39 ? "RESONANCE STORM" : "SILENCE SHIELD";

      silentConductor.waveTimer -= dt;
      if (silentConductor.waveTimer <= 0) {
        silentConductor.waveTimer = silentConductor.health > 69 ? 2.8 : 2.1;
        silentConductor.waves.push({ r: 22, maxR: Math.min(viewW, viewH) * 0.45, speed: 120, alpha: 0.85 });
      }

      for (let i = silentConductor.waves.length - 1; i >= 0; i -= 1) {
        const w = silentConductor.waves[i];
        w.r += w.speed * dt;
        w.alpha = Math.max(0, 1 - w.r / w.maxR);
        const pDist = Math.hypot((player.x - silentConductor.x) * viewW, (player.y - silentConductor.y) * viewH);
        if (Math.abs(pDist - w.r) < 14 && player.invulnTimer <= 0 && w.alpha > 0.2) {
          player.invulnTimer = 1.0;
          player.vy = -0.28;
          crystalBeam.vel += 0.28;
          soundEngine.playDampenBuzz();
          showToast("⚠ Sonic Pulse Hit!");
        }
        if (w.r >= w.maxR) silentConductor.waves.splice(i, 1);
      }
    }

    // Astraeus Boss AI & Projectiles (Level 3)
    if (astraeusBoss.active && !astraeusBoss.defeated) {
      astraeusBoss.attackTimer -= dt;
      if (astraeusBoss.attackTimer <= 0) {
        astraeusBoss.attackTimer = astraeusBoss.health > 50 ? 2.6 : 1.9;
        const dx = player.x - astraeusBoss.x;
        const dy = player.y - astraeusBoss.y;
        const len = Math.max(0.01, Math.hypot(dx, dy));
        astraeusBoss.projectiles.push({
          x: astraeusBoss.x,
          y: astraeusBoss.y,
          vx: (dx / len) * 0.28,
          vy: (dy / len) * 0.28,
        });
      }
      for (let i = astraeusBoss.projectiles.length - 1; i >= 0; i -= 1) {
        const pr = astraeusBoss.projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        if (Math.hypot(player.x - pr.x, player.y - pr.y) < 0.04 && player.invulnTimer <= 0) {
          player.invulnTimer = 1.0;
          player.hp = Math.max(0, player.hp - 1);
          soundEngine.playDampenBuzz();
          showToast(`⚠ Astraeus Hit! HP: ${player.hp}/3`);
          astraeusBoss.projectiles.splice(i, 1);
          if (player.hp <= 0) {
            player.hp = 3;
            player.x = activeCheckpoint.x;
            player.y = activeCheckpoint.y;
            astraeusBoss.health = 100;
            astraeusBoss.projectiles = [];

    rhythmEngine.lastBeatMs = performance.now();
    rhythmEngine.beatIndex = 0;
    rhythmEngine.lastGrade = "";
    rhythmEngine.flashTimer = 0;
    rhythmEngine.melodyStep = 0;
    rhythmEngine.melodyDone = false;

    giantMarimba.active = currentLevelIdx === 3;
    giantMarimba.layer = 0;
    giantMarimba.step = 0;
    giantMarimba.barFlashes = [0, 0, 0, 0, 0, 0, 0];

    melodiaBoss.active = currentLevelIdx === 3;
    melodiaBoss.health = 100;
    melodiaBoss.defeated = false;
    melodiaBoss.coreExposed = false;
    melodiaBoss.counterStep = 0;
    melodiaBoss.attackTimer = 2.5;
    melodiaBoss.projectiles = [];

    asterionBoss.active = currentLevelIdx === 4;
    asterionBoss.health = 100;
    asterionBoss.defeated = false;
    asterionBoss.coreExposed = false;
    asterionBoss.counterStep = 0;
    asterionBoss.attackTimer = 2.2;
    asterionBoss.projectiles = [];

    planetaryGuardians.active = currentLevelIdx === 4;
    planetaryGuardians.cosmicEnergy = 0;
    planetaryGuardians.awakened = false;
    planetaryGuardians.chambers = currentLevelIdx === 4
      ? [
          { id: "solar", name: "Solar Guardian", x: 0.22, y: 0.68, color: "#f5cf73", progress: 0, solved: false },
          { id: "lunar", name: "Lunar Guardian", x: 0.50, y: 0.54, color: "#8ce0d6", progress: 0, solved: false },
          { id: "astral", name: "Astral Guardian", x: 0.78, y: 0.68, color: "#c8b4ff", progress: 0, solved: false },
        ]
      : [];
            showToast("↺ Guardian Sanctuary Reset — Try Again!");
          }
          continue;
        }
        if (pr.x < 0 || pr.x > 1 || pr.y < 0 || pr.y > 1) {
          astraeusBoss.projectiles.splice(i, 1);
        }
      }
    }

    // Giant Marimba Bar Flashes (Level 4)
    if (giantMarimba.active) {
      for (let b = 0; b < 7; b += 1) {
        if (giantMarimba.barFlashes[b] > 0) {
          giantMarimba.barFlashes[b] = Math.max(0, giantMarimba.barFlashes[b] - dt * 2.5);
        }
      }
    }

    // Central Rhythm Engine Beat Scheduler (Level 4)
    if (currentLevelIdx === 3) {
      const beatMs = 60000 / rhythmEngine.bpm;
      const nowMs = performance.now();
      if (nowMs - rhythmEngine.lastBeatMs >= beatMs) {
        rhythmEngine.lastBeatMs += beatMs;
        rhythmEngine.beatIndex += 1;
      }
      if (rhythmEngine.flashTimer > 0) {
        rhythmEngine.flashTimer = Math.max(0, rhythmEngine.flashTimer - dt);
      }
    }

    // Melodia Boss AI & Sonic Note Projectiles (Level 4)
    if (melodiaBoss.active && !melodiaBoss.defeated) {
      melodiaBoss.attackTimer -= dt;
      if (melodiaBoss.attackTimer <= 0) {
        melodiaBoss.attackTimer = melodiaBoss.health > 50 ? 2.5 : 1.8;
        const dx = player.x - melodiaBoss.x;
        const dy = player.y - melodiaBoss.y;
        const len = Math.max(0.01, Math.hypot(dx, dy));
        melodiaBoss.projectiles.push({
          x: melodiaBoss.x,
          y: melodiaBoss.y,
          vx: (dx / len) * 0.26,
          vy: (dy / len) * 0.26,
        });
      }
      for (let i = melodiaBoss.projectiles.length - 1; i >= 0; i -= 1) {
        const pr = melodiaBoss.projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        if (Math.hypot(player.x - pr.x, player.y - pr.y) < 0.04 && player.invulnTimer <= 0) {
          player.invulnTimer = 1.0;
          player.hp = Math.max(0, player.hp - 1);
          soundEngine.playDampenBuzz();
          showToast(`⚠ Sonic Note Hit! HP: ${player.hp}/3`);
          melodiaBoss.projectiles.splice(i, 1);
          if (player.hp <= 0) {
            player.hp = 3;
            player.x = activeCheckpoint.x;
            player.y = activeCheckpoint.y;
            melodiaBoss.health = 100;
            melodiaBoss.projectiles = [];

    asterionBoss.active = currentLevelIdx === 4;
    asterionBoss.health = 100;
    asterionBoss.defeated = false;
    asterionBoss.coreExposed = false;
    asterionBoss.counterStep = 0;
    asterionBoss.attackTimer = 2.2;
    asterionBoss.projectiles = [];

    planetaryGuardians.active = currentLevelIdx === 4;
    planetaryGuardians.cosmicEnergy = 0;
    planetaryGuardians.awakened = false;
    planetaryGuardians.chambers = currentLevelIdx === 4
      ? [
          { id: "solar", name: "Solar Guardian", x: 0.22, y: 0.68, color: "#f5cf73", progress: 0, solved: false },
          { id: "lunar", name: "Lunar Guardian", x: 0.50, y: 0.54, color: "#8ce0d6", progress: 0, solved: false },
          { id: "astral", name: "Astral Guardian", x: 0.78, y: 0.68, color: "#c8b4ff", progress: 0, solved: false },
        ]
      : [];
            showToast("↺ Hall of Eternal Music Reset — Try Again!");
          }
          continue;
        }
        if (pr.x < 0 || pr.x > 1 || pr.y < 0 || pr.y > 1) {
          melodiaBoss.projectiles.splice(i, 1);
        }
      }
    }

    // Asterion Boss AI & Cosmic Projectiles (Level 5)
    if (asterionBoss.active && !asterionBoss.defeated) {
      asterionBoss.attackTimer -= dt;
      if (asterionBoss.attackTimer <= 0) {
        asterionBoss.attackTimer = asterionBoss.health > 50 ? 2.2 : 1.6;
        const dx = player.x - asterionBoss.x;
        const dy = player.y - asterionBoss.y;
        const len = Math.max(0.01, Math.hypot(dx, dy));
        asterionBoss.projectiles.push({
          x: asterionBoss.x,
          y: asterionBoss.y,
          vx: (dx / len) * 0.30,
          vy: (dy / len) * 0.30,
        });
      }
      for (let i = asterionBoss.projectiles.length - 1; i >= 0; i -= 1) {
        const pr = asterionBoss.projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        if (Math.hypot(player.x - pr.x, player.y - pr.y) < 0.04 && player.invulnTimer <= 0) {
          player.invulnTimer = 1.0;
          player.hp = Math.max(0, player.hp - 1);
          soundEngine.playDampenBuzz();
          showToast(`⚠ Asterion Hit! HP: ${player.hp}/3`);
          asterionBoss.projectiles.splice(i, 1);
          if (player.hp <= 0) {
            player.hp = 3;
            player.x = activeCheckpoint.x;
            player.y = activeCheckpoint.y;
            asterionBoss.health = 100;
            asterionBoss.projectiles = [];
            showToast("↺ Asterion Encounter Reset — Try Again!");
          }
          continue;
        }
        if (pr.x < 0 || pr.x > 1 || pr.y < 0 || pr.y > 1) {
          asterionBoss.projectiles.splice(i, 1);
        }
      }
    }

    // 5. Portal Unlock & Level Completion
    const allSolved = mechanisms.every((m) => PITCHES[m.pitchIdx] === m.target);
    const crystalThreshold = currentLevelIdx >= 4 ? 75 : currentLevelIdx >= 3 ? 70 : currentLevelIdx >= 1 ? 60 : 45;
    const crystalOk = crystalBeam.stability >= crystalThreshold;
    const level2GatesOk =
      currentLevelIdx === 0 ||
      (currentLevelIdx === 1 && sequenceState.completed && silentConductor.defeated) ||
      (currentLevelIdx === 2 && ancientTelescope.solved && celestialCore.restored && astraeusBoss.defeated) ||
      (currentLevelIdx === 3 && rhythmEngine.melodyDone && giantMarimba.layer >= 3 && melodiaBoss.defeated) ||
      (currentLevelIdx === 4 && planetaryGuardians.awakened && asterionBoss.defeated);
    if (!portalUnlocked && allSolved && crystalOk && level2GatesOk) {
      portalUnlocked = true;
      soundEngine.playPortalChime();
      emitBurst(lvl.portal.x, lvl.portal.y, "#9effd8");
      showToast("✦ Final Celestial Portal Unlocked!");
    }
    if (portalUnlocked) {
      portalPulse += dt * 3;
      const distPortal = Math.hypot(player.x - lvl.portal.x, player.y - lvl.portal.y);
      if (distPortal < 0.065) {
        score += 300 + Math.round(crystalBeam.stability * 2);
        const elapsedSec = Math.max(1, Math.round((performance.now() - levelStartTime) / 1000));
        const accuracy = musicalAttempts > 0 ? Math.round((musicalHits / musicalAttempts) * 100) : 100;
        const shardsCollected = crystalFragments.filter((f) => f.collected).length;
        const starsEarned = crystalBeam.stability >= 80 && shardsCollected >= 2 ? 3 : 2;
        const rating = starsEarned === 3 && accuracy >= 75 ? "S" : starsEarned >= 2 ? "A" : "B";
        writeSave(currentLevelIdx + 1, score);
        gameMode = "complete";
        completionTitle.textContent =
          currentLevelIdx === LEVELS.length - 1
            ? "THE LAST CELESTIAL SYMPHONY · GRAND FINALE COMPLETE!"
            : `LEVEL ${currentLevelIdx + 1} COMPLETED · ${lvl.name.toUpperCase()}`;
        completionStats.textContent = `Score: ${score} · Rating: ${rating} · Stability: ${Math.round(crystalBeam.stability)}% · Shards: ${shardsCollected}/${crystalFragments.length} · Accuracy: ${accuracy}% · Time: ${elapsedSec}s · Boss: ${silentConductor.active ? "Defeated" : "N/A"} · ${"★".repeat(starsEarned)}`;
        nextLevelBtn.hidden = currentLevelIdx >= LEVELS.length - 1;
        nextLevelBtn.textContent = `CONTINUE TO LEVEL ${currentLevelIdx + 2}`;
        completionScreen.hidden = false;
      }
    }

    // 6. Crystal Fragments Collection & Interactive Gears
    crystalFragments.forEach((frag) => {
      if (frag.collected) return;
      if (Math.hypot(player.x - frag.x, player.y - frag.y) < 0.055) {
        frag.collected = true;
        score += 100;
        soundEngine.playMarimba("A", 5, 0.25);
        emitBurst(frag.x, frag.y, "#9effd8");
        showToast("✦ Crystal Shard Collected (+100)");
      }
    });

    ampGears.forEach((g) => {
      const dist = Math.hypot(player.x - g.x, player.y - g.y);
      g.glow = dist < 0.16 ? Math.min(1, g.glow + dt * 4) : Math.max(0, g.glow - dt * 2);
    });

    for (let i = resonanceWaves.length - 1; i >= 0; i -= 1) {
      resonanceWaves[i].r += dt * 95;
      resonanceWaves[i].alpha -= dt * 0.9;
      if (resonanceWaves[i].alpha <= 0) resonanceWaves.splice(i, 1);
    }

    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0 && interactionToast) interactionToast.hidden = true;
    }

    // 7. Particles
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    updateHud();
  }

  function render(nowMs) {
    const sec = nowMs / 1000;
    const lvl = LEVELS[currentLevelIdx];

    // Deep Celestial Sky Gradient
    const sky = ctx.createLinearGradient(0, 0, 0, viewH);
    sky.addColorStop(0, "#040816");
    sky.addColorStop(0.55, "#0a1536");
    sky.addColorStop(1, "#22123d");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, viewH);

    // Parallax Starfield
    const camShiftX = (player.x - 0.5) * 35;
    stars.forEach((s) => {
      const twinkle = 0.5 + 0.5 * Math.sin(sec * s.speed + s.phase);
      const sx = ((s.x * viewW - camShiftX * s.depth) % viewW + viewW) % viewW;
      ctx.fillStyle = `rgba(219, 234, 255, ${0.35 + twinkle * 0.55})`;
      ctx.beginPath();
      ctx.arc(sx, s.y * viewH, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Astronomical Background Rings
    ctx.save();
    ctx.translate(viewW * 0.5, viewH * 0.45);
    ctx.strokeStyle = "rgba(245, 207, 115, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 10]);
    ctx.rotate(sec * 0.03);
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(viewW, viewH) * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Ancient Amphitheater Stone Pillars & Broken Arches
    ctx.save();
    [0.08, 0.28, 0.72, 0.92].forEach((pxNorm, idx) => {
      const px = pxNorm * viewW - camShiftX * 0.25;
      const ph = viewH * (idx % 2 === 0 ? 0.62 : 0.48);
      const py = viewH * 0.82 - ph;
      ctx.fillStyle = "rgba(22, 32, 58, 0.65)";
      ctx.strokeStyle = "rgba(164, 224, 255, 0.18)";
      ctx.lineWidth = 1.4;
      ctx.fillRect(px - 16, py, 32, ph);
      ctx.strokeRect(px - 16, py, 32, ph);
      // Engraved glowing celestial rune
      ctx.fillStyle = "rgba(245, 207, 115, 0.35)";
      ctx.beginPath();
      ctx.arc(px, py + ph * 0.3, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Golden Mechanical Gears
    ampGears.forEach((g) => {
      const gx = g.x * viewW;
      const gy = g.y * viewH;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(sec * g.speed * (1 + g.glow * 1.4));
      ctx.strokeStyle = g.glow > 0.2 ? "rgba(140, 224, 214, 0.75)" : "rgba(245, 207, 115, 0.35)";
      ctx.lineWidth = 1.6 + g.glow;
      ctx.beginPath();
      ctx.arc(0, 0, g.r, 0, Math.PI * 2);
      ctx.stroke();
      for (let t = 0; t < g.teeth; t += 1) {
        const a = (t / g.teeth) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * g.r * 0.85, Math.sin(a) * g.r * 0.85);
        ctx.lineTo(Math.cos(a) * g.r * 1.15, Math.sin(a) * g.r * 1.15);
        ctx.stroke();
      }
      ctx.restore();
    });
    ctx.restore();

    // Floating Stone Platforms
    lvl.platforms.forEach((plat, pIdx) => {
      if (plat.respawnTimer > 0) return;
      const px = plat.x * viewW + (plat.fallTimer > 0 ? Math.sin(sec * 45) * 3 : 0);
      const py = platCurrentY(plat, pIdx, sec) * viewH;
      const pw = plat.w * viewW;
      const ph = plat.h * viewH;
      ctx.fillStyle = plat.type === "falling" ? "#3b2c44" : "#1c2747";
      ctx.strokeStyle = plat.type === "falling" ? "rgba(255, 168, 120, 0.55)" : "rgba(164, 224, 255, 0.38)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 6);
      ctx.fill();
      ctx.stroke();
    });

    // Checkpoints
    checkpoints.forEach((cp) => {
      ctx.save();
      ctx.strokeStyle = cp.active ? "#9effd8" : "rgba(180, 200, 235, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cp.x * viewW, cp.y * viewH, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Timed Mechanical Traps
    levelTraps.forEach((trap) => {
      ctx.save();
      if (trap.type === "spikes") {
        ctx.fillStyle = trap.state === "active" ? "#ff6b81" : trap.state === "warning" ? "#f5cf73" : "rgba(180, 200, 235, 0.25)";
        const h = trap.state === "active" ? 16 : 6;
        ctx.fillRect((trap.x - trap.w * 0.5) * viewW, trap.y * viewH - h, trap.w * viewW, h);
      } else if (trap.type === "barrier" && trap.state !== "dormant") {
        ctx.strokeStyle = trap.state === "active" ? "rgba(255, 107, 129, 0.85)" : "rgba(245, 207, 115, 0.55)";
        ctx.lineWidth = trap.state === "active" ? 5 : 2;
        ctx.beginPath();
        ctx.moveTo(trap.x * viewW, (trap.y - trap.h * 0.5) * viewH);
        ctx.lineTo(trap.x * viewW, (trap.y + trap.h * 0.5) * viewH);
        ctx.stroke();
      } else if (trap.type === "hammer") {
        const hx = (trap.x + Math.sin(trap.angle) * trap.len) * viewW;
        const hy = (trap.y + Math.cos(trap.angle) * trap.len) * viewH;
        ctx.strokeStyle = "#f5cf73";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(trap.x * viewW, trap.y * viewH);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        ctx.fillStyle = "#ff6b81";
        ctx.beginPath();
        ctx.arc(hx, hy, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // 7-Star Sky Constellation above the Amphitheater
    const skyStars = [
      { x: 0.24, y: 0.22 },
      { x: 0.33, y: 0.16 },
      { x: 0.42, y: 0.24 },
      { x: 0.50, y: 0.14 },
      { x: 0.58, y: 0.24 },
      { x: 0.67, y: 0.16 },
      { x: 0.76, y: 0.22 },
    ];
    const solvedRatio = mechanisms.length
      ? mechanisms.filter((m) => PITCHES[m.pitchIdx] === m.target).length / mechanisms.length
      : 0;
    ctx.save();
    ctx.strokeStyle = `rgba(245, 207, 115, ${0.18 + solvedRatio * 0.65})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    skyStars.forEach((st, idx) => {
      if (idx === 0) ctx.moveTo(st.x * viewW, st.y * viewH);
      else ctx.lineTo(st.x * viewW, st.y * viewH);
    });
    ctx.stroke();
    skyStars.forEach((st, idx) => {
      const lit = idx / skyStars.length <= solvedRatio;
      ctx.fillStyle = lit ? "#f5cf73" : "rgba(180, 200, 235, 0.35)";
      ctx.beginPath();
      ctx.arc(st.x * viewW, st.y * viewH, lit ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // Constellation Lines between Solved Mechanisms
    ctx.save();
    ctx.strokeStyle = "rgba(140, 224, 214, 0.45)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    let started = false;
    mechanisms.forEach((m) => {
      if (PITCHES[m.pitchIdx] === m.target) {
        if (!started) {
          ctx.moveTo(m.x * viewW, m.y * viewH);
          started = true;
        } else {
          ctx.lineTo(m.x * viewW, m.y * viewH);
        }
      }
    });
    ctx.stroke();
    ctx.restore();

    // Golden Marimba Mechanisms
    mechanisms.forEach((m, idx) => {
      const mx = m.x * viewW;
      const my = m.y * viewH;
      const solved = PITCHES[m.pitchIdx] === m.target;
      const isNear = idx === nearbyMechIdx;
      const r = 22 + m.pulse * 6;

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(m.rotation);
      ctx.fillStyle = m.dampened > 0 ? "rgba(255, 100, 120, 0.35)" : solved ? "rgba(140, 224, 214, 0.28)" : "rgba(245, 207, 115, 0.22)";
      ctx.strokeStyle = isNear ? "#ffffff" : solved ? "#8ce0d6" : (m.color || "#f5cf73");
      ctx.lineWidth = isNear ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Marimba spokes
      for (let s = 0; s < 4; s += 1) {
        const a = (s / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(PITCHES[m.pitchIdx], mx, my - r - 8);
      if (isNear && interactingMechIdx < 0) {
        ctx.fillStyle = "#f5cf73";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText("PRESS E TO INTERACT", mx, my + r + 16);
      }
    });

    // Acoustic Dampeners
    dampeners.forEach((d) => {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 110, 130, 0.78)";
      ctx.fillStyle = "rgba(255, 110, 130, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(d.x * viewW, d.y * viewH, d.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // The Silent Conductor Boss Rendering & Compact Health Bar
    if (silentConductor.active) {
      const bxBoss = silentConductor.x * viewW;
      const byBoss = silentConductor.y * viewH;
      ctx.save();
      ctx.translate(bxBoss, byBoss);
      ctx.rotate(sec * (silentConductor.defeated ? 0.08 : 0.45));
      ctx.strokeStyle = silentConductor.flashTimer > 0 ? "#ffffff" : silentConductor.defeated ? "#9effd8" : "#f5cf73";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.stroke();

      // 3 Defensive Shields
      silentConductor.shields.forEach((sh, sIdx) => {
        if (sh.broken) return;
        const a0 = sIdx * ((Math.PI * 2) / 3);
        ctx.strokeStyle = "#8ce0d6";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, 36, a0, a0 + 1.5);
        ctx.stroke();
      });

      // Central Energy Core
      ctx.fillStyle = silentConductor.defeated ? "#9effd8" : "#ff6b81";
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Expanding Boss Soundwaves
      silentConductor.waves.forEach((w) => {
        ctx.save();
        ctx.strokeStyle = `rgba(140, 224, 214, ${w.alpha})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(bxBoss, byBoss, w.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Compact Top-Center Boss Health Bar
      if (!silentConductor.defeated) {
        const barW = 200;
        const barX = viewW * 0.5 - barW * 0.5;
        const barY = 16;
        ctx.fillStyle = "rgba(10, 17, 38, 0.8)";
        ctx.fillRect(barX, barY, barW, 10);
        ctx.fillStyle = "#ff6b81";
        ctx.fillRect(barX, barY, barW * (silentConductor.health / 100), 10);
        ctx.strokeStyle = "#f5cf73";
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barW, 10);
        ctx.fillStyle = "#edf3ff";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`THE SILENT CONDUCTOR · ${silentConductor.phase}`, viewW * 0.5, barY + 22);
      }
    }

    // Asterion – The Eternal Cosmic Destroyer (Level 5)
    if (asterionBoss.active) {
      const ax = asterionBoss.x * viewW;
      const ay = asterionBoss.y * viewH;
      ctx.save();
      ctx.strokeStyle = asterionBoss.defeated ? "#9effd8" : "#f5cf73";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(ax - 44, ay - 12);
      ctx.lineTo(ax - 16, ay + 8);
      ctx.lineTo(ax + 16, ay + 8);
      ctx.lineTo(ax + 44, ay - 12);
      ctx.stroke();

      ctx.fillStyle = asterionBoss.defeated ? "#9effd8" : asterionBoss.coreExposed ? "#f5cf73" : "#ff6b81";
      ctx.beginPath();
      ctx.arc(ax, ay, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      asterionBoss.projectiles.forEach((pr) => {
        ctx.fillStyle = "#c8b4ff";
        ctx.beginPath();
        ctx.arc(pr.x * viewW, pr.y * viewH, 6.5, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!asterionBoss.defeated) {
        const barW = 220;
        const barX = viewW * 0.5 - barW * 0.5;
        ctx.fillStyle = "rgba(10, 17, 38, 0.85)";
        ctx.fillRect(barX, 16, barW, 11);
        ctx.fillStyle = "#ff6b81";
        ctx.fillRect(barX, 16, barW * (asterionBoss.health / 100), 11);
        ctx.strokeStyle = "#f5cf73";
        ctx.strokeRect(barX, 16, barW, 11);
        ctx.fillStyle = "#edf3ff";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`ASTERION · HP ${asterionBoss.health}% · PLAYER ${"♥".repeat(player.hp)}`, viewW * 0.5, 39);
      }
    }

    // Three Planetary Guardians (Level 5)
    if (planetaryGuardians.active) {
      planetaryGuardians.chambers.forEach((ch) => {
        const cxG = ch.x * viewW;
        const cyG = ch.y * viewH;
        ctx.save();
        if (ch.solved) {
          ctx.strokeStyle = ch.color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(cxG, cyG);
          ctx.lineTo(viewW * 0.5, viewH * 0.24);
          ctx.stroke();
        }
        ctx.fillStyle = ch.solved ? ch.color : "rgba(20, 28, 52, 0.85)";
        ctx.strokeStyle = ch.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cxG, cyG, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (!ch.solved && Math.hypot(player.x - ch.x, player.y - ch.y) < 0.08) {
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`PRESS E · ${ch.name.toUpperCase()} (${ch.progress}/3)`, cxG, cyG + 26);
        }
        ctx.restore();
      });
    }

    // Melodia – The Eternal Conductor (Level 4)
    if (melodiaBoss.active) {
      const mxB = melodiaBoss.x * viewW;
      const myB = melodiaBoss.y * viewH;
      ctx.save();
      ctx.strokeStyle = melodiaBoss.defeated ? "#9effd8" : "#f5cf73";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(mxB, myB, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = melodiaBoss.defeated ? "#9effd8" : melodiaBoss.coreExposed ? "#f5cf73" : "#c8b4ff";
      ctx.beginPath();
      ctx.arc(mxB, myB, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      melodiaBoss.projectiles.forEach((pr) => {
        ctx.fillStyle = "#f5cf73";
        ctx.beginPath();
        ctx.arc(pr.x * viewW, pr.y * viewH, 5.5, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!melodiaBoss.defeated) {
        const barW = 200;
        const barX = viewW * 0.5 - barW * 0.5;
        ctx.fillStyle = "rgba(10, 17, 38, 0.82)";
        ctx.fillRect(barX, 58, barW, 10);
        ctx.fillStyle = "#f5cf73";
        ctx.fillRect(barX, 58, barW * (melodiaBoss.health / 100), 10);
        ctx.strokeStyle = "#c8b4ff";
        ctx.strokeRect(barX, 58, barW, 10);
        ctx.fillStyle = "#edf3ff";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`MELODIA · HP ${melodiaBoss.health}% · PLAYER ${"♥".repeat(player.hp)}`, viewW * 0.5, 80);
      }
    }

    // Giant 7-Bar Marimba Instrument (Level 4)
    if (giantMarimba.active) {
      const startX = viewW * 0.36;
      const barW = (viewW * 0.28) / 7;
      const baseY = viewH * 0.90;
      ctx.save();
      PITCHES.forEach((p, idx) => {
        const bh = 28 - idx * 2.2;
        const bxBar = startX + idx * barW;
        const flash = giantMarimba.barFlashes[idx] || 0;
        ctx.fillStyle = flash > 0 ? "#9effd8" : "rgba(245, 207, 115, 0.72)";
        ctx.fillRect(bxBar + 2, baseY - bh, barW - 4, bh);
        ctx.fillStyle = "#091224";
        ctx.font = "bold 9px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(p, bxBar + barW * 0.5, baseY - 6);
      });
      ctx.fillStyle = "#8ce0d6";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        giantMarimba.layer >= 3
          ? "GRAND SYMPHONY AWAKENED"
          : `GIANT MARIMBA · LAYER ${giantMarimba.layer + 1}/3 (KEYS 1-7)`,
        viewW * 0.5,
        baseY + 12,
      );
      ctx.restore();
    }

    // Compact Beat Indicator (Level 4)
    if (currentLevelIdx === 3) {
      const beatMs = 60000 / rhythmEngine.bpm;
      const frac = ((performance.now() - rhythmEngine.lastBeatMs) % beatMs) / beatMs;
      const bxR = viewW * 0.5;
      const byR = 28;
      ctx.save();
      ctx.strokeStyle =
        rhythmEngine.flashTimer > 0
          ? rhythmEngine.lastGrade === "PERFECT"
            ? "#f5cf73"
            : rhythmEngine.lastGrade === "GOOD"
              ? "#8ce0d6"
              : "#ff6b81"
          : "rgba(164, 224, 255, 0.5)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bxR, byR, 14 + (1 - frac) * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#edf3ff";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        `${rhythmEngine.bpm} BPM · ${rhythmEngine.lastGrade || "BEAT"} (${rhythmEngine.melodyStep}/5)`,
        bxR,
        byR + 28,
      );
      ctx.restore();
    }

    // Astraeus – The Celestial Guardian (Level 3)
    if (astraeusBoss.active) {
      const ax = astraeusBoss.x * viewW;
      const ay = astraeusBoss.y * viewH;
      ctx.save();
      ctx.strokeStyle = astraeusBoss.defeated ? "#9effd8" : "#c8b4ff";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ax - 38, ay - 10);
      ctx.lineTo(ax - 14, ay + 6);
      ctx.lineTo(ax + 14, ay + 6);
      ctx.lineTo(ax + 38, ay - 10);
      ctx.stroke();

      ctx.fillStyle = astraeusBoss.defeated ? "#9effd8" : astraeusBoss.coreExposed ? "#f5cf73" : "#ff6b81";
      ctx.beginPath();
      ctx.arc(ax, ay, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      astraeusBoss.projectiles.forEach((pr) => {
        ctx.fillStyle = "#ff9aa6";
        ctx.beginPath();
        ctx.arc(pr.x * viewW, pr.y * viewH, 6, 0, Math.PI * 2);
        ctx.fill();
      });

      if (!astraeusBoss.defeated) {
        const barW = 200;
        const barX = viewW * 0.5 - barW * 0.5;
        ctx.fillStyle = "rgba(10, 17, 38, 0.82)";
        ctx.fillRect(barX, 16, barW, 10);
        ctx.fillStyle = "#c8b4ff";
        ctx.fillRect(barX, 16, barW * (astraeusBoss.health / 100), 10);
        ctx.strokeStyle = "#f5cf73";
        ctx.strokeRect(barX, 16, barW, 10);
        ctx.fillStyle = "#edf3ff";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`ASTRAEUS · HP ${astraeusBoss.health}% · PLAYER ${"♥".repeat(player.hp)}`, viewW * 0.5, 38);
      }
    }

    // Broken Celestial Core & 3 Energy Channels (Level 3)
    if (celestialCore.active) {
      const cxCore = celestialCore.x * viewW;
      const cyCore = celestialCore.y * viewH;
      celestialCore.stations.forEach((st) => {
        const sx = st.x * viewW;
        const sy = st.y * viewH;
        ctx.save();
        if (st.restored) {
          ctx.strokeStyle = st.color;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(cxCore, cyCore);
          ctx.stroke();
        }
        ctx.fillStyle = st.restored ? st.color : "rgba(24, 34, 62, 0.85)";
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (!st.restored && Math.hypot(player.x - st.x, player.y - st.y) < 0.08) {
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`PRESS E · ${st.name.toUpperCase()} (${st.progress}/3)`, sx, sy + 26);
        }
        ctx.restore();
      });

      // Central Core Orb
      ctx.save();
      ctx.fillStyle = celestialCore.restored ? "#9effd8" : "rgba(200, 180, 255, 0.55)";
      ctx.strokeStyle = celestialCore.restored ? "#f5cf73" : "#ff6b81";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cxCore, cyCore, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#edf3ff";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`CORE ${celestialCore.stability}%`, cxCore, cyCore + 34);
      ctx.restore();
    }

    // Gravity Crystals Rendering (Level 3)
    gravityCrystals.forEach((gc) => {
      const gx = gc.x * viewW;
      const gy = gc.y * viewH;
      ctx.save();
      ctx.fillStyle = gc.color;
      ctx.globalAlpha = gc.active ? 1 : 0.65;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 14);
      ctx.lineTo(gx + 9, gy);
      ctx.lineTo(gx, gy + 14);
      ctx.lineTo(gx - 9, gy);
      ctx.closePath();
      ctx.fill();
      if (Math.hypot(player.x - gc.x, player.y - gc.y) < 0.08) {
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`PRESS E · ${gc.type}`, gx, gy + 26);
      }
      ctx.restore();
    });

    // Ancient Telescope Mechanism (Level 3)
    if (ancientTelescope.active) {
      const tx = ancientTelescope.x * viewW;
      const ty = ancientTelescope.y * viewH;
      ctx.save();
      // Telescope beam when solved
      if (ancientTelescope.solved) {
        const beamGrad = ctx.createLinearGradient(tx, ty, viewW * 0.5, viewH * 0.14);
        beamGrad.addColorStop(0, "rgba(158, 255, 216, 0.55)");
        beamGrad.addColorStop(1, "rgba(245, 207, 115, 0.08)");
        ctx.strokeStyle = beamGrad;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(viewW * 0.5, viewH * 0.14);
        ctx.stroke();
      }
      // 3 Celestial Rings
      ancientTelescope.rings.forEach((ring, rIdx) => {
        const r = 18 + rIdx * 9;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(ring.angle);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ancientTelescope.interacting && ancientTelescope.selectedRing === rIdx ? 3.2 : 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 1.75);
        ctx.stroke();
        ctx.restore();
      });
      if (Math.hypot(player.x - ancientTelescope.x, player.y - ancientTelescope.y) < 0.09 && !ancientTelescope.interacting) {
        ctx.fillStyle = "#f5cf73";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("PRESS E · TELESCOPE", tx, ty + 46);
      }
      ctx.restore();
    }

    // Tilting Crystal Beam (Top Center)
    const bx = viewW * 0.5;
    const by = viewH * 0.16;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(crystalBeam.angle);
    ctx.strokeStyle = "#f5cf73";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-75, 0);
    ctx.lineTo(75, 0);
    ctx.stroke();

    // Counterweights A & B
    ctx.fillStyle = "#8ce0d6";
    ctx.fillRect(crystalBeam.cwLeft * 70 - 5, -5, 10, 10);
    ctx.fillRect(crystalBeam.cwRight * 70 - 5, -5, 10, 10);

    // Fragile Crystal
    const cx = crystalBeam.pos * 68;
    ctx.fillStyle = Math.abs(crystalBeam.pos) > 0.72 || crystalBeam.stability < 45 ? "#ff6b81" : "#9effd8";
    ctx.beginPath();
    ctx.moveTo(cx, -18);
    ctx.lineTo(cx + 10, -4);
    ctx.lineTo(cx, 6);
    ctx.lineTo(cx - 10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Collectible Crystal Fragments
    crystalFragments.forEach((frag) => {
      if (frag.collected) return;
      const fx = frag.x * viewW;
      const fy = frag.y * viewH + Math.sin(sec * 2.4 + frag.phase) * 5;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(sec * 1.2 + frag.phase);
      ctx.fillStyle = "#9effd8";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Resonance Waves
    resonanceWaves.forEach((w) => {
      ctx.save();
      ctx.strokeStyle = w.color || `rgba(140, 224, 214, ${Math.max(0, w.alpha)})`;
      ctx.globalAlpha = Math.max(0, w.alpha);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(w.x * viewW, w.y * viewH, w.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Sky Portal
    const portX = lvl.portal.x * viewW;
    const portY = lvl.portal.y * viewH;
    ctx.save();
    // Golden mechanical frame
    ctx.strokeStyle = portalUnlocked ? "#f5cf73" : "rgba(245, 207, 115, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(portX, portY, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = portalUnlocked ? "#9effd8" : "rgba(160, 180, 210, 0.35)";
    ctx.lineWidth = portalUnlocked ? 3.5 : 1.5;
    ctx.beginPath();
    ctx.arc(portX, portY, 24 + (portalUnlocked ? Math.sin(portalPulse) * 4 : 0), 0, Math.PI * 2);
    ctx.stroke();
    if (portalUnlocked) {
      ctx.fillStyle = "rgba(158, 255, 216, 0.28)";
      ctx.fill();
    }
    ctx.restore();

    // Upgraded Magical Explorer Character
    const plX = player.x * viewW;
    const plY = player.y * viewH;
    const bob = player.animState === "idle" ? Math.sin(player.animTime * 3) * 2 : 0;
    const squashY = player.animState === "land" ? 0.85 : player.animState === "jump" ? 1.12 : 1;
    const legSwing =
      player.animState === "walk" || player.animState === "run"
        ? Math.sin(player.animTime * (player.animState === "run" ? 16 : 10)) * 5
        : 0;

    ctx.save();
    ctx.translate(plX, plY + bob);
    ctx.scale(player.facing, squashY);

    // Subtle character aura
    ctx.fillStyle = "rgba(245, 207, 115, 0.14)";
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    // Magical backpack
    ctx.fillStyle = "#3c548a";
    ctx.fillRect(-13, -6, 6, 14);
    ctx.fillStyle = "#8ce0d6";
    ctx.fillRect(-12, -3, 3, 5);

    // Explorer cloak/body
    ctx.fillStyle = "#243664";
    ctx.strokeStyle = "#f5cf73";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-8, -8, 16, 20, 6);
    ctx.fill();
    ctx.stroke();

    // Animated legs
    ctx.strokeStyle = "#f5cf73";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-3, 12);
    ctx.lineTo(-3 - legSwing, 18);
    ctx.moveTo(3, 12);
    ctx.lineTo(3 + legSwing, 18);
    ctx.stroke();

    // Golden helmet / headpiece
    ctx.fillStyle = "#f5cf73";
    ctx.beginPath();
    ctx.arc(0, -12, 9, Math.PI, 0);
    ctx.lineTo(9, -8);
    ctx.lineTo(-9, -8);
    ctx.closePath();
    ctx.fill();

    // Animated blinking eyes
    if (player.blinkTimer > 0) {
      ctx.fillStyle = "#9effd8";
      ctx.beginPath();
      ctx.arc(3, -8, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Particles
    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  let lastTime = 0;
  function loop(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt, now / 1000);
    render(now);
    requestAnimationFrame(loop);
  }

  // Input Listeners
  window.addEventListener("keydown", (e) => {
    if (gameMode === "playing" && giantMarimba.active && giantMarimba.layer < 3 && e.code.startsWith("Digit")) {
      const barIdx = parseInt(e.code.replace("Digit", ""), 10) - 1;
      if (barIdx >= 0 && barIdx < 7) {
        const pitch = PITCHES[barIdx];
        giantMarimba.barFlashes[barIdx] = 1;
        soundEngine.playMarimba(pitch, 5, 0.28);
        resonanceWaves.push({ x: 0.36 + (barIdx + 0.5) * (0.28 / 7), y: 0.88, r: 12, alpha: 0.85, color: "#f5cf73" });
        const seq = giantMarimba.sequences[giantMarimba.layer];
        if (pitch === seq[giantMarimba.step]) {
          giantMarimba.step += 1;
          if (giantMarimba.step >= seq.length) {
            giantMarimba.layer += 1;
            giantMarimba.step = 0;
            score += 200;
            soundEngine.playPortalChime();
            if (giantMarimba.layer >= 3) {
              hudObjectiveText.textContent = "FOLLOW THE GOLDEN MELODY.";
              showToast("✦ THE GRAND SYMPHONY HAS AWAKENED (+400)!");
            } else {
              showToast(`✦ Harmony Layer ${giantMarimba.layer}/3 Complete!`);
            }
          }
        } else {
          giantMarimba.step = 0;
        }
        // Melodia 7-Note Counterattack (C -> E -> G -> B -> D -> F -> A)
        if (melodiaBoss.active && !melodiaBoss.defeated) {
          if (pitch === melodiaBoss.counterSeq[melodiaBoss.counterStep]) {
            melodiaBoss.counterStep += 1;
            if (melodiaBoss.counterStep >= melodiaBoss.counterSeq.length) {
              melodiaBoss.coreExposed = true;
              melodiaBoss.counterStep = 0;
              melodiaBoss.health = Math.max(0, melodiaBoss.health - 34);
              score += 250;
              emitBurst(melodiaBoss.x, melodiaBoss.y, "#f5cf73");
              showToast(
                melodiaBoss.health <= 0
                  ? "✦ THE ETERNAL CONDUCTOR HAS BEEN DEFEATED (+700)!"
                  : "✦ THE ETERNAL CONDUCTOR IS VULNERABLE! (-34% HP)",
              );
              if (melodiaBoss.health <= 0) {
                melodiaBoss.defeated = true;
                melodiaBoss.projectiles = [];

    asterionBoss.active = currentLevelIdx === 4;
    asterionBoss.health = 100;
    asterionBoss.defeated = false;
    asterionBoss.coreExposed = false;
    asterionBoss.counterStep = 0;
    asterionBoss.attackTimer = 2.2;
    asterionBoss.projectiles = [];

    planetaryGuardians.active = currentLevelIdx === 4;
    planetaryGuardians.cosmicEnergy = 0;
    planetaryGuardians.awakened = false;
    planetaryGuardians.chambers = currentLevelIdx === 4
      ? [
          { id: "solar", name: "Solar Guardian", x: 0.22, y: 0.68, color: "#f5cf73", progress: 0, solved: false },
          { id: "lunar", name: "Lunar Guardian", x: 0.50, y: 0.54, color: "#8ce0d6", progress: 0, solved: false },
          { id: "astral", name: "Astral Guardian", x: 0.78, y: 0.68, color: "#c8b4ff", progress: 0, solved: false },
        ]
      : [];
                score += 450;
                soundEngine.playPortalChime();
              }
            }
          } else {
            melodiaBoss.counterStep = 0;
          }
        }
      }
    }
    if (e.code === "KeyA" || e.code === "ArrowLeft") keys.left = true;
    if (e.code === "KeyD" || e.code === "ArrowRight") keys.right = true;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") keys.run = true;
    if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") keys.jump = true;
    if (e.code === "KeyW" && ancientTelescope.interacting) {
      ancientTelescope.selectedRing = (ancientTelescope.selectedRing + 2) % 3;
    }
    if (e.code === "KeyS" && ancientTelescope.interacting) {
      ancientTelescope.selectedRing = (ancientTelescope.selectedRing + 1) % 3;
    }
    if (e.code === "KeyE" && gameMode === "playing") {
      const nearChamber = planetaryGuardians.chambers.find(
        (ch) => !ch.solved && Math.hypot(player.x - ch.x, player.y - ch.y) < 0.08,
      );
      if (nearChamber) {
        nearChamber.progress += 1;
        soundEngine.playMarimba("G", 5, 0.25);
        emitBurst(nearChamber.x, nearChamber.y, nearChamber.color);
        if (nearChamber.progress >= 3) {
          nearChamber.solved = true;
          const solvedCount = planetaryGuardians.chambers.filter((c) => c.solved).length;
          planetaryGuardians.cosmicEnergy = solvedCount === 3 ? 100 : solvedCount * 33;
          score += 150;
          showToast(`✦ ${nearChamber.name} Activated! Cosmic Energy: ${planetaryGuardians.cosmicEnergy}%`);
          if (solvedCount === 3) {
            planetaryGuardians.awakened = true;
            soundEngine.playPortalChime();
            hudObjectiveText.textContent = "ENTER THE FINAL ARENA.";
            showToast("✦ THE THREE GUARDIANS HAVE AWAKENED (+450)!");
          }
        }
        return;
      }
      const nearStation = celestialCore.stations.find(
        (st) => !st.restored && Math.hypot(player.x - st.x, player.y - st.y) < 0.08,
      );
      if (nearStation) {
        nearStation.progress += 1;
        soundEngine.playMarimba("E", 5, 0.25);
        emitBurst(nearStation.x, nearStation.y, nearStation.color);
        if (nearStation.progress >= 3) {
          nearStation.restored = true;
          const restoredCount = celestialCore.stations.filter((s) => s.restored).length;
          celestialCore.stability = restoredCount === 3 ? 100 : restoredCount * 33;
          score += 200;
          showToast(`✦ ${nearStation.name} Restored! Core: ${celestialCore.stability}%`);
          if (restoredCount === 3) {
            celestialCore.restored = true;
            soundEngine.playPortalChime();
            hudObjectiveText.textContent = "ENTER THE CELESTIAL GATEWAY.";
            showToast("✦ THE CELESTIAL CORE IS RESTORED!");
          }
        }
        return;
      }
      const nearCrystal = gravityCrystals.find((gc) => Math.hypot(player.x - gc.x, player.y - gc.y) < 0.08);
      if (nearCrystal) {
        nearCrystal.active = true;
        if (nearCrystal.type === "LOW" || nearCrystal.type === "REVERSE") {
          gravityMode = gravityMode === nearCrystal.type ? "NORMAL" : nearCrystal.type;
        }
        soundEngine.playMarimba("G", 5, 0.25);
        emitBurst(nearCrystal.x, nearCrystal.y, nearCrystal.color);
        showToast(`✦ Gravity Mode: ${gravityMode}`);
        if (gravityCrystals.every((c) => c.active)) {
          hudObjectiveText.textContent = "DISCOVER THE BROKEN CELESTIAL CORE.";
        }
        return;
      }
      if (
        ancientTelescope.active &&
        Math.hypot(player.x - ancientTelescope.x, player.y - ancientTelescope.y) < 0.09
      ) {
        ancientTelescope.interacting = !ancientTelescope.interacting;
        return;
      }
      if (nearbyMechIdx >= 0) {
        if (interactingMechIdx < 0) {
          interactingMechIdx = nearbyMechIdx;
          strikeMechanism(interactingMechIdx);
        } else {
          rotateMechanism(interactingMechIdx, 1);
        }
      }
    }
    if (e.code === "Escape") {
      if (ancientTelescope.interacting) {
        ancientTelescope.interacting = false;
        return;
      }
      if (interactingMechIdx >= 0) {
        interactingMechIdx = -1;
        updateHud();
        return;
      }
      if (gameMode === "playing") {
        gameMode = "paused";
        pauseScreen.hidden = false;
      } else if (gameMode === "paused") {
        gameMode = "playing";
        pauseScreen.hidden = true;
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "KeyA" || e.code === "ArrowLeft") keys.left = false;
    if (e.code === "KeyD" || e.code === "ArrowRight") keys.right = false;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") keys.run = false;
    if (e.code === "Space" || e.code === "KeyW" || e.code === "ArrowUp") {
      keys.jump = false;
      if (player.vy < -0.2) player.vy *= 0.55; // variable jump height
    }
  });

  // Mouse click on mechanism to rotate
  canvas.addEventListener("pointerdown", (e) => {
    if (gameMode !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    mechanisms.forEach((m, idx) => {
      if (Math.hypot(nx - m.x, ny - m.y) < 0.05) {
        rotateMechanism(idx, 1);
      }
    });
  });

  // Contextual & HUD Buttons
  ctxRotateLeft.addEventListener("click", () => nearbyMechIdx >= 0 && rotateMechanism(nearbyMechIdx, -1));
  ctxRotateRight.addEventListener("click", () => nearbyMechIdx >= 0 && rotateMechanism(nearbyMechIdx, 1));
  ctxStrikeBtn.addEventListener("click", () => nearbyMechIdx >= 0 && strikeMechanism(nearbyMechIdx));
  ctxTiltLeft.addEventListener("pointerdown", () => { crystalBeam.tiltInput = -1; });
  ctxTiltRight.addEventListener("pointerdown", () => { crystalBeam.tiltInput = 1; });
  if (ctxConfirmBtn) {
    ctxConfirmBtn.addEventListener("click", () => {
      interactingMechIdx = -1;
      updateHud();
    });
  }
  window.addEventListener("pointerup", () => { crystalBeam.tiltInput = 0; });

  soundToggleBtn.addEventListener("click", () => {
    soundEngine.enabled = !soundEngine.enabled;
    soundToggleBtn.textContent = soundEngine.enabled ? "🔊" : "🔇";
  });

  pauseBtn.addEventListener("click", () => {
    gameMode = "paused";
    pauseScreen.hidden = false;
  });

  resumeGameBtn.addEventListener("click", () => {
    gameMode = "playing";
    pauseScreen.hidden = true;
  });

  restartLevelBtn.addEventListener("click", () => {
    initLevel(currentLevelIdx);
    gameMode = "playing";
    pauseScreen.hidden = true;
  });

  nextLevelBtn.addEventListener("click", () => {
    completionScreen.hidden = true;
    initLevel(currentLevelIdx + 1);
    gameMode = "playing";
  });

  replayLevelBtn.addEventListener("click", () => {
    completionScreen.hidden = true;
    initLevel(currentLevelIdx);
    gameMode = "playing";
  });

  if (mainMenuBtn) {
    mainMenuBtn.addEventListener("click", () => {
      completionScreen.hidden = true;
      objectivePanel.hidden = true;
      topRightControls.hidden = true;
      contextPanel.hidden = true;
      titleScreen.hidden = false;
      gameMode = "title";
    });
  }

  function launchLevel(idx) {
    titleScreen.hidden = true;
    const lvlScreen = document.getElementById("level-select-screen");
    if (lvlScreen) lvlScreen.hidden = true;
    objectivePanel.hidden = false;
    topRightControls.hidden = false;
    if ("ontouchstart" in window || window.innerWidth <= 820) {
      mobileJoystick.hidden = false;
      mobileActions.hidden = false;
    }
    initLevel(idx);
    gameMode = "playing";
  }

  startGameBtn.addEventListener("click", () => {
    const s = loadSave();
    launchLevel(Math.min(4, s.unlockedLevel || 0));
  });

  const newGameBtn = document.getElementById("new-game-btn");
  if (newGameBtn) {
    newGameBtn.addEventListener("click", () => {
      const s = loadSave();
      if ((s.highScore > 0 || s.unlockedLevel > 0) && !window.confirm("Start a new game from Level 1? Your saved high score and unlocked levels will remain unless you reset them in Settings.")) {
        return;
      }
      launchLevel(0);
    });
  }

  // Phase 30: Level Selection, Settings, Achievements, Credits & Pause Navigation
  const levelSelectScreen = document.getElementById("level-select-screen");
  const levelSelectBtn = document.getElementById("level-select-btn");
  const levelSelectGrid = document.getElementById("level-select-grid");
  const levelSelectBackBtn = document.getElementById("level-select-back-btn");
  const LEVEL_NAMES = [
    "1. Forgotten Amphitheater",
    "2. Resonance Chamber",
    "3. Shattered Observatory",
    "4. Symphony Temple",
    "5. Grand Celestial Arena"
  ];
  if (levelSelectBtn && levelSelectScreen && levelSelectGrid) {
    levelSelectBtn.addEventListener("click", () => {
      const s = loadSave();
      const maxUnlocked = Math.min(4, s.unlockedLevel || 0);
      levelSelectGrid.innerHTML = "";
      LEVEL_NAMES.forEach((name, idx) => {
        const unlocked = idx <= maxUnlocked;
        const card = document.createElement("button");
        card.type = "button";
        card.className = `level-card${unlocked ? "" : " is-locked"}`;
        card.disabled = !unlocked;
        card.innerHTML = `<span class="level-card-title">${name}</span><span class="level-card-meta">${unlocked ? "Unlocked · Click to Play" : "Locked"}</span>`;
        if (unlocked) card.addEventListener("click", () => launchLevel(idx));
        levelSelectGrid.appendChild(card);
      });
      titleScreen.hidden = true;
      levelSelectScreen.hidden = false;
    });
  }
  if (levelSelectBackBtn && levelSelectScreen) {
    levelSelectBackBtn.addEventListener("click", () => {
      levelSelectScreen.hidden = true;
      titleScreen.hidden = false;
    });
  }

  const settingsScreen = document.getElementById("settings-screen");
  const settingsBtn = document.getElementById("settings-btn");
  const pauseSettingsBtn = document.getElementById("pause-settings-btn");
  const settingsBackBtn = document.getElementById("settings-back-btn");
  const settingVolume = document.getElementById("setting-volume");
  const settingMute = document.getElementById("setting-mute");
  const settingContrast = document.getElementById("setting-contrast");
  const settingScale = document.getElementById("setting-scale");
  const resetProgressBtn = document.getElementById("reset-progress-btn");
  let settingsReturnToPause = false;

  function applyUiSettings(prefs) {
    document.body.classList.toggle("high-contrast", Boolean(prefs.highContrast));
    const scale = Number(prefs.uiScale) || 1;
    if (objectivePanel) objectivePanel.style.transform = `scale(${scale})`;
    if (objectivePanel) objectivePanel.style.transformOrigin = "top left";
  }

  function loadUiSettings() {
    try {
      const raw = localStorage.getItem("marimba_planisphere_settings");
      return raw ? JSON.parse(raw) : { highContrast: false, uiScale: 1 };
    } catch (err) {
      console.warn("Failed to load UI settings:", err);
      return { highContrast: false, uiScale: 1 };
    }
  }

  function saveUiSettings(prefs) {
    try {
      localStorage.setItem("marimba_planisphere_settings", JSON.stringify(prefs));
    } catch (err) {
      console.warn("Failed to save UI settings:", err);
    }
  }

  const uiPrefs = loadUiSettings();
  applyUiSettings(uiPrefs);

  function openSettings(fromPause) {
    settingsReturnToPause = fromPause;
    if (settingVolume) settingVolume.value = Math.round((soundEngine.volume ?? 0.75) * 100);
    if (settingMute) settingMute.checked = !soundEngine.enabled;
    if (settingContrast) settingContrast.checked = Boolean(uiPrefs.highContrast);
    if (settingScale) settingScale.value = String(uiPrefs.uiScale || 1);
    titleScreen.hidden = true;
    pauseScreen.hidden = true;
    settingsScreen.hidden = false;
  }

  if (settingsBtn && settingsScreen) settingsBtn.addEventListener("click", () => openSettings(false));
  if (pauseSettingsBtn && settingsScreen) pauseSettingsBtn.addEventListener("click", () => openSettings(true));
  if (settingsBackBtn && settingsScreen) {
    settingsBackBtn.addEventListener("click", () => {
      settingsScreen.hidden = true;
      if (settingsReturnToPause) pauseScreen.hidden = false;
      else titleScreen.hidden = false;
    });
  }
  if (settingVolume) {
    settingVolume.addEventListener("input", () => {
      soundEngine.volume = Number(settingVolume.value) / 100;
      if (soundEngine.masterGain) soundEngine.masterGain.gain.value = soundEngine.volume;
      soundEngine.savePrefs();
    });
  }
  if (settingMute) {
    settingMute.addEventListener("change", () => {
      soundEngine.enabled = !settingMute.checked;
      soundToggleBtn.textContent = soundEngine.enabled ? "🔊" : "🔇";
      soundEngine.savePrefs();
    });
  }
  if (settingContrast) {
    settingContrast.addEventListener("change", () => {
      uiPrefs.highContrast = settingContrast.checked;
      applyUiSettings(uiPrefs);
      saveUiSettings(uiPrefs);
    });
  }
  if (settingScale) {
    settingScale.addEventListener("change", () => {
      uiPrefs.uiScale = Number(settingScale.value) || 1;
      applyUiSettings(uiPrefs);
      saveUiSettings(uiPrefs);
    });
  }
  if (resetProgressBtn) {
    resetProgressBtn.addEventListener("click", () => {
      if (!window.confirm("Reset all saved progress, unlocked levels, and high scores? This cannot be undone.")) return;
      try {
        localStorage.removeItem(STORAGE_KEY);
        savedProgressNote.textContent = "";
        window.alert("All saved progress has been reset.");
      } catch (err) {
        console.warn("Failed to reset progress:", err);
      }
    });
  }

  const achievementsScreen = document.getElementById("achievements-screen");
  const achievementsBtn = document.getElementById("achievements-btn");
  const achievementsList = document.getElementById("achievements-list");
  const achievementsBackBtn = document.getElementById("achievements-back-btn");
  if (achievementsBtn && achievementsScreen && achievementsList) {
    achievementsBtn.addEventListener("click", () => {
      const s = loadSave();
      const unlocked = s.unlockedLevel || 0;
      const items = [
        { name: "First Resonance", desc: "Complete Level 1: Forgotten Amphitheater", done: unlocked >= 1 },
        { name: "Silent Conductor Vanquished", desc: "Complete Level 2: Resonance Chamber", done: unlocked >= 2 },
        { name: "Observatory Restored", desc: "Complete Level 3: Shattered Observatory", done: unlocked >= 3 },
        { name: "Melodia's Symphony", desc: "Complete Level 4: Symphony Temple", done: unlocked >= 4 },
        { name: "Grand Celestial Finale", desc: "Awaken the Last Celestial Symphony in Level 5", done: Boolean(s.gameCompleted || s.highScore >= 5000) }
      ];
      achievementsList.innerHTML = items.map((a) => `<div class="achievement-item${a.done ? "" : " is-locked"}"><div class="achievement-name">${a.done ? "★ " : "☆ "}${a.name}</div><div class="achievement-desc">${a.desc}</div></div>`).join("");
      titleScreen.hidden = true;
      achievementsScreen.hidden = false;
    });
  }
  if (achievementsBackBtn && achievementsScreen) {
    achievementsBackBtn.addEventListener("click", () => {
      achievementsScreen.hidden = true;
      titleScreen.hidden = false;
    });
  }

  const creditsScreen = document.getElementById("credits-screen");
  const creditsBtn = document.getElementById("credits-btn");
  const creditsBackBtn = document.getElementById("credits-back-btn");
  if (creditsBtn && creditsScreen) {
    creditsBtn.addEventListener("click", () => {
      titleScreen.hidden = true;
      creditsScreen.hidden = false;
    });
  }
  if (creditsBackBtn && creditsScreen) {
    creditsBackBtn.addEventListener("click", () => {
      creditsScreen.hidden = true;
      titleScreen.hidden = false;
    });
  }

  const pauseMenuBtn = document.getElementById("pause-menu-btn");
  if (pauseMenuBtn) {
    pauseMenuBtn.addEventListener("click", () => {
      pauseScreen.hidden = true;
      objectivePanel.hidden = true;
      topRightControls.hidden = true;
      mobileJoystick.hidden = true;
      mobileActions.hidden = true;
      titleScreen.hidden = false;
      gameMode = "title";
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && gameMode === "playing") {
      gameMode = "paused";
      pauseScreen.hidden = false;
    }
  });

  // Mobile Virtual Joystick & Buttons
  joystickBase.addEventListener("pointermove", (e) => {
    if (e.buttons === 0 && e.pointerType === "mouse") return;
    const rect = joystickBase.getBoundingClientRect();
    const dx = Math.max(-32, Math.min(32, e.clientX - (rect.left + rect.width * 0.5)));
    joystickInputX = dx / 32;
    joystickKnob.style.transform = `translate(${dx}px, 0px)`;
  });
  window.addEventListener("pointerup", () => {
    joystickInputX = 0;
    joystickKnob.style.transform = "translate(0px, 0px)";
  });
  mobileJumpBtn.addEventListener("pointerdown", () => { keys.jump = true; });
  mobileJumpBtn.addEventListener("pointerup", () => { keys.jump = false; });
  if (mobileRunBtn) {
    mobileRunBtn.addEventListener("pointerdown", () => { keys.run = true; });
    mobileRunBtn.addEventListener("pointerup", () => { keys.run = false; });
  }
  mobileInteractBtn.addEventListener("click", () => {
    if (nearbyMechIdx >= 0) rotateMechanism(nearbyMechIdx, 1);
  });

  const save = loadSave();
  if (save.highScore > 0) {
    savedProgressNote.textContent = `Saved High Score: ${save.highScore} · Highest Level Unlocked: ${Math.min(5, (save.unlockedLevel || 0) + 1)}`;
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  requestAnimationFrame(loop);
})();
