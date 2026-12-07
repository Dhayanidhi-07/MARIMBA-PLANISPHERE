(() => {
  const canvas = document.getElementById("game-canvas");

  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Expected a canvas element with id "game-canvas".');
  }

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to create a 2D canvas context.");
  }

  const fixedStep = 1 / 60;
  const backgroundLayer = document.createElement("canvas");
  const backgroundContext = backgroundLayer.getContext("2d");
  const transitionLayer = document.createElement("canvas");
  const transitionContext = transitionLayer.getContext("2d");
  const starField = [];
  const particleField = [];
  const cameraState = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    maxPanX: 32,
    maxPanY: 20,
  };
  const observatoryPlanets = [
    {
      x: 0.14,
      y: 0.2,
      radius: 0.068,
      depth: 0.1,
      coreColor: "#8ec5ff",
      midColor: "#31538a",
      darkColor: "#111b36",
      rimColor: "rgba(166, 218, 255, 0.55)",
      hasRing: true,
      ringTilt: -0.34,
      ringColor: "rgba(218, 198, 152, 0.42)",
    },
    {
      x: 0.86,
      y: 0.18,
      radius: 0.042,
      depth: 0.13,
      coreColor: "#ffe3b8",
      midColor: "#b87948",
      darkColor: "#2e1a18",
      rimColor: "rgba(255, 224, 178, 0.5)",
      hasRing: false,
    },
    {
      x: 0.82,
      y: 0.79,
      radius: 0.032,
      depth: 0.16,
      coreColor: "#b4f0e8",
      midColor: "#3d7e82",
      darkColor: "#102830",
      rimColor: "rgba(155, 244, 232, 0.45)",
      hasRing: false,
    },
  ];
  const brokenStructures = [
    {
      type: "arch",
      x: 0.11,
      y: 0.72,
      scale: 0.9,
      depth: 0.24,
      angle: -0.18,
      driftSpeed: 0.22,
      phase: 0.4,
    },
    {
      type: "astrolabe",
      x: 0.88,
      y: 0.46,
      scale: 0.85,
      depth: 0.28,
      angle: 0.25,
      driftSpeed: 0.18,
      phase: 1.9,
    },
    {
      type: "obelisk",
      x: 0.21,
      y: 0.38,
      scale: 0.75,
      depth: 0.22,
      angle: 0.32,
      driftSpeed: 0.25,
      phase: 3.1,
    },
  ];
  const suspendedPlatforms = [
    { x: 0.16, y: 0.84, width: 0.11, depth: 0.34, phase: 0.7, crystalColor: "#78e6ff" },
    { x: 0.84, y: 0.68, width: 0.095, depth: 0.36, phase: 2.3, crystalColor: "#f2ca7e" },
    { x: 0.24, y: 0.16, width: 0.08, depth: 0.31, phase: 4.1, crystalColor: "#9ef6dc" },
  ];
  const constellationFragments = [
    {
      x: 0.32,
      y: 0.17,
      depth: 0.26,
      color: "164, 224, 255",
      phase: 0.5,
      nodes: [
        { dx: -0.04, dy: 0.01 },
        { dx: -0.01, dy: -0.025 },
        { dx: 0.025, dy: -0.01 },
        { dx: 0.045, dy: 0.02 },
      ],
    },
    {
      x: 0.72,
      y: 0.26,
      depth: 0.29,
      color: "245, 206, 132",
      phase: 2.1,
      nodes: [
        { dx: -0.035, dy: -0.015 },
        { dx: 0.0, dy: -0.03 },
        { dx: 0.03, dy: 0.0 },
        { dx: 0.01, dy: 0.03 },
      ],
    },
    {
      x: 0.68,
      y: 0.82,
      depth: 0.33,
      color: "152, 240, 220",
      phase: 3.8,
      nodes: [
        { dx: -0.03, dy: 0.015 },
        { dx: 0.0, dy: -0.02 },
        { dx: 0.035, dy: -0.005 },
      ],
    },
  ];
  const observatoryNebulae = [
    { x: 0.22, y: 0.28, rx: 0.26, ry: 0.14, depth: 0.12, color: "78, 128, 224", alpha: 0.11, phase: 0.2 },
    { x: 0.78, y: 0.34, rx: 0.24, ry: 0.16, depth: 0.15, color: "212, 152, 92", alpha: 0.09, phase: 1.8 },
    { x: 0.52, y: 0.78, rx: 0.3, ry: 0.15, depth: 0.18, color: "86, 186, 198", alpha: 0.1, phase: 3.4 },
  ];
  const planisphereDiscs = [
    {
      id: "outer",
      name: "Outer",
      roman: "I",
      radius: 0.96,
      speed: -0.065,
      velocity: 0,
      targetRotation: null,
      holdDirection: 0,
      pulseTimer: 0,
      alignFlashTimer: 0,
      malletStrikeTimer: 0,
      soundingTimer: 0,
      lastSlotIndex: -1,
      lastNoteTime: 0,
      lastTickTime: 0,
      mechanicalPhase: 0,
      gearRatio: -2.4,
      octave: 3,
      timbre: "rosewood",
      pan: -0.24,
      malletHardness: 0.45,
      sustain: 1.35,
      color: "#b8863f",
      bright: "#f5cf73",
      pitchColor: "#ffd66c",
      pitch: "C",
      requiredPitch: "C",
      glyphs: 12,
      rotation: 0.25,
    },
    {
      id: "orbit",
      name: "Orbit",
      roman: "II",
      radius: 0.76,
      speed: 0.095,
      velocity: 0,
      targetRotation: null,
      holdDirection: 0,
      pulseTimer: 0,
      alignFlashTimer: 0,
      malletStrikeTimer: 0,
      soundingTimer: 0,
      lastSlotIndex: -1,
      lastNoteTime: 0,
      lastTickTime: 0,
      mechanicalPhase: 0,
      gearRatio: 3.1,
      octave: 4,
      timbre: "crystal",
      pan: -0.08,
      malletHardness: 0.62,
      sustain: 1.05,
      color: "#547b7d",
      bright: "#8ce0d6",
      pitchColor: "#a8fff0",
      pitch: "C",
      requiredPitch: "E",
      glyphs: 10,
      rotation: 1.4,
    },
    {
      id: "inner",
      name: "Inner",
      roman: "III",
      radius: 0.56,
      speed: -0.125,
      velocity: 0,
      targetRotation: null,
      holdDirection: 0,
      pulseTimer: 0,
      alignFlashTimer: 0,
      malletStrikeTimer: 0,
      soundingTimer: 0,
      lastSlotIndex: -1,
      lastNoteTime: 0,
      lastTickTime: 0,
      mechanicalPhase: 0,
      gearRatio: -3.8,
      octave: 5,
      timbre: "amber",
      pan: 0.08,
      malletHardness: 0.72,
      sustain: 0.85,
      color: "#91663b",
      bright: "#e5b35e",
      pitchColor: "#ffe4a0",
      pitch: "C",
      requiredPitch: "G",
      glyphs: 8,
      rotation: 2.8,
    },
    {
      id: "core",
      name: "Core",
      roman: "IV",
      radius: 0.36,
      speed: 0.16,
      velocity: 0,
      targetRotation: null,
      holdDirection: 0,
      pulseTimer: 0,
      alignFlashTimer: 0,
      malletStrikeTimer: 0,
      soundingTimer: 0,
      lastSlotIndex: -1,
      lastNoteTime: 0,
      lastTickTime: 0,
      dampenedTimer: 0,
      mechanicalPhase: 0,
      gearRatio: 4.6,
      octave: 6,
      timbre: "celesta",
      pan: 0.24,
      malletHardness: 0.55,
      sustain: 0.95,
      color: "#6a588a",
      bright: "#c8b4ff",
      pitchColor: "#eadcff",
      pitch: "C",
      requiredPitch: "B",
      glyphs: 6,
      rotation: 4.2,
    },
    {
      id: "apex",
      name: "Apex",
      roman: "V",
      radius: 0.22,
      speed: -0.19,
      velocity: 0,
      targetRotation: null,
      holdDirection: 0,
      pulseTimer: 0,
      alignFlashTimer: 0,
      malletStrikeTimer: 0,
      soundingTimer: 0,
      lastSlotIndex: -1,
      lastNoteTime: 0,
      lastTickTime: 0,
      dampenedTimer: 0,
      mechanicalPhase: 0,
      gearRatio: -5.4,
      octave: 6,
      timbre: "crystal",
      pan: 0.32,
      malletHardness: 0.5,
      sustain: 1.15,
      color: "#8a4d6d",
      bright: "#ff9ec7",
      pitchColor: "#ffd6e9",
      pitch: "C",
      requiredPitch: "D",
      glyphs: 5,
      rotation: 5.1,
    },
    {
      id: "zenith",
      name: "Zenith",
      roman: "VI",
      radius: 0.13,
      speed: 0.23,
      velocity: 0,
      targetRotation: null,
      holdDirection: 0,
      pulseTimer: 0,
      alignFlashTimer: 0,
      malletStrikeTimer: 0,
      soundingTimer: 0,
      lastSlotIndex: -1,
      lastNoteTime: 0,
      lastTickTime: 0,
      dampenedTimer: 0,
      mechanicalPhase: 0,
      gearRatio: 6.2,
      octave: 7,
      timbre: "crystal",
      pan: -0.22,
      malletHardness: 0.45,
      sustain: 1.25,
      color: "#4d8a74",
      bright: "#9effd8",
      pitchColor: "#d9fff0",
      pitch: "C",
      requiredPitch: "A",
      glyphs: 4,
      rotation: 0.9,
    },
    {
      id: "ether",
      name: "Ether",
      roman: "VII",
      radius: 0.08,
      speed: -0.28,
      velocity: 0,
      targetRotation: null,
      holdDirection: 0,
      pulseTimer: 0,
      alignFlashTimer: 0,
      malletStrikeTimer: 0,
      soundingTimer: 0,
      lastSlotIndex: -1,
      lastNoteTime: 0,
      lastTickTime: 0,
      dampenedTimer: 0,
      mechanicalPhase: 0,
      gearRatio: -7.1,
      octave: 7,
      timbre: "celesta",
      pan: 0.0,
      malletHardness: 0.42,
      sustain: 1.35,
      color: "#8f7a44",
      bright: "#ffe08c",
      pitchColor: "#fff4d4",
      pitch: "C",
      requiredPitch: "F#",
      glyphs: 3,
      rotation: 2.1,
    },
  ];
  const startingDiscRotations = planisphereDiscs.map((disc) => disc.rotation);
  const templePillars = [
    { x: 0.08, y: 0.56, height: 0.34, width: 0.028, depth: 0.28, color: "245, 207, 115", phase: 0.3 },
    { x: 0.92, y: 0.54, height: 0.36, width: 0.028, depth: 0.28, color: "140, 224, 214", phase: 1.6 },
    { x: 0.17, y: 0.44, height: 0.24, width: 0.02, depth: 0.22, color: "200, 180, 255", phase: 2.8 },
    { x: 0.83, y: 0.42, height: 0.25, width: 0.02, depth: 0.22, color: "255, 158, 199", phase: 4.0 },
  ];
  const goldenMachinery = [
    { x: 0.13, y: 0.22, radius: 0.048, teeth: 12, speed: 0.28, depth: 0.34 },
    { x: 0.87, y: 0.24, radius: 0.044, teeth: 10, speed: -0.34, depth: 0.34 },
    { x: 0.14, y: 0.82, radius: 0.036, teeth: 9, speed: -0.42, depth: 0.38 },
    { x: 0.86, y: 0.84, radius: 0.038, teeth: 11, speed: 0.36, depth: 0.38 },
  ];
  const starShowers = Array.from({ length: 6 }, (_, i) => ({
    x: (i * 0.19 + 0.1) % 1,
    y: (i * 0.13) % 0.5,
    length: 0.06 + (i % 3) * 0.025,
    speed: 0.28 + (i % 4) * 0.07,
    phase: i * 1.4,
    depth: 0.14,
  }));
  const irregularDampenerNodes = [
    { discIndex: 0, angle: -1.1, span: 0.36, pattern: "syncopated", phase: 0.2, state: "dormant", timer: 0, speed: 0.38 },
    { discIndex: 1, angle: -0.95, span: 0.34, pattern: "burst", phase: 1.5, state: "dormant", timer: 0, speed: -0.44 },
    { discIndex: 3, angle: 1.4, span: 0.38, pattern: "sweep", phase: 2.7, state: "dormant", timer: 0, speed: 0.52 },
    { discIndex: 4, angle: 1.55, span: 0.32, pattern: "stutter", phase: 3.9, state: "dormant", timer: 0, speed: -0.48 },
    { discIndex: 5, angle: -2.2, span: 0.4, pattern: "syncopated", phase: 5.1, state: "dormant", timer: 0, speed: 0.6 },
  ];
  const multiDiscSyncState = {
    syncedCount: 0,
    totalDiscs: 6,
    syncRatio: 0,
    isFullySynced: false,
    holdTimer: 0,
    requiredHold: 1.2,
    validated: false,
    pulseTimer: 0,
  };
  const STORAGE_KEY = "marimba_planisphere_progress";
  const victorySequenceState = {
    active: false,
    progress: 0,
    waveRadius: 0,
    finalScore: 0,
    savedProgress: loadSavedProgress(),
  };

  function loadSavedProgress() {
    try {
      const raw = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { highScore: 0, completedLevels: 0, bestStreak: 0 };
    } catch {
      return { highScore: 0, completedLevels: 0, bestStreak: 0 };
    }
  }

  function saveGameProgress(score) {
    try {
      const prev = victorySequenceState.savedProgress;
      const next = {
        highScore: Math.max(prev.highScore || 0, score),
        completedLevels: Math.max(prev.completedLevels || 0, currentLevel + 1),
        bestStreak: Math.max(prev.bestStreak || 0, precisionWindow.streak || 0),
        lastPlayed: new Date().toISOString(),
      };
      victorySequenceState.savedProgress = next;
      if (window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
    } catch {
      // Ignore storage quota or sandboxed storage errors
    }
  }

  function computeFinalScore() {
    const syncScore = multiDiscSyncState.syncedCount * 250;
    const constellationScore =
      shatteredConstellationSections.filter((s) => s.revealed).length * 400;
    const precisionScore = precisionWindow.streak * 120;
    const crystalBonus = beamPhysics.crystalStabilized ? 600 : 0;
    return syncScore + constellationScore + precisionScore + crystalBonus;
  }

  const grandSkyPortalState = {
    active: false,
    progress: 0,
  };
  const ultimatePuzzleState = {
    stages: {
      pitchAndSequence: false,
      sevenDiscSync: false,
      hiddenConstellation: false,
      crystalAndPortal: false,
    },
    completed: false,
    celebrationTimer: 0,
  };
  const fourthPortalState = {
    started: false,
    progress: 0,
  };
  const thirdPortalState = {
    started: false,
    progress: 0,
  };
  const precisionWindow = {
    angle: -Math.PI / 2,
    speed: 0.62,
    width: 0.44,
    hitTimer: 0,
    missTimer: 0,
    streak: 0,
  };
  const resonanceInterruption = {
    active: false,
    timer: 0,
    cooldown: 16,
    duration: 2.2,
  };
  const shatteredConstellationSections = [
    {
      id: "lyra-shard",
      name: "Lyra Shard",
      color: "164, 224, 255",
      revealed: false,
      revealProgress: 0,
      stars: [
        { angle: -Math.PI * 0.78, dist: 1.16 },
        { angle: -Math.PI * 0.65, dist: 1.24 },
        { angle: -Math.PI * 0.54, dist: 1.14 },
      ],
      connections: [
        [0, 1],
        [1, 2],
        [2, 0],
      ],
      validCombinations: [
        [
          { discIndex: 0, pitch: "C" },
          { discIndex: 1, pitch: "E" },
        ],
        [
          { discIndex: 0, pitch: "G" },
          { discIndex: 1, pitch: "B" },
        ],
      ],
    },
    {
      id: "cygnus-arc",
      name: "Cygnus Arc",
      color: "245, 206, 132",
      revealed: false,
      revealProgress: 0,
      stars: [
        { angle: -Math.PI * 0.22, dist: 1.18 },
        { angle: -Math.PI * 0.08, dist: 1.28 },
        { angle: Math.PI * 0.06, dist: 1.16 },
      ],
      connections: [
        [0, 1],
        [1, 2],
      ],
      validCombinations: [
        [
          { discIndex: 2, pitch: "G" },
          { discIndex: 3, pitch: "B" },
        ],
        [
          { discIndex: 2, pitch: "D" },
          { discIndex: 3, pitch: "F" },
        ],
      ],
    },
    {
      id: "draco-core",
      name: "Draco Core",
      color: "255, 158, 199",
      revealed: false,
      revealProgress: 0,
      stars: [
        { angle: Math.PI * 0.62, dist: 1.18 },
        { angle: Math.PI * 0.76, dist: 1.27 },
        { angle: Math.PI * 0.88, dist: 1.15 },
      ],
      connections: [
        [0, 1],
        [1, 2],
      ],
      validCombinations: [
        [
          { discIndex: 3, pitch: "B" },
          { discIndex: 4, pitch: "D" },
        ],
        [
          { discIndex: 3, pitch: "E" },
          { discIndex: 4, pitch: "G" },
        ],
      ],
    },
  ];
  const activeNetworkLinks = [];
  const discCouplingRules = [
    [{ target: 1, ratio: -0.5 }],
    [
      { target: 0, ratio: -0.35 },
      { target: 2, ratio: 0.5 },
    ],
    [
      { target: 1, ratio: 0.4 },
      { target: 3, ratio: -0.6 },
    ],
    [
      { target: 2, ratio: -0.45 },
      { target: 4, ratio: 0.75 },
    ],
    [
      { target: 3, ratio: 0.5 },
      { target: 0, ratio: -0.25 },
      { target: 5, ratio: -0.8 },
    ],
    [
      { target: 4, ratio: 0.45 },
      { target: 1, ratio: -0.3 },
      { target: 6, ratio: -0.85 },
    ],
    [
      { target: 5, ratio: 0.55 },
      { target: 2, ratio: -0.35 },
      { target: 0, ratio: 0.2 },
    ],
  ];
  const overlayScreens = Array.from(document.querySelectorAll(".overlay-screen"));
  const gameHud = document.getElementById("game-hud");
  const puzzleTracker = document.getElementById("puzzle-tracker");
  const sequenceTracker = document.getElementById("sequence-tracker");
  const sequencePhraseTitle = document.getElementById("sequence-phrase-title");
  const sequenceProgressCount = document.getElementById("sequence-progress-count");
  const sequenceRoundLabel = document.getElementById("sequence-round-label");
  const sequenceProgressFill = document.getElementById("sequence-progress-fill");
  const sequenceNotesContainer = document.getElementById("sequence-notes");
  const sequenceMessage = document.getElementById("sequence-message");
  const replaySequenceButton = document.getElementById("replay-sequence-button");
  const hintSequenceButton = document.getElementById("hint-sequence-button");
  const startSequenceButton = document.getElementById("start-sequence-button");
  const chamberObjective = document.getElementById("chamber-objective");
  const balanceConsole = document.getElementById("balance-console");
  const balanceStateBadge = document.getElementById("balance-state-badge");
  const beamTiltReadout = document.getElementById("beam-tilt-readout");
  const crystalOffsetReadout = document.getElementById("crystal-offset-readout");
  const balanceCounterweightPip = document.getElementById("balance-counterweight-pip");
  const balanceCrystalPip = document.getElementById("balance-crystal-pip");
  const stabilizeHoldFill = document.getElementById("stabilize-hold-fill");
  const tiltLeftButton = document.getElementById("tilt-left-button");
  const tiltCenterButton = document.getElementById("balance-center-button");
  const tiltRightButton = document.getElementById("tilt-right-button");
  const counterweightSlider = document.getElementById("counterweight-slider");
  const gateSequencesPill = document.getElementById("gate-sequences-pill");
  const gateCrystalPill = document.getElementById("gate-crystal-pill");
  const hudLevelName = document.getElementById("hud-level-name");
  const hudLevelNumber = document.getElementById("hud-level-number");
  const stabilityValue = document.getElementById("stability-value");
  const stabilityMeter = document.getElementById("stability-meter");
  const stabilityFill = document.getElementById("stability-fill");
  const hazardStatus = document.getElementById("hazard-status");
  const hazardStateLabel = document.getElementById("hazard-state-label");
  const hazardMeterFill = document.getElementById("hazard-meter-fill");
  const soundToggleButton = document.getElementById("sound-toggle-button");
  const pauseButton = document.getElementById("pause-button");
  const motionToggle = document.getElementById("motion-toggle");
  const soundToggle = document.getElementById("sound-toggle");
  const volumeSlider = document.getElementById("volume-slider");
  const volumeValue = document.getElementById("volume-value");
  const pitchCaption = document.getElementById("pitch-caption");
  const pitchButtons = Array.from(document.querySelectorAll("[data-pitch]"));
  const constellationSteps = Array.from(document.querySelectorAll("[data-constellation-step]"));
  const discCards = Array.from(document.querySelectorAll("[data-disc-card]"));
  const discSelectButtons = Array.from(document.querySelectorAll("[data-select-disc]"));
  const discStrikeButtons = Array.from(document.querySelectorAll("[data-strike-disc]"));
  const discHazardPills = Array.from(document.querySelectorAll("[data-disc-hazard]"));
  const discRotateButtons = Array.from(document.querySelectorAll("[data-rotate-disc]"));
  const discPitchBadges = Array.from(document.querySelectorAll("[data-disc-pitch]"));
  const discAngleOutputs = Array.from(document.querySelectorAll("[data-disc-angle]"));
  const discTuneCues = Array.from(document.querySelectorAll("[data-disc-cue]"));
  const alignmentCountOutput = document.getElementById("alignment-count");
  const puzzleMessage = document.getElementById("puzzle-message");
  const completionEyebrow = document.getElementById("completion-eyebrow");
  const completionTitle = document.getElementById("completion-title");
  const completionCopy = document.getElementById("completion-copy");
  const enterChamberButton = document.getElementById("enter-chamber-button");
  const enterChamberLabel = document.getElementById("enter-chamber-label");
  const freeResonanceButton = document.getElementById("free-resonance-button");
  const transitionCurtain = document.getElementById("scene-transition");
  const levels = [
    { name: "The First Resonance", number: "LEVEL I" },
    { name: "The Silver Orbit", number: "LEVEL II" },
    { name: "The Sunken Scale", number: "LEVEL III" },
    { name: "The Astral Nexus", number: "LEVEL IV" },
    { name: "The Celestial Zenith", number: "LEVEL V" },
  ];
  const sequenceChallenges = {
    1: [
      {
        title: "PHRASE I · LUNAR TRIAD",
        notes: [
          { disc: 0, pitch: "C" },
          { disc: 1, pitch: "E" },
          { disc: 2, pitch: "G" },
        ],
      },
      {
        title: "PHRASE II · SILVER CASCADE",
        notes: [
          { disc: 1, pitch: "E" },
          { disc: 2, pitch: "G" },
          { disc: 3, pitch: "B" },
          { disc: 1, pitch: "D" },
        ],
      },
      {
        title: "PHRASE III · TIDAL TETRAD",
        notes: [
          { disc: 0, pitch: "C" },
          { disc: 1, pitch: "G" },
          { disc: 2, pitch: "A" },
          { disc: 3, pitch: "B" },
          { disc: 2, pitch: "E" },
        ],
      },
    ],
    2: [
      {
        title: "PHRASE I · SUNKEN ECHO",
        notes: [
          { disc: 0, pitch: "D" },
          { disc: 2, pitch: "F" },
          { disc: 1, pitch: "A" },
          { disc: 3, pitch: "C" },
        ],
      },
      {
        title: "PHRASE II · ABYSSAL ARPEGGIO",
        notes: [
          { disc: 0, pitch: "C" },
          { disc: 1, pitch: "E" },
          { disc: 2, pitch: "B" },
          { disc: 3, pitch: "G" },
          { disc: 1, pitch: "F" },
        ],
      },
      {
        title: "PHRASE III · AMPHITHEATER ANTHEM",
        notes: [
          { disc: 0, pitch: "C" },
          { disc: 1, pitch: "D" },
          { disc: 2, pitch: "G" },
          { disc: 3, pitch: "B" },
          { disc: 2, pitch: "A" },
          { disc: 0, pitch: "C" },
        ],
      },
    ],
    3: [
      {
        title: "PHRASE I · ASTRAL HARMONY",
        notes: [
          { disc: 0, pitch: "C" },
          { disc: 2, pitch: "G" },
          { disc: 4, pitch: "D" },
          { disc: 5, pitch: "A" },
        ],
      },
      {
        title: "PHRASE II · NEXUS CONVERGENCE",
        notes: [
          { disc: 1, pitch: "E" },
          { disc: 3, pitch: "B" },
          { disc: 5, pitch: "A" },
          { disc: 4, pitch: "D" },
          { disc: 0, pitch: "C" },
        ],
      },
    ],
    4: [
      {
        title: "PHRASE I · CELESTIAL CROWN",
        notes: [
          { disc: 0, pitch: "C" },
          { disc: 1, pitch: "E" },
          { disc: 2, pitch: "G" },
          { disc: 4, pitch: "D" },
          { disc: 6, pitch: "F" },
        ],
      },
      {
        title: "PHRASE II · SEVEN-DISC FINALE",
        notes: [
          { disc: 6, pitch: "F" },
          { disc: 5, pitch: "A" },
          { disc: 4, pitch: "D" },
          { disc: 3, pitch: "B" },
          { disc: 2, pitch: "G" },
          { disc: 1, pitch: "E" },
          { disc: 0, pitch: "C" },
        ],
      },
    ],
  };
  const pitchNames = ["C", "D", "E", "F", "G", "A", "B"];
  const pitchSemitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const indicatorGlowSprites = [];
  const feedbackEffects = [];
  const acousticDampeners = [];
  const holdButtonTimers = new Map();
  const portalChordTimers = [];
  const sequenceTimers = [];
  const particleGlow = document.createElement("canvas");
  const particleGlowContext = particleGlow.getContext("2d");
  let previousTime = 0;
  let accumulator = 0;
  let viewWidth = 0;
  let viewHeight = 0;
  let activeDiscIndex = -1;
  let hoveredDiscIndex = -1;
  let selectedDiscIndex = 0;
  let activePointerId = null;
  let lastPointerAngle = 0;
  let lastPointerTime = 0;
  let lastWheelTime = 0;
  let gameMode = "menu";
  let currentLevel = 0;
  let activePitch = "C";
  let motionEnabled = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let soundEnabled = true;
  let masterVolume = 0.8;
  let crystalStability = -1;
  let alignedDiscs = [false, false, false, false];
  let previousAlignedDiscs = [false, false, false, false];
  let portalActivationStarted = false;
  let portalActivationTimer = 0;
  let portalActivated = false;
  let sequenceMode = "idle";
  let sequenceRoundIndex = 0;
  let sequenceStepIndex = 0;
  let sequencePlaybackIndex = -1;
  let sequenceErrorIndex = -1;
  let sequenceHintRevealed = false;
  let sequencesCompleted = false;
  let secondPortalStarted = false;
  let secondPortalTimer = 0;
  let secondPortalActivated = false;
  let globalDisruptionTimer = 0;
  const beamPhysics = {
    angle: 0.12,
    angularVelocity: 0,
    crystalPos: 0.36,
    crystalVel: 0,
    counterweightOffset: 0,
    userTiltInput: 0,
    discMomentum: 0,
    stabilityHoldTimer: 0,
    holdRequired: 1.2,
    crystalStabilized: false,
    stabilityScore: 65,
    trail: [],
  };
  let currentScene = "amphitheater";
  let transitionTargetScene = null;
  let sceneTransitionActive = false;
  let sceneTransitionTimer = 0;
  let sceneTransitionProgress = 0;
  const sceneTransitionDuration = 2.4;

  const soundEngine = (() => {
    let audioCtx = null;
    let masterGain = null;
    let dryGain = null;
    let wetGain = null;
    let convolver = null;
    let compressor = null;
    let noiseBuffer = null;

    function getAudioContextClass() {
      return window.AudioContext || window.webkitAudioContext || null;
    }

    function buildNoiseBuffer(ctx) {
      const length = Math.floor(ctx.sampleRate * 0.5);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    function buildReverbBuffer(ctx, duration = 1.75, decay = 2.6) {
      const length = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
      for (let channel = 0; channel < 2; channel += 1) {
        const data = buffer.getChannelData(channel);
        for (let i = 0; i < length; i += 1) {
          const env = Math.pow(1 - i / length, decay);
          const early = i < ctx.sampleRate * 0.045 ? 0.5 : 1;
          data[i] = (Math.random() * 2 - 1) * env * early;
        }
      }
      return buffer;
    }

    function ensureContext() {
      const AudioContextClass = getAudioContextClass();
      if (!AudioContextClass) return null;

      if (!audioCtx) {
        audioCtx = new AudioContextClass();
        compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 18;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.2;

        masterGain = audioCtx.createGain();
        masterGain.gain.value = soundEnabled ? masterVolume : 0;

        dryGain = audioCtx.createGain();
        dryGain.gain.value = 0.86;

        wetGain = audioCtx.createGain();
        wetGain.gain.value = currentScene === "resonance" ? 0.42 : 0.26;

        convolver = audioCtx.createConvolver();
        convolver.buffer = buildReverbBuffer(audioCtx);

        dryGain.connect(compressor);
        convolver.connect(wetGain);
        wetGain.connect(compressor);
        compressor.connect(masterGain);
        masterGain.connect(audioCtx.destination);

        noiseBuffer = buildNoiseBuffer(audioCtx);
      }

      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function getOutputNode(ctx, pan) {
      if (typeof ctx.createStereoPanner === "function") {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan));
        panner.connect(dryGain);
        panner.connect(convolver);
        return panner;
      }
      const splitterGain = ctx.createGain();
      splitterGain.connect(dryGain);
      splitterGain.connect(convolver);
      return splitterGain;
    }

    function getNoteFrequency(pitchName, octave, centsOffset = 0) {
      const semitone = pitchSemitones[pitchName] ?? 0;
      const midi = (octave + 1) * 12 + semitone;
      return 440 * Math.pow(2, (midi - 69 + centsOffset / 100) / 12);
    }

    function strikeMarimba(discIndex, pitchName, options = {}) {
      if (!soundEnabled || masterVolume <= 0.001) return;
      const ctx = ensureContext();
      const disc = planisphereDiscs[discIndex];
      if (!ctx || !disc) return;

      const {
        velocity = 0.78,
        centsOffset = 0,
        delay = 0,
        harmonicShimmer = false,
        withMalletClick = true,
      } = options;

      const clampedVel = Math.max(0.15, Math.min(1, velocity));
      const now = ctx.currentTime + delay;
      const freq = getNoteFrequency(pitchName, disc.octave, centsOffset);
      const output = getOutputNode(ctx, disc.pan);

      const voiceFilter = ctx.createBiquadFilter();
      voiceFilter.type = "lowpass";
      const baseCutoff =
        disc.timbre === "celesta"
          ? 2900
          : disc.timbre === "rosewood"
            ? 2400
            : 3800;
      voiceFilter.frequency.setValueAtTime(
        Math.min(7200, baseCutoff + clampedVel * 2200 * disc.malletHardness),
        now,
      );
      voiceFilter.Q.value = 0.75;
      voiceFilter.connect(output);

      // 1. Primary marimba bar fundamental (sine + warm resonator triangle)
      const fundOsc = ctx.createOscillator();
      const fundGain = ctx.createGain();
      fundOsc.type = "sine";
      fundOsc.frequency.setValueAtTime(freq, now);
      fundGain.gain.setValueAtTime(0.0001, now);
      fundGain.gain.linearRampToValueAtTime(0.32 * clampedVel, now + 0.004);
      fundGain.gain.exponentialRampToValueAtTime(0.0001, now + disc.sustain);
      fundOsc.connect(fundGain);
      fundGain.connect(voiceFilter);
      fundOsc.start(now);
      fundOsc.stop(now + disc.sustain + 0.05);

      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = "triangle";
      bodyOsc.frequency.setValueAtTime(
        disc.timbre === "celesta" ? freq * 0.5 : freq,
        now,
      );
      const bodyPeak = disc.timbre === "rosewood" ? 0.14 : disc.timbre === "celesta" ? 0.11 : 0.09;
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.linearRampToValueAtTime(bodyPeak * clampedVel, now + 0.006);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + disc.sustain * 0.68);
      bodyOsc.connect(bodyGain);
      bodyGain.connect(voiceFilter);
      bodyOsc.start(now);
      bodyOsc.stop(now + disc.sustain * 0.72 + 0.04);

      // 2. Marimba arch-cut 4th harmonic (3.98x) + crystalline/amber overtone
      const overtoneRatio = disc.timbre === "crystal" ? 2.0 : 3.98;
      const overtoneOsc = ctx.createOscillator();
      const overtoneGain = ctx.createGain();
      overtoneOsc.type = "sine";
      overtoneOsc.frequency.setValueAtTime(freq * overtoneRatio, now);
      const overtonePeak = (disc.timbre === "crystal" ? 0.13 : 0.11) * clampedVel;
      const overtoneDecay = disc.timbre === "crystal" ? 0.34 : 0.19;
      overtoneGain.gain.setValueAtTime(0.0001, now);
      overtoneGain.gain.linearRampToValueAtTime(overtonePeak, now + 0.002);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + overtoneDecay);
      overtoneOsc.connect(overtoneGain);
      overtoneGain.connect(voiceFilter);
      overtoneOsc.start(now);
      overtoneOsc.stop(now + overtoneDecay + 0.03);

      // 3. Mallet strike transient (woody knock + filtered yarn/felt impact noise)
      if (withMalletClick) {
        const knockOsc = ctx.createOscillator();
        const knockGain = ctx.createGain();
        knockOsc.type = "triangle";
        const knockStart = Math.min(4400, freq * (2.5 + disc.malletHardness));
        knockOsc.frequency.setValueAtTime(knockStart, now);
        knockOsc.frequency.exponentialRampToValueAtTime(Math.max(90, freq * 0.9), now + 0.02);
        knockGain.gain.setValueAtTime(0.0001, now);
        knockGain.gain.linearRampToValueAtTime(0.16 * clampedVel * disc.malletHardness, now + 0.0015);
        knockGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
        knockOsc.connect(knockGain);
        knockGain.connect(voiceFilter);
        knockOsc.start(now);
        knockOsc.stop(now + 0.03);

        if (noiseBuffer) {
          const noiseSrc = ctx.createBufferSource();
          noiseSrc.buffer = noiseBuffer;
          const noiseFilter = ctx.createBiquadFilter();
          noiseFilter.type = "bandpass";
          noiseFilter.frequency.setValueAtTime(
            1200 + disc.malletHardness * 2100 + discIndex * 280,
            now,
          );
          noiseFilter.Q.value = 2.1;
          const noiseGain = ctx.createGain();
          noiseGain.gain.setValueAtTime(0.0001, now);
          noiseGain.gain.linearRampToValueAtTime(0.095 * clampedVel, now + 0.0015);
          noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
          noiseSrc.connect(noiseFilter);
          noiseFilter.connect(noiseGain);
          noiseGain.connect(output);
          noiseSrc.start(now);
          noiseSrc.stop(now + 0.03);
        }
      }

      // 4. Harmonic alignment shimmer (octave/fifth bloom)
      if (harmonicShimmer) {
        [1.5, 2].forEach((mult, idx) => {
          const shimOsc = ctx.createOscillator();
          const shimGain = ctx.createGain();
          shimOsc.type = "sine";
          shimOsc.frequency.setValueAtTime(freq * mult, now + 0.018 * idx);
          shimGain.gain.setValueAtTime(0.0001, now + 0.018 * idx);
          shimGain.gain.linearRampToValueAtTime(0.075 * clampedVel, now + 0.04 + 0.018 * idx);
          shimGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
          shimOsc.connect(shimGain);
          shimGain.connect(output);
          shimOsc.start(now + 0.018 * idx);
          shimOsc.stop(now + 1.0);
        });
      }
    }

    function playMalletActivation(discIndex, strength = 0.6) {
      if (!soundEnabled || masterVolume <= 0.001) return;
      const ctx = ensureContext();
      const disc = planisphereDiscs[discIndex];
      if (!ctx || !disc) return;

      const now = ctx.currentTime;
      const freq = getNoteFrequency(disc.pitch, disc.octave);
      const output = getOutputNode(ctx, disc.pan);

      const tapOsc = ctx.createOscillator();
      const tapGain = ctx.createGain();
      tapOsc.type = "sine";
      tapOsc.frequency.setValueAtTime(Math.min(3200, freq * 2.02), now);
      tapOsc.frequency.exponentialRampToValueAtTime(freq, now + 0.025);
      tapGain.gain.setValueAtTime(0.0001, now);
      tapGain.gain.linearRampToValueAtTime(0.08 * strength, now + 0.002);
      tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      tapOsc.connect(tapGain);
      tapGain.connect(output);
      tapOsc.start(now);
      tapOsc.stop(now + 0.08);
    }

    function playMechanicalTick(discIndex, speedFactor = 0.5) {
      if (!soundEnabled || masterVolume <= 0.001) return;
      const ctx = ensureContext();
      const disc = planisphereDiscs[discIndex];
      if (!ctx || !disc || !noiseBuffer) return;

      const now = ctx.currentTime;
      const output = getOutputNode(ctx, disc.pan);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2200 + discIndex * 450, now);
      filter.Q.value = 5.5;

      const gain = ctx.createGain();
      const amp = 0.035 + Math.min(0.05, speedFactor * 0.035);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.001);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(output);
      src.start(now);
      src.stop(now + 0.02);
    }

    function playSequenceError(discIndex = 0) {
      if (!soundEnabled || masterVolume <= 0.001) return;
      const ctx = ensureContext();
      const disc = planisphereDiscs[discIndex] || planisphereDiscs[0];
      if (!ctx) return;

      const now = ctx.currentTime;
      const output = getOutputNode(ctx, disc.pan);
      [155, 164].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.16);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11 - idx * 0.02, now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
        osc.connect(gain);
        gain.connect(output);
        osc.start(now);
        osc.stop(now + 0.21);
      });
    }

    function playSequenceSuccess(notes) {
      if (!soundEnabled || masterVolume <= 0.001) return;
      notes.forEach((entry, idx) => {
        strikeMarimba(entry.disc, entry.pitch, {
          velocity: 0.76,
          delay: idx * 0.075,
          harmonicShimmer: idx === notes.length - 1,
          withMalletClick: true,
        });
      });
    }

    function playHazardWarning(discIndex = 0) {
      if (!soundEnabled || masterVolume <= 0.001) return;
      const ctx = ensureContext();
      const disc = planisphereDiscs[discIndex] || planisphereDiscs[0];
      if (!ctx) return;

      const now = ctx.currentTime;
      const output = getOutputNode(ctx, disc.pan);
      [392, 349.23].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
        gain.gain.linearRampToValueAtTime(0.045, now + idx * 0.09 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.14);
        osc.connect(gain);
        gain.connect(output);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.16);
      });
    }

    function playDampenedThud(discIndex = 0) {
      if (!soundEnabled || masterVolume <= 0.001) return;
      const ctx = ensureContext();
      const disc = planisphereDiscs[discIndex] || planisphereDiscs[0];
      if (!ctx) return;

      const now = ctx.currentTime;
      const output = getOutputNode(ctx, disc.pan);

      const thudOsc = ctx.createOscillator();
      const thudFilter = ctx.createBiquadFilter();
      const thudGain = ctx.createGain();
      thudOsc.type = "triangle";
      thudOsc.frequency.setValueAtTime(145, now);
      thudOsc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      thudFilter.type = "lowpass";
      thudFilter.frequency.setValueAtTime(240, now);
      thudGain.gain.setValueAtTime(0.0001, now);
      thudGain.gain.linearRampToValueAtTime(0.22, now + 0.005);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      thudOsc.connect(thudFilter);
      thudFilter.connect(thudGain);
      thudGain.connect(output);
      thudOsc.start(now);
      thudOsc.stop(now + 0.19);

      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(480, now);
        filter.Q.value = 1.6;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.0001, now);
        nGain.gain.linearRampToValueAtTime(0.11, now + 0.004);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
        src.connect(filter);
        filter.connect(nGain);
        nGain.connect(output);
        src.start(now);
        src.stop(now + 0.1);
      }
    }

    function setEnabled(enabled) {
      soundEnabled = Boolean(enabled);
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(
          soundEnabled ? masterVolume : 0,
          audioCtx.currentTime,
          0.02,
        );
      }
    }

    function setVolume(volume01) {
      masterVolume = Math.max(0, Math.min(1, volume01));
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(
          soundEnabled ? masterVolume : 0,
          audioCtx.currentTime,
          0.02,
        );
      }
    }

    function setScene(scene) {
      if (wetGain && audioCtx) {
        wetGain.gain.setTargetAtTime(
          scene === "resonance" ? 0.44 : 0.26,
          audioCtx.currentTime,
          0.25,
        );
      }
    }

    return {
      unlock: ensureContext,
      strikeMarimba,
      playMalletActivation,
      playMechanicalTick,
      playSequenceError,
      playSequenceSuccess,
      playHazardWarning,
      playDampenedThud,
      setEnabled,
      setVolume,
      setScene,
    };
  })();

  if (!backgroundContext || !transitionContext || !particleGlowContext) {
    throw new Error("Unable to create the canvas layers for the background.");
  }

  const nebulaClouds = [
    { x: 0.14, y: 0.35, width: 0.48, height: 0.27, color: [125, 75, 226], alpha: 0.31 },
    { x: 0.79, y: 0.29, width: 0.48, height: 0.24, color: [42, 133, 229], alpha: 0.28 },
    { x: 0.58, y: 0.78, width: 0.62, height: 0.27, color: [160, 63, 193], alpha: 0.24 },
    { x: 0.36, y: 0.58, width: 0.38, height: 0.19, color: [45, 170, 197], alpha: 0.22 },
    { x: 0.21, y: 0.68, width: 0.27, height: 0.18, color: [58, 91, 204], alpha: 0.2 },
    { x: 0.83, y: 0.62, width: 0.28, height: 0.18, color: [176, 79, 190], alpha: 0.18 },
  ];

  function drawNebula(context, cloud) {
    context.save();
    context.translate(cloud.x * viewWidth, cloud.y * viewHeight);
    context.scale(cloud.width * viewWidth, cloud.height * viewHeight);

    const glow = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    const [red, green, blue] = cloud.color;
    glow.addColorStop(0, `rgba(${red}, ${green}, ${blue}, ${cloud.alpha})`);
    glow.addColorStop(0.35, `rgba(${red}, ${green}, ${blue}, ${cloud.alpha * 0.62})`);
    glow.addColorStop(0.72, `rgba(${red}, ${green}, ${blue}, ${cloud.alpha * 0.18})`);
    glow.addColorStop(1, `rgba(${red}, ${green}, ${blue}, 0)`);
    context.fillStyle = glow;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }

  function drawPillar(context, x, y, width, height) {
    const stone = context.createLinearGradient(x, 0, x + width, 0);
    stone.addColorStop(0, "#292838");
    stone.addColorStop(0.35, "#76634a");
    stone.addColorStop(0.58, "#493d37");
    stone.addColorStop(1, "#201f30");
    context.fillStyle = stone;
    context.fillRect(x, y, width, height);

    context.fillStyle = "rgba(220, 187, 121, 0.34)";
    context.fillRect(x - width * 0.22, y, width * 1.44, height * 0.055);
    context.fillRect(x - width * 0.22, y + height * 0.91, width * 1.44, height * 0.09);
    context.strokeStyle = "rgba(231, 197, 130, 0.18)";
    context.lineWidth = 1;
    for (let flute = 1; flute <= 2; flute += 1) {
      context.beginPath();
      context.moveTo(x + (width * flute) / 3, y + height * 0.08);
      context.lineTo(x + (width * flute) / 3, y + height * 0.89);
      context.stroke();
    }
  }

  function drawGear(context, x, y, radius, teeth, rotation) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.beginPath();
    for (let point = 0; point < teeth * 4; point += 1) {
      const toothPhase = point % 4;
      const pointRadius = toothPhase < 2 ? radius * 0.82 : radius;
      const angle = (point / (teeth * 4)) * Math.PI * 2;
      const px = Math.cos(angle) * pointRadius;
      const py = Math.sin(angle) * pointRadius;
      if (point === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();

    const metal = context.createLinearGradient(-radius, -radius, radius, radius);
    metal.addColorStop(0, "#654520");
    metal.addColorStop(0.48, "#d4a84e");
    metal.addColorStop(1, "#60401f");
    context.fillStyle = metal;
    context.fill();
    context.strokeStyle = "rgba(255, 222, 146, 0.7)";
    context.lineWidth = Math.max(1, radius * 0.055);
    context.stroke();

    context.strokeStyle = "rgba(244, 202, 111, 0.7)";
    context.lineWidth = Math.max(1, radius * 0.045);
    for (let spoke = 0; spoke < 8; spoke += 1) {
      const angle = (spoke / 8) * Math.PI * 2;
      context.beginPath();
      context.moveTo(Math.cos(angle) * radius * 0.27, Math.sin(angle) * radius * 0.27);
      context.lineTo(Math.cos(angle) * radius * 0.68, Math.sin(angle) * radius * 0.68);
      context.stroke();
    }
    context.beginPath();
    context.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
    context.fillStyle = "#b98b3e";
    context.fill();
    context.stroke();
    context.beginPath();
    context.arc(0, 0, radius * 0.09, 0, Math.PI * 2);
    context.fillStyle = "#392b25";
    context.fill();
    context.restore();
  }

  function drawMusicalCarving(context, x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.strokeStyle = "rgba(212, 178, 112, 0.53)";
    context.fillStyle = "rgba(212, 178, 112, 0.66)";
    context.lineWidth = 1.6;

    context.beginPath();
    context.moveTo(-34, 0);
    context.bezierCurveTo(-22, -9, -12, 9, 0, 0);
    context.bezierCurveTo(12, -9, 22, 9, 34, 0);
    context.stroke();

    [-20, 0, 20].forEach((noteX, index) => {
      const noteY = index === 1 ? -5 : 4;
      context.beginPath();
      context.ellipse(noteX, noteY, 3.2, 2.2, -0.3, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(noteX + 2.5, noteY);
      context.lineTo(noteX + 2.5, noteY - 12);
      context.stroke();
    });

    context.restore();
  }

  function drawAmphitheater(context) {
    const centerX = viewWidth * 0.5;
    const baseY = viewHeight * 0.67;
    const outerLeft = viewWidth * 0.035;
    const outerRight = viewWidth * 0.965;
    const innerLeft = viewWidth * 0.145;
    const innerRight = viewWidth * 0.855;
    const stone = context.createLinearGradient(0, viewHeight * 0.08, 0, baseY);
    stone.addColorStop(0, "#655642");
    stone.addColorStop(0.42, "#393542");
    stone.addColorStop(1, "#201f2d");

    context.beginPath();
    context.moveTo(outerLeft, baseY);
    context.lineTo(outerLeft, viewHeight * 0.31);
    context.quadraticCurveTo(outerLeft, viewHeight * 0.08, centerX, viewHeight * 0.075);
    context.quadraticCurveTo(outerRight, viewHeight * 0.08, outerRight, viewHeight * 0.31);
    context.lineTo(outerRight, baseY);
    context.closePath();
    context.fillStyle = stone;
    context.fill();

    context.beginPath();
    context.moveTo(innerLeft, baseY);
    context.lineTo(innerLeft, viewHeight * 0.36);
    context.quadraticCurveTo(innerLeft, viewHeight * 0.19, centerX, viewHeight * 0.18);
    context.quadraticCurveTo(innerRight, viewHeight * 0.19, innerRight, viewHeight * 0.36);
    context.lineTo(innerRight, baseY);
    context.closePath();
    const archway = context.createLinearGradient(0, viewHeight * 0.18, 0, baseY);
    archway.addColorStop(0, "rgba(12, 19, 41, 0.74)");
    archway.addColorStop(1, "rgba(11, 16, 29, 0.96)");
    context.fillStyle = archway;
    context.fill();
    context.strokeStyle = "rgba(211, 176, 108, 0.58)";
    context.lineWidth = Math.max(1.5, Math.min(viewWidth, viewHeight) * 0.008);
    context.stroke();

    context.save();
    context.beginPath();
    context.moveTo(innerLeft, baseY);
    context.lineTo(innerLeft, viewHeight * 0.36);
    context.quadraticCurveTo(innerLeft, viewHeight * 0.19, centerX, viewHeight * 0.18);
    context.quadraticCurveTo(innerRight, viewHeight * 0.19, innerRight, viewHeight * 0.36);
    context.lineTo(innerRight, baseY);
    context.closePath();
    context.clip();

    for (let tier = 0; tier < 5; tier += 1) {
      context.beginPath();
      context.ellipse(
        centerX,
        baseY + viewHeight * 0.015,
        viewWidth * (0.18 + tier * 0.073),
        viewHeight * (0.12 + tier * 0.085),
        0,
        0,
        Math.PI,
        true,
      );
      context.strokeStyle = tier % 2 === 0
        ? "rgba(190, 160, 111, 0.32)"
        : "rgba(67, 74, 104, 0.64)";
      context.lineWidth = Math.max(1, viewHeight * 0.009);
      context.stroke();
    }

    context.restore();

    [0.085, 0.16, 0.84, 0.915].forEach((position) => {
      drawPillar(
        context,
        viewWidth * position,
        viewHeight * 0.29,
        Math.max(7, Math.min(viewWidth, viewHeight) * 0.035),
        viewHeight * 0.38,
      );
    });

    context.strokeStyle = "rgba(224, 193, 139, 0.28)";
    context.lineWidth = 1;
    for (let seam = 0; seam < 7; seam += 1) {
      const x = viewWidth * (0.055 + seam * 0.023);
      const y = viewHeight * (0.2 + (seam % 3) * 0.055);
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + viewWidth * 0.018, y);
      context.stroke();
      context.beginPath();
      context.moveTo(viewWidth - x, y + viewHeight * 0.06);
      context.lineTo(viewWidth - x - viewWidth * 0.018, y + viewHeight * 0.06);
      context.stroke();
    }

    const carvingScale = Math.min(viewWidth, viewHeight) * 0.001;
    drawMusicalCarving(context, viewWidth * 0.27, viewHeight * 0.43, carvingScale);
    drawMusicalCarving(context, viewWidth * 0.73, viewHeight * 0.43, carvingScale);

    const friezeY = viewHeight * 0.255;
    context.strokeStyle = "rgba(225, 188, 118, 0.52)";
    context.lineWidth = Math.max(1, viewHeight * 0.004);
    context.beginPath();
    context.moveTo(viewWidth * 0.24, friezeY);
    context.quadraticCurveTo(centerX, friezeY + viewHeight * 0.035, viewWidth * 0.76, friezeY);
    context.stroke();
    for (let mark = 0; mark < 9; mark += 1) {
      const x = viewWidth * (0.29 + mark * 0.0525);
      context.beginPath();
      context.arc(x, friezeY + viewHeight * 0.015, Math.max(1, viewHeight * 0.005), 0, Math.PI * 2);
      context.fillStyle = "rgba(240, 205, 132, 0.62)";
      context.fill();
    }
  }

  function drawFloor(context) {
    const horizon = viewHeight * 0.61;
    const floor = context.createLinearGradient(0, horizon, 0, viewHeight);
    floor.addColorStop(0, "#242332");
    floor.addColorStop(0.34, "#1a1b29");
    floor.addColorStop(1, "#090d19");
    context.beginPath();
    context.moveTo(0, horizon);
    context.lineTo(viewWidth, horizon);
    context.lineTo(viewWidth, viewHeight);
    context.lineTo(0, viewHeight);
    context.closePath();
    context.fillStyle = floor;
    context.fill();

    const floorLight = context.createRadialGradient(
      viewWidth * 0.5,
      horizon + viewHeight * 0.16,
      0,
      viewWidth * 0.5,
      horizon + viewHeight * 0.16,
      viewWidth * 0.68,
    );
    floorLight.addColorStop(0, "rgba(208, 155, 74, 0.2)");
    floorLight.addColorStop(0.42, "rgba(61, 127, 170, 0.12)");
    floorLight.addColorStop(1, "rgba(8, 12, 24, 0)");
    context.fillStyle = floorLight;
    context.fillRect(0, horizon, viewWidth, viewHeight - horizon);

    context.strokeStyle = "rgba(171, 148, 105, 0.17)";
    context.lineWidth = 1;
    const centerX = viewWidth * 0.5;
    for (let ray = 0; ray <= 16; ray += 1) {
      const x = (ray / 16) * viewWidth;
      context.beginPath();
      context.moveTo(centerX + (x - centerX) * 0.12, horizon);
      context.lineTo(x, viewHeight);
      context.stroke();
    }

    for (let row = 1; row <= 5; row += 1) {
      const progress = row / 6;
      const y = horizon + Math.pow(progress, 1.7) * (viewHeight - horizon);
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(viewWidth, y);
      context.stroke();
    }

    const patternCenterY = viewHeight * 0.77;
    for (let ring = 1; ring <= 5; ring += 1) {
      context.beginPath();
      context.ellipse(
        centerX,
        patternCenterY,
        viewWidth * (0.095 + ring * 0.105),
        viewHeight * (0.018 + ring * 0.015),
        0,
        0,
        Math.PI * 2,
      );
      context.strokeStyle = ring === 2
        ? "rgba(92, 207, 220, 0.42)"
        : `rgba(226, 182, 91, ${0.08 + (6 - ring) * 0.025})`;
      context.lineWidth = ring === 2 ? 2 : 1;
      context.stroke();
    }
  }

  function drawCelestialStage(context) {
    const centerX = viewWidth * 0.5;
    const stageY = viewHeight * 0.625;
    const shortSide = Math.min(viewWidth, viewHeight);
    const radiusX = Math.min(viewWidth * 0.32, viewHeight * 0.44);
    const radiusY = Math.min(viewHeight * 0.065, viewWidth * 0.085);

    context.save();
    context.shadowColor = "rgba(90, 197, 235, 0.58)";
    context.shadowBlur = shortSide * 0.11;
    context.beginPath();
    context.ellipse(centerX, stageY + radiusY * 0.35, radiusX * 0.86, radiusY * 0.72, 0, 0, Math.PI * 2);
    context.fillStyle = "rgba(51, 142, 175, 0.24)";
    context.fill();
    context.restore();

    const stone = context.createLinearGradient(0, stageY - radiusY, 0, stageY + radiusY * 1.5);
    stone.addColorStop(0, "#90764c");
    stone.addColorStop(0.3, "#50443a");
    stone.addColorStop(1, "#211f2a");

    context.beginPath();
    context.ellipse(centerX, stageY + radiusY * 0.62, radiusX, radiusY * 0.82, 0, 0, Math.PI * 2);
    context.fillStyle = "#171b29";
    context.fill();
    context.strokeStyle = "#bd9147";
    context.lineWidth = Math.max(2, shortSide * 0.012);
    context.stroke();

    context.beginPath();
    context.ellipse(centerX, stageY + radiusY * 0.27, radiusX * 0.94, radiusY * 0.77, 0, 0, Math.PI * 2);
    context.fillStyle = stone;
    context.fill();
    context.strokeStyle = "rgba(255, 215, 132, 0.8)";
    context.lineWidth = Math.max(1.5, shortSide * 0.006);
    context.stroke();

    context.beginPath();
    context.ellipse(centerX, stageY, radiusX * 0.82, radiusY * 0.57, 0, 0, Math.PI * 2);
    const top = context.createLinearGradient(0, stageY - radiusY, 0, stageY + radiusY);
    top.addColorStop(0, "#343d4d");
    top.addColorStop(1, "#111b2c");
    context.fillStyle = top;
    context.fill();
    context.strokeStyle = "rgba(92, 205, 220, 0.78)";
    context.lineWidth = Math.max(1, shortSide * 0.004);
    context.stroke();

    const portalRadius = shortSide * 0.105;
    const portalGlow = context.createRadialGradient(
      centerX,
      stageY - radiusY * 0.08,
      0,
      centerX,
      stageY - radiusY * 0.08,
      portalRadius * 1.65,
    );
    portalGlow.addColorStop(0, "rgba(165, 235, 255, 0.72)");
    portalGlow.addColorStop(0.28, "rgba(62, 177, 219, 0.32)");
    portalGlow.addColorStop(1, "rgba(62, 177, 219, 0)");
    context.fillStyle = portalGlow;
    context.fillRect(centerX - portalRadius * 1.7, stageY - portalRadius * 1.7, portalRadius * 3.4, portalRadius * 3.4);

    context.beginPath();
    context.ellipse(centerX, stageY - radiusY * 0.05, portalRadius, portalRadius * 0.56, 0, 0, Math.PI * 2);
    context.fillStyle = "rgba(15, 54, 80, 0.9)";
    context.fill();
    context.strokeStyle = "#e7c56e";
    context.lineWidth = Math.max(1.5, shortSide * 0.006);
    context.stroke();

    context.beginPath();
    context.ellipse(centerX, stageY - radiusY * 0.05, portalRadius * 0.72, portalRadius * 0.38, 0, 0, Math.PI * 2);
    const portal = context.createRadialGradient(
      centerX - portalRadius * 0.22,
      stageY - radiusY * 0.22,
      0,
      centerX,
      stageY - radiusY * 0.05,
      portalRadius,
    );
    portal.addColorStop(0, "#d6f5f2");
    portal.addColorStop(0.35, "#52bad0");
    portal.addColorStop(1, "#172f59");
    context.fillStyle = portal;
    context.fill();

    context.save();
    context.translate(centerX, stageY - radiusY * 0.05);
    context.rotate(-0.15);
    context.strokeStyle = "rgba(255, 239, 177, 0.9)";
    context.lineWidth = Math.max(1, shortSide * 0.003);
    context.beginPath();
    context.ellipse(0, 0, portalRadius * 1.28, portalRadius * 0.72, 0, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = "#fff1bd";
    context.beginPath();
    context.arc(portalRadius * 0.72, -portalRadius * 0.3, Math.max(2, shortSide * 0.009), 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawClockwork(context) {
    const centerX = viewWidth * 0.5;
    const centerY = viewHeight * 0.405;
    const radius = Math.min(viewWidth * 0.12, viewHeight * 0.2);

    context.save();
    context.translate(centerX, centerY);
    context.strokeStyle = "rgba(219, 177, 94, 0.52)";
    context.lineWidth = Math.max(1, Math.min(viewWidth, viewHeight) * 0.003);
    context.beginPath();
    context.ellipse(0, 0, radius * 1.55, radius * 0.5, -0.28, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.ellipse(0, 0, radius * 1.35, radius * 0.44, 0.28, 0, Math.PI * 2);
    context.stroke();

    context.beginPath();
    context.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
    const sun = context.createRadialGradient(-radius * 0.08, -radius * 0.08, 0, 0, 0, radius * 0.28);
    sun.addColorStop(0, "#fff0bc");
    sun.addColorStop(0.45, "#d7a94e");
    sun.addColorStop(1, "#694923");
    context.fillStyle = sun;
    context.fill();
    context.strokeStyle = "rgba(255, 224, 154, 0.9)";
    context.stroke();

    for (let ray = 0; ray < 8; ray += 1) {
      const angle = (ray / 8) * Math.PI * 2;
      context.beginPath();
      context.moveTo(Math.cos(angle) * radius * 0.34, Math.sin(angle) * radius * 0.34);
      context.lineTo(Math.cos(angle) * radius * 0.51, Math.sin(angle) * radius * 0.51);
      context.stroke();
    }
    context.restore();
  }

  function drawAmphitheaterGears(context) {
    const gearRadius = Math.max(14, Math.min(viewWidth, viewHeight) * 0.075);
    drawGear(
      context,
      viewWidth * 0.085,
      viewHeight * 0.49,
      gearRadius,
      12,
      -0.08 + planisphereDiscs[0].rotation * planisphereDiscs[0].gearRatio,
    );
    drawGear(
      context,
      viewWidth * 0.915,
      viewHeight * 0.49,
      gearRadius,
      12,
      0.08 + planisphereDiscs[1].rotation * planisphereDiscs[1].gearRatio,
    );
    drawGear(
      context,
      viewWidth * 0.17,
      viewHeight * 0.61,
      gearRadius * 0.47,
      10,
      0.18 + planisphereDiscs[2].rotation * planisphereDiscs[2].gearRatio,
    );
    drawGear(
      context,
      viewWidth * 0.83,
      viewHeight * 0.61,
      gearRadius * 0.47,
      10,
      -0.18 + planisphereDiscs[3].rotation * planisphereDiscs[3].gearRatio,
    );
  }

  function drawAmphitheaterBackground(context) {
    const sky = context.createLinearGradient(0, 0, 0, viewHeight);
    sky.addColorStop(0, "#080d24");
    sky.addColorStop(0.48, "#111b3a");
    sky.addColorStop(1, "#050817");
    context.fillStyle = sky;
    context.fillRect(0, 0, viewWidth, viewHeight);

    nebulaClouds.forEach((cloud) => drawNebula(context, cloud));
    drawAmphitheater(context);
    drawFloor(context);
    drawClockwork(context);
    drawCelestialStage(context);

    const vignette = context.createRadialGradient(
      viewWidth * 0.5,
      viewHeight * 0.48,
      Math.min(viewWidth, viewHeight) * 0.16,
      viewWidth * 0.5,
      viewHeight * 0.48,
      Math.max(viewWidth, viewHeight) * 0.72,
    );
    vignette.addColorStop(0, "rgba(4, 8, 19, 0)");
    vignette.addColorStop(1, "rgba(3, 6, 16, 0.55)");
    context.fillStyle = vignette;
    context.fillRect(0, 0, viewWidth, viewHeight);
  }

  function drawCrystalShard(context, x, y, size, colors, rotation) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.beginPath();
    context.moveTo(0, -size);
    context.lineTo(size * 0.48, -size * 0.34);
    context.lineTo(size * 0.42, size * 0.52);
    context.lineTo(0, size);
    context.lineTo(-size * 0.38, size * 0.48);
    context.lineTo(-size * 0.5, -size * 0.28);
    context.closePath();

    const crystal = context.createLinearGradient(-size * 0.5, 0, size * 0.5, 0);
    crystal.addColorStop(0, colors[0]);
    crystal.addColorStop(0.48, colors[1]);
    crystal.addColorStop(1, colors[2]);
    context.fillStyle = crystal;
    context.fill();
    context.strokeStyle = "rgba(172, 255, 246, 0.66)";
    context.lineWidth = Math.max(1, size * 0.035);
    context.stroke();

    context.beginPath();
    context.moveTo(0, -size * 0.88);
    context.lineTo(size * 0.06, size * 0.72);
    context.lineTo(-size * 0.32, size * 0.4);
    context.closePath();
    context.fillStyle = "rgba(213, 255, 249, 0.23)";
    context.fill();
    context.beginPath();
    context.moveTo(0, -size * 0.88);
    context.lineTo(size * 0.42, -size * 0.28);
    context.lineTo(size * 0.34, size * 0.42);
    context.closePath();
    context.fillStyle = "rgba(100, 235, 231, 0.26)";
    context.fill();
    context.restore();
  }

  function drawResonanceBackground(context) {
    const shortSide = Math.min(viewWidth, viewHeight);
    const sky = context.createLinearGradient(0, 0, 0, viewHeight);
    sky.addColorStop(0, "#07111e");
    sky.addColorStop(0.4, "#102738");
    sky.addColorStop(0.68, "#10212b");
    sky.addColorStop(1, "#050c15");
    context.fillStyle = sky;
    context.fillRect(0, 0, viewWidth, viewHeight);

    const chamberGlow = context.createRadialGradient(
      viewWidth * 0.5,
      viewHeight * 0.42,
      0,
      viewWidth * 0.5,
      viewHeight * 0.42,
      Math.max(viewWidth, viewHeight) * 0.7,
    );
    chamberGlow.addColorStop(0, "rgba(45, 154, 168, 0.34)");
    chamberGlow.addColorStop(0.5, "rgba(22, 89, 113, 0.18)");
    chamberGlow.addColorStop(1, "rgba(4, 13, 25, 0)");
    context.fillStyle = chamberGlow;
    context.fillRect(0, 0, viewWidth, viewHeight);

    const ceiling = context.createLinearGradient(0, 0, 0, viewHeight * 0.58);
    ceiling.addColorStop(0, "#101c29");
    ceiling.addColorStop(0.55, "#1c2a35");
    ceiling.addColorStop(1, "#101b27");
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(viewWidth, 0);
    context.lineTo(viewWidth * 0.88, viewHeight * 0.24);
    context.lineTo(viewWidth * 0.78, viewHeight * 0.5);
    context.quadraticCurveTo(viewWidth * 0.5, viewHeight * 0.61, viewWidth * 0.22, viewHeight * 0.5);
    context.lineTo(viewWidth * 0.11, viewHeight * 0.24);
    context.closePath();
    context.fillStyle = ceiling;
    context.fill();

    const wall = context.createLinearGradient(0, viewHeight * 0.22, 0, viewHeight * 0.67);
    wall.addColorStop(0, "#203440");
    wall.addColorStop(0.5, "#182b35");
    wall.addColorStop(1, "#0b1922");
    context.beginPath();
    context.moveTo(0, viewHeight * 0.23);
    context.lineTo(viewWidth * 0.2, viewHeight * 0.31);
    context.lineTo(viewWidth * 0.3, viewHeight * 0.63);
    context.lineTo(0, viewHeight * 0.77);
    context.closePath();
    context.fillStyle = wall;
    context.fill();
    context.beginPath();
    context.moveTo(viewWidth, viewHeight * 0.23);
    context.lineTo(viewWidth * 0.8, viewHeight * 0.31);
    context.lineTo(viewWidth * 0.7, viewHeight * 0.63);
    context.lineTo(viewWidth, viewHeight * 0.77);
    context.closePath();
    context.fillStyle = wall;
    context.fill();

    const lightBeam = context.createLinearGradient(0, viewHeight * 0.12, 0, viewHeight * 0.73);
    lightBeam.addColorStop(0, "rgba(121, 251, 233, 0)");
    lightBeam.addColorStop(0.55, "rgba(121, 251, 233, 0.075)");
    lightBeam.addColorStop(1, "rgba(121, 251, 233, 0)");
    context.beginPath();
    context.moveTo(viewWidth * 0.42, viewHeight * 0.14);
    context.lineTo(viewWidth * 0.58, viewHeight * 0.14);
    context.lineTo(viewWidth * 0.73, viewHeight * 0.74);
    context.lineTo(viewWidth * 0.27, viewHeight * 0.74);
    context.closePath();
    context.fillStyle = lightBeam;
    context.fill();

    const crystalPalette = [
      ["#1d6676", "#72f1df", "#173e63"],
      ["#26587d", "#8ce8ed", "#443878"],
      ["#255b5e", "#8af6d0", "#235274"],
    ];
    [
      [0.09, 0.39, 0.17, -0.22],
      [0.19, 0.54, 0.11, 0.2],
      [0.12, 0.65, 0.13, -0.12],
      [0.29, 0.31, 0.08, 0.12],
      [0.91, 0.39, 0.17, 0.2],
      [0.81, 0.54, 0.11, -0.2],
      [0.88, 0.65, 0.13, 0.12],
      [0.71, 0.31, 0.08, -0.12],
    ].forEach(([x, y, scale, rotation], index) => {
      const size = shortSide * scale;
      const palette = crystalPalette[index % crystalPalette.length];
      const glow = context.createRadialGradient(
        viewWidth * x,
        viewHeight * y,
        0,
        viewWidth * x,
        viewHeight * y,
        size * 1.6,
      );
      glow.addColorStop(0, "rgba(78, 239, 218, 0.23)");
      glow.addColorStop(1, "rgba(78, 239, 218, 0)");
      context.fillStyle = glow;
      context.fillRect(viewWidth * x - size * 1.6, viewHeight * y - size * 1.6, size * 3.2, size * 3.2);
      drawCrystalShard(context, viewWidth * x, viewHeight * y, size, palette, rotation);
    });

    context.strokeStyle = "rgba(114, 223, 215, 0.2)";
    context.lineWidth = Math.max(1, shortSide * 0.004);
    for (let striation = 0; striation < 7; striation += 1) {
      const y = viewHeight * (0.32 + striation * 0.045);
      context.beginPath();
      context.moveTo(0, y);
      context.quadraticCurveTo(viewWidth * 0.14, y - viewHeight * 0.025, viewWidth * 0.27, y + viewHeight * 0.03);
      context.stroke();
      context.beginPath();
      context.moveTo(viewWidth, y);
      context.quadraticCurveTo(viewWidth * 0.86, y - viewHeight * 0.025, viewWidth * 0.73, y + viewHeight * 0.03);
      context.stroke();
    }

    const floorHorizon = viewHeight * 0.63;
    const reflectiveFloor = context.createLinearGradient(0, floorHorizon, 0, viewHeight);
    reflectiveFloor.addColorStop(0, "#1c3b43");
    reflectiveFloor.addColorStop(0.2, "#132a34");
    reflectiveFloor.addColorStop(0.56, "#0b1c28");
    reflectiveFloor.addColorStop(1, "#050b14");
    context.beginPath();
    context.moveTo(0, floorHorizon);
    context.lineTo(viewWidth, floorHorizon);
    context.lineTo(viewWidth, viewHeight);
    context.lineTo(0, viewHeight);
    context.closePath();
    context.fillStyle = reflectiveFloor;
    context.fill();

    const floorSheen = context.createRadialGradient(
      viewWidth * 0.5,
      floorHorizon + viewHeight * 0.12,
      0,
      viewWidth * 0.5,
      floorHorizon + viewHeight * 0.12,
      viewWidth * 0.65,
    );
    floorSheen.addColorStop(0, "rgba(122, 245, 222, 0.28)");
    floorSheen.addColorStop(0.35, "rgba(64, 164, 174, 0.13)");
    floorSheen.addColorStop(1, "rgba(7, 23, 32, 0)");
    context.fillStyle = floorSheen;
    context.fillRect(0, floorHorizon, viewWidth, viewHeight - floorHorizon);

    context.save();
    context.globalAlpha = 0.2;
    const reflection = context.createLinearGradient(0, floorHorizon, 0, viewHeight);
    reflection.addColorStop(0, "rgba(125, 255, 229, 0.5)");
    reflection.addColorStop(0.38, "rgba(94, 210, 218, 0.14)");
    reflection.addColorStop(1, "rgba(94, 210, 218, 0)");
    context.fillStyle = reflection;
    [
      [0.1, 0.38, 0.09],
      [0.19, 0.39, 0.05],
      [0.9, 0.38, 0.09],
      [0.81, 0.39, 0.05],
    ].forEach(([x, width, offset]) => {
      context.beginPath();
      context.moveTo(viewWidth * (x - width / 2), floorHorizon);
      context.lineTo(viewWidth * (x + width / 2), floorHorizon);
      context.lineTo(viewWidth * (x + offset), viewHeight);
      context.lineTo(viewWidth * (x - offset), viewHeight);
      context.closePath();
      context.fill();
    });
    context.restore();

    context.strokeStyle = "rgba(129, 234, 224, 0.18)";
    context.lineWidth = 1;
    const centerX = viewWidth * 0.5;
    for (let ray = 0; ray <= 16; ray += 1) {
      const x = (ray / 16) * viewWidth;
      context.beginPath();
      context.moveTo(centerX + (x - centerX) * 0.1, floorHorizon);
      context.lineTo(x, viewHeight);
      context.stroke();
    }
    for (let band = 1; band <= 5; band += 1) {
      const y = floorHorizon + Math.pow(band / 6, 1.8) * (viewHeight - floorHorizon);
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(viewWidth, y);
      context.stroke();
    }

    drawCelestialStage(context);

    const vignette = context.createRadialGradient(
      viewWidth * 0.5,
      viewHeight * 0.48,
      shortSide * 0.16,
      viewWidth * 0.5,
      viewHeight * 0.48,
      Math.max(viewWidth, viewHeight) * 0.72,
    );
    vignette.addColorStop(0, "rgba(3, 11, 19, 0)");
    vignette.addColorStop(1, "rgba(2, 7, 14, 0.48)");
    context.fillStyle = vignette;
    context.fillRect(0, 0, viewWidth, viewHeight);
  }

  function drawSceneLayer(layer, layerContext, scene) {
    layer.width = canvas.width;
    layer.height = canvas.height;
    layerContext.setTransform(
      canvas.width / viewWidth,
      0,
      0,
      canvas.height / viewHeight,
      0,
      0,
    );

    if (scene === "resonance") {
      drawResonanceBackground(layerContext);
    } else {
      drawAmphitheaterBackground(layerContext);
    }
  }

  function drawBackground() {
    drawSceneLayer(backgroundLayer, backgroundContext, currentScene);
  }

  function drawSuspendedInstruments(context, time) {
    const shortSide = Math.min(viewWidth, viewHeight);
    const rodColors = ["#f1d58a", "#9ef2e4", "#7accdc", "#6dbbc6", "#d0e7bb"];
    [0.28, 0.5, 0.72].forEach((position, instrumentIndex) => {
      const x = viewWidth * position;
      const ceilingY = viewHeight * (instrumentIndex === 1 ? 0.06 : 0.14);
      const swing = Math.sin(time * 0.72 + instrumentIndex * 1.7) * 0.045;
      const instrumentWidth = shortSide * (instrumentIndex === 1 ? 0.13 : 0.115);
      const instrumentHeight = shortSide * (instrumentIndex === 1 ? 0.17 : 0.175);
      const cordLength = viewHeight * (instrumentIndex === 1 ? 0.06 : 0.085);

      context.strokeStyle = "rgba(213, 186, 121, 0.72)";
      context.lineWidth = Math.max(1, shortSide * 0.003);
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, ceilingY + cordLength);
      context.stroke();

      context.save();
      context.translate(x, ceilingY + cordLength);
      context.rotate(swing);
      context.strokeStyle = "rgba(225, 194, 131, 0.86)";
      context.fillStyle = "rgba(31, 68, 79, 0.92)";
      context.lineWidth = Math.max(1, shortSide * 0.004);
      context.beginPath();
      context.moveTo(-instrumentWidth * 0.5, 0);
      context.quadraticCurveTo(-instrumentWidth * 0.43, instrumentHeight * 0.72, 0, instrumentHeight);
      context.quadraticCurveTo(instrumentWidth * 0.43, instrumentHeight * 0.72, instrumentWidth * 0.5, 0);
      context.closePath();
      context.fill();
      context.stroke();

      for (let string = 0; string < 5; string += 1) {
        const stringX = -instrumentWidth * 0.38 + string * instrumentWidth * 0.19;
        const rodHeight = instrumentHeight * (0.42 + ((string + instrumentIndex) % 3) * 0.12);
        context.strokeStyle = rodColors[(string + instrumentIndex) % rodColors.length];
        context.lineWidth = Math.max(2, shortSide * 0.009);
        context.beginPath();
        context.moveTo(stringX, instrumentHeight * 0.12);
        context.lineTo(stringX, rodHeight);
        context.stroke();
      }

      context.beginPath();
      context.arc(0, instrumentHeight * 0.9, shortSide * 0.016, 0, Math.PI * 2);
      context.fillStyle = "#b8fff0";
      context.shadowColor = "#79f5e1";
      context.shadowBlur = shortSide * 0.06;
      context.fill();
      context.restore();
      context.shadowBlur = 0;
    });
  }

  function drawResonanceWaves(context, time) {
    const centerX = viewWidth * 0.5;
    const centerY = viewHeight * 0.57;
    const shortSide = Math.min(viewWidth, viewHeight);
    for (let wave = 0; wave < 4; wave += 1) {
      const phase = ((time * 0.22 + wave * 0.25) % 1 + 1) % 1;
      const radiusX = shortSide * (0.15 + phase * 0.48);
      const radiusY = shortSide * (0.035 + phase * 0.12);
      context.beginPath();
      context.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
      context.strokeStyle = `rgba(110, 244, 224, ${0.34 * (1 - phase)})`;
      context.lineWidth = Math.max(1, shortSide * 0.003);
      context.stroke();
    }

    context.beginPath();
    context.ellipse(centerX, viewHeight * 0.65, viewWidth * 0.38, shortSide * 0.045, 0, 0, Math.PI * 2);
    context.strokeStyle = "rgba(137, 255, 235, 0.3)";
    context.lineWidth = 1;
    context.stroke();
  }

  function drawChamberAnimations(context, timestamp) {
    const time = motionEnabled ? timestamp / 1000 : 0;
    drawSuspendedInstruments(context, time);
    drawResonanceWaves(context, time);
  }

  function getDiscGeometry() {
    const stageY = viewHeight * 0.625;
    const stageRadiusX = Math.min(viewWidth * 0.32, viewHeight * 0.44) * 0.82;
    const stageRadiusY = Math.min(viewHeight * 0.065, viewWidth * 0.085) * 0.57;

    return {
      centerX: viewWidth * 0.5,
      centerY: stageY - Math.min(viewHeight * 0.065, viewWidth * 0.085) * 0.05,
      outerRadius: stageRadiusX,
      perspective: Math.max(0.16, stageRadiusY / stageRadiusX),
    };
  }

  function createIndicatorGlowSprites() {
    const colors = [
      ["255, 214, 108", "#ffd66c"],
      ["132, 255, 235", "#a8fff0"],
      ["255, 224, 160", "#ffe4a0"],
      ["200, 180, 255", "#eadcff"],
    ];

    colors.forEach(([glowColor, coreColor]) => {
      const sprite = document.createElement("canvas");
      sprite.width = 24;
      sprite.height = 24;
      const spriteContext = sprite.getContext("2d");
      if (!spriteContext) {
        throw new Error("Unable to create a pitch indicator glow.");
      }

      const gradient = spriteContext.createRadialGradient(12, 12, 0, 12, 12, 12);
      gradient.addColorStop(0, `rgba(${glowColor}, 0.76)`);
      gradient.addColorStop(0.24, `rgba(${glowColor}, 0.36)`);
      gradient.addColorStop(1, `rgba(${glowColor}, 0)`);
      spriteContext.fillStyle = gradient;
      spriteContext.fillRect(0, 0, 24, 24);
      indicatorGlowSprites.push({ sprite, coreColor });
    });
  }

  function createLevelDampeners(levelIndex) {
    acousticDampeners.length = 0;
    if (levelIndex === 0) {
      acousticDampeners.push({
        discIndex: 1,
        angle: Math.PI * 0.48,
        angularSpeed: 0.48,
        arcWidth: 0.28,
        cycleDuration: 6.4,
        warningStart: 0.56,
        activeStart: 0.76,
        phase: 0.2,
        state: "dormant",
        hitFlashTimer: 0,
      });
    } else if (levelIndex === 1) {
      acousticDampeners.push(
        {
          discIndex: 0,
          angle: Math.PI * 0.5,
          angularSpeed: 0.62,
          arcWidth: 0.3,
          cycleDuration: 5.6,
          warningStart: 0.54,
          activeStart: 0.74,
          phase: 0.3,
          state: "dormant",
          hitFlashTimer: 0,
        },
        {
          discIndex: 2,
          angle: -Math.PI * 0.05,
          angularSpeed: -0.78,
          arcWidth: 0.32,
          cycleDuration: 5.6,
          warningStart: 0.54,
          activeStart: 0.74,
          phase: 2.8,
          state: "dormant",
          hitFlashTimer: 0,
        },
      );
    } else {
      acousticDampeners.push(
        {
          discIndex: 0,
          angle: Math.PI * 0.45,
          angularSpeed: 0.72,
          arcWidth: 0.32,
          cycleDuration: 5.0,
          warningStart: 0.52,
          activeStart: 0.72,
          phase: 0.3,
          state: "dormant",
          hitFlashTimer: 0,
        },
        {
          discIndex: 1,
          angle: Math.PI * 0.9,
          angularSpeed: -0.86,
          arcWidth: 0.33,
          cycleDuration: 5.0,
          warningStart: 0.52,
          activeStart: 0.72,
          phase: 1.9,
          state: "dormant",
          hitFlashTimer: 0,
        },
        {
          discIndex: 3,
          angle: 0.2,
          angularSpeed: 1.02,
          arcWidth: 0.35,
          cycleDuration: 5.0,
          warningStart: 0.52,
          activeStart: 0.72,
          phase: 3.4,
          state: "dormant",
          hitFlashTimer: 0,
        },
      );
    }
  }

  function findCollidingDampener(discIndex, targetAngle) {
    for (let i = 0; i < acousticDampeners.length; i += 1) {
      const dampener = acousticDampeners[i];
      if (dampener.discIndex !== discIndex || dampener.state !== "active") continue;
      if (Math.abs(normalizedAngleDelta(dampener.angle - targetAngle)) <= dampener.arcWidth) {
        return dampener;
      }
    }
    return null;
  }

  function getDiscPitchAngle(disc) {
    const pitchIndex = pitchNames.indexOf(disc.pitch);
    return disc.rotation + (pitchIndex / 12) * Math.PI * 2;
  }

  function emitWaveDisruption(discIndex, angle) {
    const disc = planisphereDiscs[discIndex];
    if (!disc) return;
    feedbackEffects.push({
      type: "disruption",
      discIndex,
      angle,
      age: 0,
      duration: 0.68,
    });
    emitDiscRipple(discIndex, 1.15, "#ff6d87");
  }

  function handleDampenerDisruption(discIndex, dampener, collisionAngle) {
    const disc = planisphereDiscs[discIndex];
    if (!disc) return;

    if (dampener) dampener.hitFlashTimer = 1;
    disc.dampenedTimer = 0.95;
    disc.malletStrikeTimer = 0.7;
    disc.soundingTimer = 0;
    globalDisruptionTimer = 0.95;
    soundEngine.playDampenedThud(discIndex);
    emitWaveDisruption(discIndex, collisionAngle);
    setCrystalStability(Math.max(12, crystalStability - 8));

    if (currentLevel === 0 && puzzleMessage && !portalActivationStarted) {
      puzzleMessage.textContent = `Dampener disrupted ${disc.name}! Time alignment between pulses.`;
    } else if (currentLevel > 0 && sequenceMessage && sequenceMode === "awaiting_input") {
      sequenceMessage.textContent = `Resonance dampened on Disc ${disc.roman}! Wait for the shroud to clear.`;
    }

    if (currentLevel > 0) {
      const impulseDir = discIndex % 2 === 0 ? 1 : -1;
      beamPhysics.angularVelocity += impulseDir * 0.16;
      beamPhysics.crystalVel += impulseDir * 0.22;
    }
  }

  function checkPlayerStrikeBlocked(discIndex) {
    const disc = planisphereDiscs[discIndex];
    if (!disc || portalActivationStarted || secondPortalStarted) return false;
    if (currentLevel > 0 && sequenceMode === "playing_prompt") return false;

    const topDampener = findCollidingDampener(discIndex, -Math.PI / 2);
    if (topDampener) {
      handleDampenerDisruption(discIndex, topDampener, -Math.PI / 2);
      return true;
    }

    const pitchAngle = getDiscPitchAngle(disc);
    const nodeDampener = findCollidingDampener(discIndex, pitchAngle);
    if (nodeDampener) {
      handleDampenerDisruption(discIndex, nodeDampener, pitchAngle);
      return true;
    }

    return false;
  }

  function updateDampeners(deltaTime) {
    if (portalActivationStarted || secondPortalStarted || sequenceMode === "playing_prompt") return;

    acousticDampeners.forEach((dampener) => {
      dampener.hitFlashTimer = Math.max(0, dampener.hitFlashTimer - deltaTime * 2.2);
      dampener.angle = (dampener.angle + dampener.angularSpeed * deltaTime) % (Math.PI * 2);

      const prevState = dampener.state;
      dampener.phase = (dampener.phase + deltaTime) % dampener.cycleDuration;
      const ratio = dampener.phase / dampener.cycleDuration;

      if (ratio >= dampener.activeStart) {
        dampener.state = "active";
      } else if (ratio >= dampener.warningStart) {
        dampener.state = "warning";
      } else {
        dampener.state = "dormant";
      }

      if (dampener.state === "warning" && prevState !== "warning") {
        soundEngine.playHazardWarning(dampener.discIndex);
      }

      if (dampener.state === "active") {
        const disc = planisphereDiscs[dampener.discIndex];
        if (!disc || disc.dampenedTimer > 0.15) return;

        const pitchAngle = getDiscPitchAngle(disc);
        const hitsTop = Math.abs(normalizedAngleDelta(dampener.angle - (-Math.PI / 2))) <= dampener.arcWidth;
        const hitsNode = Math.abs(normalizedAngleDelta(dampener.angle - pitchAngle)) <= dampener.arcWidth;

        if ((disc.soundingTimer > 0.25 && (hitsTop || hitsNode)) || (currentLevel === 0 && alignedDiscs[dampener.discIndex] && hitsTop)) {
          handleDampenerDisruption(dampener.discIndex, dampener, hitsTop ? -Math.PI / 2 : pitchAngle);
          if (currentLevel === 0 && alignedDiscs[dampener.discIndex]) {
            disc.targetRotation = disc.rotation + (dampener.angularSpeed >= 0 ? 0.22 : -0.22);
          }
        }
      }
    });
  }

  function updateHazardHud() {
    if (!hazardStatus || !hazardStateLabel || !hazardMeterFill) return;

    let highestState = "dormant";
    let maxRatio = 0;

    acousticDampeners.forEach((d) => {
      const ratio = d.phase / d.cycleDuration;
      if (ratio > maxRatio) maxRatio = ratio;
      if (d.state === "active") highestState = "active";
      else if (d.state === "warning" && highestState !== "active") highestState = "warning";
    });

    const isDisrupted = globalDisruptionTimer > 0.05;
    hazardStatus.classList.toggle("is-warning", !isDisrupted && highestState === "warning");
    hazardStatus.classList.toggle("is-active", !isDisrupted && highestState === "active");
    hazardStatus.classList.toggle("is-disrupted", isDisrupted);

    if (portalActivationStarted) {
      hazardStateLabel.textContent = "SILENCED";
      hazardMeterFill.style.width = "0%";
    } else if (isDisrupted) {
      hazardStateLabel.textContent = "DISRUPTED";
      hazardMeterFill.style.width = "100%";
    } else if (highestState === "active") {
      hazardStateLabel.textContent = "ACTIVE PULSE";
      hazardMeterFill.style.width = `${Math.round(maxRatio * 100)}%`;
    } else if (highestState === "warning") {
      hazardStateLabel.textContent = "WARNING";
      hazardMeterFill.style.width = `${Math.round(maxRatio * 100)}%`;
    } else {
      hazardStateLabel.textContent = "CLEAR";
      hazardMeterFill.style.width = `${Math.round(maxRatio * 100)}%`;
    }
  }

  function getTopSlotIndex(disc) {
    const rawSlot = Math.round(((-Math.PI / 2 - disc.rotation) / (Math.PI * 2)) * 12);
    return ((rawSlot % 12) + 12) % 12;
  }

  function triggerMalletStrike(discIndex, pitchName, options = {}) {
    const disc = planisphereDiscs[discIndex];
    if (!disc) return false;

    if (!options.bypassDampeners && checkPlayerStrikeBlocked(discIndex)) {
      return false;
    }

    const velocity = options.velocity ?? 0.78;
    disc.malletStrikeTimer = 1;
    disc.soundingTimer = 1;
    disc.pulseTimer = Math.max(disc.pulseTimer, 0.5 + velocity * 0.45);
    emitDiscRipple(discIndex, 0.45 + velocity * 0.55);
    soundEngine.strikeMarimba(discIndex, pitchName, options);
    return true;
  }

  function checkDiscSlotCrossings(discIndex) {
    const disc = planisphereDiscs[discIndex];
    if (!disc || gameMode !== "playing" || portalActivationStarted || secondPortalStarted) return;

    const slot = getTopSlotIndex(disc);
    if (disc.lastSlotIndex === -1) {
      disc.lastSlotIndex = slot;
      return;
    }
    if (slot === disc.lastSlotIndex) return;

    disc.lastSlotIndex = slot;
    const nowMs = Date.now();
    const speedNorm = Math.min(1, Math.abs(disc.velocity) / 4.2);

    if (slot < pitchNames.length) {
      if (nowMs - disc.lastNoteTime < 45) return;
      disc.lastNoteTime = nowMs;
      const crossedPitch = pitchNames[slot];
      const centsVariation = (Math.random() - 0.5) * 4 + Math.max(-8, Math.min(8, disc.velocity * 1.8));
      triggerMalletStrike(discIndex, crossedPitch, {
        velocity: 0.42 + speedNorm * 0.48,
        centsOffset: centsVariation,
        withMalletClick: true,
      });
    } else if (nowMs - disc.lastTickTime >= 35) {
      disc.lastTickTime = nowMs;
      soundEngine.playMechanicalTick(discIndex, speedNorm);
    }
  }

  function playPortalAwakeningChord() {
    portalChordTimers.splice(0).forEach((id) => window.clearTimeout(id));
    planisphereDiscs.forEach((disc, index) => {
      const timerId = window.setTimeout(() => {
        if (gameMode !== "playing" && gameMode !== "complete") return;
        triggerMalletStrike(index, disc.pitch, {
          velocity: 0.92,
          centsOffset: 0,
          harmonicShimmer: true,
          withMalletClick: true,
          bypassDampeners: true,
        });
        pulseDiscCard(index);
      }, index * 135);
      portalChordTimers.push(timerId);
    });
  }

  function drawDiscMallet(context, geometry, disc, discIndex, markerY, aligned, isSelected, shortSide) {
    const strikePhase = disc.malletStrikeTimer > 0 ? Math.sin(disc.malletStrikeTimer * Math.PI) : 0;
    const pivotX = geometry.centerX + shortSide * 0.036;
    const pivotY = markerY - shortSide * 0.025;
    const restAngle = -0.34;
    const strikeAngle = 0.08;
    const currentAngle = restAngle + (strikeAngle - restAngle) * strikePhase;
    const armLength = shortSide * 0.036;

    context.save();
    context.translate(pivotX, pivotY);
    context.rotate(currentAngle);

    // Brass/rosewood mallet arm
    context.strokeStyle = isSelected || strikePhase > 0.05 ? "#f5deb0" : "rgba(222, 193, 134, 0.72)";
    context.lineWidth = Math.max(1.2, shortSide * 0.003);
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(-armLength, armLength * 0.56);
    context.stroke();

    // Pivot pin
    context.fillStyle = "rgba(218, 184, 114, 0.85)";
    context.beginPath();
    context.arc(0, 0, Math.max(1.4, shortSide * 0.0035), 0, Math.PI * 2);
    context.fill();

    // Mallet head poised above the ring reticle
    const headX = -armLength;
    const headY = armLength * 0.56;
    const headRadius = Math.max(2.6, shortSide * (0.0068 + strikePhase * 0.0022));
    context.shadowColor = aligned ? "#8fffea" : disc.bright;
    context.shadowBlur = shortSide * (0.012 + strikePhase * 0.032);
    context.fillStyle = strikePhase > 0.2 ? "#fff8dc" : aligned ? "#baffec" : disc.bright;
    context.beginPath();
    context.arc(headX, headY, headRadius, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function emitDiscRipple(discIndex, strength = 1, colorOverride = null) {
    const disc = planisphereDiscs[discIndex];
    if (!disc) return;
    feedbackEffects.push({
      type: "ripple",
      discIndex,
      color: colorOverride || disc.bright,
      strength,
      age: 0,
      duration: 0.55,
    });
  }

  function emitFloatingNote(discIndex, pitchName, variant = "normal") {
    const disc = planisphereDiscs[discIndex];
    if (!disc) return;

    const geometry = getDiscGeometry();
    const shortSide = Math.min(viewWidth, viewHeight);
    const radius = geometry.outerRadius * disc.radius;
    const ellipseHeight = radius * geometry.perspective;
    const slot = pitchNames.indexOf(pitchName);
    const angle = slot >= 0 ? disc.rotation + (slot / 12) * Math.PI * 2 : -Math.PI / 2;
    const x = variant === "prompt" || variant === "match"
      ? geometry.centerX + Math.cos(angle) * radius
      : geometry.centerX;
    const y = variant === "prompt" || variant === "match"
      ? geometry.centerY + Math.sin(angle) * ellipseHeight
      : geometry.centerY - ellipseHeight;

    feedbackEffects.push({
      type: "note",
      x,
      y,
      vy: -shortSide * (variant === "error" ? 0.04 : 0.085),
      label: variant === "error" ? `✕ ${pitchName}` : `♪ ${pitchName}`,
      color: variant === "error" ? "#ff8c91" : variant === "match" ? "#baffec" : disc.bright,
      age: 0,
      duration: variant === "error" ? 0.65 : 0.85,
    });
  }

  function emitPitchSlotBeacon(discIndex, pitchName) {
    const disc = planisphereDiscs[discIndex];
    if (!disc) return;
    const slot = pitchNames.indexOf(pitchName);
    if (slot < 0) return;

    feedbackEffects.push({
      type: "beacon",
      discIndex,
      slot,
      color: disc.bright,
      age: 0,
      duration: 0.6,
    });
  }

  function emitErrorRipple(discIndex) {
    emitDiscRipple(discIndex, 1.15, "#ff7b80");
    const disc = planisphereDiscs[discIndex];
    if (disc) emitFloatingNote(discIndex, disc.pitch, "error");
  }

  function emitPhraseSuccessBurst() {
    planisphereDiscs.forEach((disc, index) => {
      emitDiscRipple(index, 1.3, "#a8fff0");
      emitAlignBurst(index);
    });
  }

  function emitAlignBurst(discIndex) {
    const disc = planisphereDiscs[discIndex];
    if (!disc) return;
    disc.alignFlashTimer = 1;
    emitDiscRipple(discIndex, 1.35);
    if (!motionEnabled) return;

    const geometry = getDiscGeometry();
    const shortSide = Math.min(viewWidth, viewHeight);
    const radius = geometry.outerRadius * disc.radius;
    const ellipseHeight = radius * geometry.perspective;
    const trackWidth = Math.max(3.5, shortSide * 0.0115);
    const originX = geometry.centerX;
    const originY = geometry.centerY - ellipseHeight - trackWidth * 0.6;

    for (let i = 0; i < 10; i += 1) {
      const angle = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const speed = shortSide * (0.08 + Math.random() * 0.12);
      feedbackEffects.push({
        type: "spark",
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.65 - shortSide * 0.02,
        color: i % 2 === 0 ? "#baffec" : disc.bright,
        size: Math.max(1.5, shortSide * 0.0045),
        age: 0,
        duration: 0.65 + Math.random() * 0.25,
      });
    }
  }

  function drawStageMechanicalTrain(context, geometry) {
    const shortSide = Math.min(viewWidth, viewHeight);
    const bezelRadius = geometry.outerRadius * 1.035;
    const bezelHeight = bezelRadius * geometry.perspective;
    const totalTravel = planisphereDiscs.reduce(
      (sum, disc, index) => sum + disc.rotation * (index % 2 === 0 ? 1 : -1),
      0,
    );

    context.save();
    context.beginPath();
    context.ellipse(geometry.centerX, geometry.centerY, bezelRadius, bezelHeight, 0, 0, Math.PI * 2);
    context.strokeStyle = "rgba(229, 195, 126, 0.24)";
    context.lineWidth = Math.max(1, shortSide * 0.003);
    context.stroke();

    for (let tooth = 0; tooth < 48; tooth += 1) {
      const angle = totalTravel * 0.25 + (tooth / 48) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const rIn = bezelRadius - shortSide * 0.005;
      const rOut = bezelRadius + (tooth % 4 === 0 ? shortSide * 0.01 : shortSide * 0.005);
      context.beginPath();
      context.moveTo(geometry.centerX + cos * rIn, geometry.centerY + sin * rIn * geometry.perspective);
      context.lineTo(geometry.centerX + cos * rOut, geometry.centerY + sin * rOut * geometry.perspective);
      context.strokeStyle = tooth % 4 === 0 ? "rgba(244, 211, 142, 0.45)" : "rgba(182, 160, 114, 0.22)";
      context.lineWidth = tooth % 4 === 0 ? 1.2 : 0.7;
      context.stroke();
    }

    const pinionRadius = Math.max(10, shortSide * 0.024);
    const flankOffset = geometry.outerRadius * 1.085;
    drawGear(
      context,
      geometry.centerX - flankOffset,
      geometry.centerY + shortSide * 0.006,
      pinionRadius,
      10,
      planisphereDiscs[0].rotation * -2.2,
    );
    drawGear(
      context,
      geometry.centerX + flankOffset,
      geometry.centerY + shortSide * 0.006,
      pinionRadius,
      10,
      planisphereDiscs[1].rotation * 2.5,
    );
    drawGear(
      context,
      geometry.centerX - flankOffset * 0.94,
      geometry.centerY - shortSide * 0.015,
      pinionRadius * 0.68,
      8,
      planisphereDiscs[2].rotation * 3.1,
    );
    drawGear(
      context,
      geometry.centerX + flankOffset * 0.94,
      geometry.centerY - shortSide * 0.015,
      pinionRadius * 0.68,
      8,
      planisphereDiscs[3].rotation * -3.6,
    );
    context.restore();
  }

  function drawEngravedNote(context, x, y, size, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle + Math.PI / 2);
    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineWidth = Math.max(1, size * 0.11);

    context.beginPath();
    context.ellipse(-size * 0.2, size * 0.16, size * 0.19, size * 0.12, -0.3, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(-size * 0.02, size * 0.12);
    context.lineTo(-size * 0.02, -size * 0.52);
    context.quadraticCurveTo(size * 0.46, -size * 0.45, size * 0.24, -size * 0.12);
    context.stroke();
    context.restore();
  }

  function drawPitchTag(context, x, y, label, color, accent, emphasized) {
    context.save();
    context.font = emphasized
      ? '700 10px "Segoe UI", Arial, sans-serif'
      : '600 8px "Segoe UI", Arial, sans-serif';
    context.textAlign = "center";
    context.textBaseline = "middle";

    if (emphasized) {
      const boxW = 16;
      const boxH = 14;
      context.fillStyle = "rgba(8, 14, 28, 0.88)";
      context.strokeStyle = accent;
      context.lineWidth = 1;
      context.beginPath();
      context.roundRect(x - boxW / 2, y - boxH / 2, boxW, boxH, 4);
      context.fill();
      context.stroke();
    } else {
      context.lineWidth = 2.5;
      context.strokeStyle = "rgba(8, 13, 25, 0.85)";
      context.strokeText(label, x, y);
    }

    context.fillStyle = color;
    context.fillText(label, x, y + 0.5);
    context.restore();
  }

  function drawFeedbackEffects(context, geometry) {
    const shortSide = Math.min(viewWidth, viewHeight);
    feedbackEffects.forEach((effect) => {
      const progress = Math.min(1, effect.age / effect.duration);
      const alpha = 1 - progress;

      if (effect.type === "ripple") {
        const disc = planisphereDiscs[effect.discIndex];
        if (!disc) return;
        const baseRadius = geometry.outerRadius * disc.radius;
        const expand = shortSide * 0.032 * progress * effect.strength;
        const rx = baseRadius + expand;
        const ry = rx * geometry.perspective;
        context.save();
        context.globalAlpha = alpha * 0.72;
        context.strokeStyle = effect.color;
        context.lineWidth = Math.max(1, shortSide * 0.004 * (1 - progress * 0.5));
        context.beginPath();
        context.ellipse(geometry.centerX, geometry.centerY, rx, ry, 0, 0, Math.PI * 2);
        context.stroke();
        context.restore();
      } else if (effect.type === "spark") {
        context.save();
        context.globalAlpha = alpha;
        context.fillStyle = effect.color;
        context.shadowColor = effect.color;
        context.shadowBlur = effect.size * 3;
        context.beginPath();
        context.arc(effect.x, effect.y, effect.size * (1 - progress * 0.4), 0, Math.PI * 2);
        context.fill();
        context.restore();
      } else if (effect.type === "beacon") {
        const disc = planisphereDiscs[effect.discIndex];
        if (!disc) return;
        const radius = geometry.outerRadius * disc.radius;
        const angle = disc.rotation + (effect.slot / 12) * Math.PI * 2;
        const x = geometry.centerX + Math.cos(angle) * radius;
        const y = geometry.centerY + Math.sin(angle) * radius * geometry.perspective;
        const ringR = shortSide * (0.012 + progress * 0.028);
        context.save();
        context.globalAlpha = alpha;
        context.strokeStyle = effect.color;
        context.shadowColor = effect.color;
        context.shadowBlur = shortSide * 0.02;
        context.lineWidth = Math.max(1.4, shortSide * 0.004);
        context.beginPath();
        context.arc(x, y, ringR, 0, Math.PI * 2);
        context.stroke();
        context.restore();
      } else if (effect.type === "note") {
        context.save();
        context.globalAlpha = alpha;
        context.font = '700 13px "Segoe UI", Arial, sans-serif';
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.lineWidth = 3;
        context.strokeStyle = "rgba(6, 12, 24, 0.9)";
        context.strokeText(effect.label, effect.x, effect.y);
        context.fillStyle = effect.color;
        context.shadowColor = effect.color;
        context.shadowBlur = 10;
        context.fillText(effect.label, effect.x, effect.y);
        context.restore();
      } else if (effect.type === "disruption") {
        const disc = planisphereDiscs[effect.discIndex];
        if (!disc) return;
        const baseRadius = geometry.outerRadius * disc.radius;
        for (let ring = 0; ring < 2; ring += 1) {
          const r = baseRadius + shortSide * (0.012 + progress * (0.045 + ring * 0.025));
          const ry = r * geometry.perspective;
          context.save();
          context.globalAlpha = alpha * (0.9 - ring * 0.25);
          context.strokeStyle = ring === 0 ? "#ff6d87" : "#c796ff";
          context.lineWidth = Math.max(1.3, shortSide * 0.004);
          context.beginPath();
          const span = 0.45 + progress * 0.22;
          const segments = 10;
          for (let s = 0; s <= segments; s += 1) {
            const frac = s / segments;
            const a = effect.angle - span + frac * span * 2;
            const jitter = (s % 2 === 0 ? 1 : -1) * shortSide * 0.008 * (1 - progress * 0.4);
            const px = geometry.centerX + Math.cos(a) * (r + jitter);
            const py = geometry.centerY + Math.sin(a) * (ry + jitter * geometry.perspective);
            if (s === 0) context.moveTo(px, py);
            else context.lineTo(px, py);
          }
          context.stroke();
          context.restore();
        }
      }
    });
  }

  function drawAcousticDampeners(context, geometry, time) {
    if (gameMode !== "playing" || portalActivationStarted || secondPortalStarted) return;
    const shortSide = Math.min(viewWidth, viewHeight);
    const trackWidth = Math.max(3.5, shortSide * 0.0115);

    acousticDampeners.forEach((dampener) => {
      const disc = planisphereDiscs[dampener.discIndex];
      if (!disc) return;

      const radius = geometry.outerRadius * disc.radius;
      const ellipseHeight = radius * geometry.perspective;
      const startAngle = dampener.angle - dampener.arcWidth;
      const endAngle = dampener.angle + dampener.arcWidth;
      const centerX = geometry.centerX + Math.cos(dampener.angle) * radius;
      const centerY = geometry.centerY + Math.sin(dampener.angle) * ellipseHeight;

      context.save();
      if (dampener.state === "dormant") {
        context.globalAlpha = 0.42;
        context.strokeStyle = "rgba(155, 136, 185, 0.55)";
        context.lineWidth = trackWidth * 0.65;
        context.beginPath();
        context.ellipse(geometry.centerX, geometry.centerY, radius, ellipseHeight, 0, startAngle, endAngle);
        context.stroke();

        context.fillStyle = "#8f7ba8";
        context.beginPath();
        context.arc(centerX, centerY, Math.max(2.5, shortSide * 0.006), 0, Math.PI * 2);
        context.fill();
      } else if (dampener.state === "warning") {
        const pulse = motionEnabled ? 0.6 + (Math.sin(time * 12) + 1) * 0.2 : 0.85;
        context.globalAlpha = pulse;
        context.strokeStyle = "#ffc45c";
        context.shadowColor = "#ffaa33";
        context.shadowBlur = shortSide * 0.022;
        context.lineWidth = trackWidth * 0.9;
        context.beginPath();
        context.ellipse(geometry.centerX, geometry.centerY, radius, ellipseHeight, 0, startAngle, endAngle);
        context.stroke();

        const leadDir = dampener.angularSpeed >= 0 ? 1 : -1;
        const trajStart = leadDir > 0 ? endAngle : startAngle - 0.36;
        const trajEnd = leadDir > 0 ? endAngle + 0.36 : startAngle;
        context.shadowBlur = 0;
        context.setLineDash([4, 4]);
        context.strokeStyle = "rgba(255, 206, 108, 0.72)";
        context.lineWidth = 1.4;
        context.beginPath();
        context.ellipse(geometry.centerX, geometry.centerY, radius, ellipseHeight, 0, trajStart, trajEnd);
        context.stroke();
        context.setLineDash([]);

        drawPitchTag(context, centerX, centerY - Math.max(10, shortSide * 0.02), "!", "#ffe39c", "#ffae42", true);
      } else {
        const flash = dampener.hitFlashTimer;
        context.globalAlpha = 0.92;
        context.strokeStyle = flash > 0.1 ? "#ff9eb2" : "#301630";
        context.lineWidth = trackWidth * (1.35 + flash * 0.35);
        context.beginPath();
        context.ellipse(geometry.centerX, geometry.centerY, radius, ellipseHeight, 0, startAngle, endAngle);
        context.stroke();

        context.strokeStyle = flash > 0.1 ? "#ffd0da" : "#ff5c7c";
        context.shadowColor = "#ff4c70";
        context.shadowBlur = shortSide * (0.024 + flash * 0.028);
        context.lineWidth = Math.max(1.6, trackWidth * 0.34);
        context.beginPath();
        context.ellipse(geometry.centerX, geometry.centerY, radius, ellipseHeight, 0, startAngle, endAngle);
        context.stroke();

        // Interference waveform teeth across the active shroud
        context.shadowBlur = 0;
        context.strokeStyle = "rgba(255, 166, 190, 0.85)";
        context.lineWidth = 1.1;
        for (let t = -3; t <= 3; t += 1) {
          const a = dampener.angle + (t / 3.5) * dampener.arcWidth;
          const wave = Math.sin(time * 22 + t * 1.4) * trackWidth * 0.55;
          const x1 = geometry.centerX + Math.cos(a) * (radius - wave);
          const y1 = geometry.centerY + Math.sin(a) * (ellipseHeight - wave * geometry.perspective);
          const x2 = geometry.centerX + Math.cos(a) * (radius + wave);
          const y2 = geometry.centerY + Math.sin(a) * (ellipseHeight + wave * geometry.perspective);
          context.beginPath();
          context.moveTo(x1, y1);
          context.lineTo(x2, y2);
          context.stroke();
        }

        drawPitchTag(context, centerX, centerY - Math.max(11, shortSide * 0.022), "⊘", "#ffd3dc", "#ff5c7c", true);
      }
      context.restore();
    });
  }

  function updateIrregularMultiHazards(deltaTime, seconds) {
    if (currentLevel === 0) return;

    const maxSimultaneousActive = currentLevel >= 2 ? 3 : 2;
    let activeCount = 0;
    const graceActive = precisionWindow.hitTimer > 0.23;

    irregularDampenerNodes.forEach((node, idx) => {
      node.angle = (node.angle + node.speed * deltaTime) % (Math.PI * 2);
      const rhythmMod = 0.8 + 0.35 * Math.sin(seconds * 0.45 + node.phase);
      const cycle = ((seconds * rhythmMod + node.phase) % 4.2 + 4.2) % 4.2;
      const patternShift = (Math.floor(seconds / 18) + idx) % 4;

      let nextState = "dormant";
      if (patternShift === 0) {
        nextState = cycle < 0.7 ? "warning" : cycle < 1.55 ? "active" : "dormant";
      } else if (patternShift === 1) {
        nextState =
          (cycle > 0.4 && cycle < 0.9) || (cycle > 1.3 && cycle < 1.9)
            ? "active"
            : cycle < 0.4
              ? "warning"
              : "dormant";
      } else if (patternShift === 2) {
        nextState = cycle < 0.85 ? "warning" : cycle < 2.2 ? "active" : "dormant";
      } else {
        nextState = cycle < 0.65 ? "warning" : cycle < 1.75 ? "active" : "dormant";
      }

      if (nextState === "active") {
        if (activeCount >= maxSimultaneousActive) {
          nextState = "warning";
        } else {
          activeCount += 1;
        }
      }
      node.state = nextState;

      if (node.state === "active" && !graceActive) {
        const disc = planisphereDiscs[node.discIndex];
        if (disc) {
          const delta = Math.abs(normalizedAngleDelta(node.angle - -Math.PI / 2));
          if (delta <= node.span * 0.75) {
            disc.dampenedTimer = Math.max(disc.dampenedTimer, 0.25);
          }
        }
      }
    });
  }

  function drawIrregularMultiHazards(context, geometry, seconds) {
    if (currentLevel === 0) return;

    context.save();
    irregularDampenerNodes.forEach((node, idx) => {
      if (node.state === "dormant") return;
      const disc = planisphereDiscs[node.discIndex];
      if (!disc) return;
      const r = geometry.outerRadius * disc.radius;
      const startA = node.angle - node.span * 0.5;
      const endA = node.angle + node.span * 0.5;
      const isActive = node.state === "active";
      const pulse = 0.55 + Math.sin(seconds * (isActive ? 14 : 6) + idx) * 0.45;

      // Check for overlapping hazard zones with other active/warning nodes
      const overlapping = irregularDampenerNodes.some(
        (other, oIdx) =>
          oIdx !== idx &&
          other.state !== "dormant" &&
          Math.abs(other.discIndex - node.discIndex) <= 1 &&
          Math.abs(normalizedAngleDelta(other.angle - node.angle)) <= 0.45,
      );

      context.strokeStyle = overlapping
        ? `rgba(255, 86, 132, ${0.55 + pulse * 0.4})`
        : isActive
          ? `rgba(255, 112, 112, ${0.5 + pulse * 0.4})`
          : `rgba(255, 198, 96, ${0.35 + pulse * 0.4})`;
      context.lineWidth = overlapping ? 6.5 : isActive ? 4.8 : 3;
      context.beginPath();
      context.ellipse(
        geometry.centerX,
        geometry.centerY,
        r,
        r * geometry.perspective,
        0,
        startA,
        endA,
      );
      context.stroke();
    });
    context.restore();
  }

  function updateMultiDiscSyncEngine(deltaTime) {
    let synced = 0;
    planisphereDiscs.forEach((disc, idx) => {
      if (isDiscAlignedToPitch(idx, disc.requiredPitch)) {
        synced += 1;
      }
    });
    multiDiscSyncState.syncedCount = synced;
    multiDiscSyncState.totalDiscs = planisphereDiscs.length;
    multiDiscSyncState.syncRatio = synced / Math.max(1, planisphereDiscs.length);
    multiDiscSyncState.isFullySynced = synced === planisphereDiscs.length;

    if (multiDiscSyncState.isFullySynced) {
      multiDiscSyncState.holdTimer += deltaTime;
      if (!multiDiscSyncState.validated && multiDiscSyncState.holdTimer >= multiDiscSyncState.requiredHold) {
        multiDiscSyncState.validated = true;
        multiDiscSyncState.pulseTimer = 1.0;
        soundEngine.playSequenceSuccess(2);
      }
    } else {
      multiDiscSyncState.holdTimer = Math.max(0, multiDiscSyncState.holdTimer - deltaTime * 1.5);
    }

    if (multiDiscSyncState.pulseTimer > 0) {
      multiDiscSyncState.pulseTimer = Math.max(0, multiDiscSyncState.pulseTimer - deltaTime);
    }
  }

  function drawMultiDiscSyncIndicators(context, geometry, seconds) {
    const count = planisphereDiscs.length;
    const ringR = 19;
    const gap = 0.14;
    const segSpan = (Math.PI * 2) / count - gap;

    context.save();
    planisphereDiscs.forEach((disc, idx) => {
      const synced = isDiscAlignedToPitch(idx, disc.requiredPitch);
      const startA = -Math.PI / 2 + idx * ((Math.PI * 2) / count) + gap * 0.5;
      context.strokeStyle = synced
        ? disc.bright
        : "rgba(180, 198, 228, 0.22)";
      context.lineWidth = synced ? 3.2 : 1.6;
      context.beginPath();
      context.arc(geometry.centerX, geometry.centerY, ringR, startA, startA + segSpan);
      context.stroke();
    });

    if (multiDiscSyncState.syncRatio > 0) {
      const resonanceAlpha =
        (0.12 + multiDiscSyncState.syncRatio * 0.25) *
        (0.85 + Math.sin(seconds * 3.2) * 0.15) +
        multiDiscSyncState.pulseTimer * 0.35;
      context.strokeStyle = `rgba(158, 255, 216, ${Math.min(0.9, resonanceAlpha)})`;
      context.lineWidth = 1.8;
      context.beginPath();
      context.arc(geometry.centerX, geometry.centerY, ringR + 5, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }

  function updateVictorySequence(deltaTime) {
    if (!victorySequenceState.active && grandSkyPortalState.active && grandSkyPortalState.progress >= 0.85) {
      victorySequenceState.active = true;
      victorySequenceState.progress = 0;
      victorySequenceState.waveRadius = 0;
      victorySequenceState.finalScore = computeFinalScore();
      saveGameProgress(victorySequenceState.finalScore);
      soundEngine.playSequenceSuccess(6);
    }
    if (victorySequenceState.active) {
      victorySequenceState.progress = Math.min(1, victorySequenceState.progress + deltaTime * 0.35);
      victorySequenceState.waveRadius = (victorySequenceState.waveRadius + deltaTime * 0.48) % 1.4;
    }
  }

  function drawVictorySequence(context, seconds) {
    if (!victorySequenceState.active) return;
    const geometry = getDiscGeometry();
    const p = victorySequenceState.progress;
    const minDim = Math.min(viewWidth, viewHeight);

    context.save();
    // 1. Celestial Energy Wave released by the crystal
    const waveR = minDim * (0.12 + victorySequenceState.waveRadius * 0.65);
    const waveAlpha = Math.max(0, 1 - victorySequenceState.waveRadius / 1.4) * 0.55 * p;
    context.strokeStyle = `rgba(158, 255, 216, ${waveAlpha})`;
    context.lineWidth = 3.2;
    context.beginPath();
    context.arc(geometry.centerX, geometry.centerY, waveR, 0, Math.PI * 2);
    context.stroke();

    // 2. Legendary Constellation illuminating the sky
    context.strokeStyle = `rgba(255, 232, 168, ${0.42 * p * (0.8 + Math.sin(seconds * 2) * 0.2)})`;
    context.lineWidth = 1.6;
    context.beginPath();
    shatteredConstellationSections.forEach((sec, idx) => {
      const s = sec.stars[0];
      if (!s) return;
      const sx = geometry.centerX + Math.cos(s.angle) * geometry.outerRadius * s.dist;
      const sy = geometry.centerY + Math.sin(s.angle) * geometry.outerRadius * s.dist * geometry.perspective;
      if (idx === 0) context.moveTo(sx, sy);
      else context.lineTo(sx, sy);
    });
    context.closePath();
    context.stroke();
    context.restore();
  }

  function updateGrandSkyPortal(deltaTime) {
    if (currentLevel < 2) return;
    if (
      !grandSkyPortalState.active &&
      ultimatePuzzleState.completed &&
      beamPhysics.crystalStabilized
    ) {
      grandSkyPortalState.active = true;
      grandSkyPortalState.progress = 0;
      soundEngine.playSequenceSuccess(5);
    }
    if (grandSkyPortalState.active && grandSkyPortalState.progress < 1) {
      grandSkyPortalState.progress = Math.min(1, grandSkyPortalState.progress + deltaTime * 0.32);
    }
  }

  function drawGrandSkyPortal(context) {
    if (!grandSkyPortalState.active || grandSkyPortalState.progress <= 0) return;
    const geometry = getDiscGeometry();
    const p = grandSkyPortalState.progress;
    const r = geometry.outerRadius * (0.55 + p * 0.85);

    context.save();
    const grad = context.createRadialGradient(
      geometry.centerX,
      geometry.centerY,
      r * 0.05,
      geometry.centerX,
      geometry.centerY,
      r,
    );
    grad.addColorStop(0, `rgba(255, 252, 236, ${0.65 * p})`);
    grad.addColorStop(0.35, `rgba(245, 207, 115, ${0.38 * p})`);
    grad.addColorStop(0.7, `rgba(158, 255, 216, ${0.24 * p})`);
    grad.addColorStop(1, "rgba(158, 255, 216, 0)");
    context.fillStyle = grad;
    context.beginPath();
    context.arc(geometry.centerX, geometry.centerY, r, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = `rgba(255, 236, 178, ${0.75 * p})`;
    context.lineWidth = 2.8;
    context.beginPath();
    context.arc(geometry.centerX, geometry.centerY, r * 0.78, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  function updateUltimatePuzzle(deltaTime) {
    ultimatePuzzleState.stages.pitchAndSequence = Boolean(sequencesCompleted);
    ultimatePuzzleState.stages.sevenDiscSync = Boolean(multiDiscSyncState.validated);
    ultimatePuzzleState.stages.hiddenConstellation = shatteredConstellationSections.every(
      (s) => s.revealed,
    );
    ultimatePuzzleState.stages.crystalAndPortal = Boolean(beamPhysics.crystalStabilized);

    const allDone = Object.values(ultimatePuzzleState.stages).every(Boolean);
    if (allDone && !ultimatePuzzleState.completed) {
      ultimatePuzzleState.completed = true;
      ultimatePuzzleState.celebrationTimer = 1.5;
      soundEngine.playSequenceSuccess(4);
    }
    if (ultimatePuzzleState.celebrationTimer > 0) {
      ultimatePuzzleState.celebrationTimer = Math.max(
        0,
        ultimatePuzzleState.celebrationTimer - deltaTime,
      );
    }
  }

  function drawUltimatePuzzleProgress(context, geometry) {
    const flags = [
      ultimatePuzzleState.stages.pitchAndSequence,
      ultimatePuzzleState.stages.sevenDiscSync,
      ultimatePuzzleState.stages.hiddenConstellation,
      ultimatePuzzleState.stages.crystalAndPortal,
    ];
    const colors = ["#f5cf73", "#9effd8", "#a4e0ff", "#ff9ec7"];
    const r = 27;

    context.save();
    flags.forEach((done, idx) => {
      const startA = -Math.PI / 2 + idx * (Math.PI / 2) + 0.1;
      const endA = startA + Math.PI / 2 - 0.2;
      context.strokeStyle = done ? colors[idx] : "rgba(180, 198, 228, 0.16)";
      context.lineWidth = done ? 2.6 : 1.2;
      context.beginPath();
      context.arc(geometry.centerX, geometry.centerY, r, startA, endA);
      context.stroke();
    });
    context.restore();
  }

  function updateFourthPortalActivation(deltaTime) {
    if (currentLevel < 2) return;
    const noActiveDampening = !planisphereDiscs.some((d) => d.dampenedTimer > 0.05);
    const allConditionsMet =
      sequencesCompleted &&
      multiDiscSyncState.validated &&
      noActiveDampening &&
      beamPhysics.crystalStabilized;

    if (!fourthPortalState.started && allConditionsMet) {
      fourthPortalState.started = true;
      fourthPortalState.progress = 0;
      soundEngine.playSequenceSuccess(3);
    }
    if (fourthPortalState.started && fourthPortalState.progress < 1) {
      fourthPortalState.progress = Math.min(1, fourthPortalState.progress + deltaTime * 0.38);
    }
  }

  function drawFourthPortalActivation(context) {
    if (!fourthPortalState.started || fourthPortalState.progress <= 0) return;
    const geometry = getDiscGeometry();
    const p = fourthPortalState.progress;
    const r = geometry.outerRadius * (0.45 + p * 0.9);

    context.save();
    const grad = context.createRadialGradient(
      geometry.centerX,
      geometry.centerY,
      r * 0.08,
      geometry.centerX,
      geometry.centerY,
      r,
    );
    grad.addColorStop(0, `rgba(255, 248, 224, ${0.55 * p})`);
    grad.addColorStop(0.45, `rgba(158, 255, 216, ${0.32 * p})`);
    grad.addColorStop(0.75, `rgba(200, 180, 255, ${0.22 * p})`);
    grad.addColorStop(1, "rgba(158, 255, 216, 0)");
    context.fillStyle = grad;
    context.beginPath();
    context.arc(geometry.centerX, geometry.centerY, r, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = `rgba(255, 232, 168, ${0.65 * p})`;
    context.lineWidth = 2.4;
    context.beginPath();
    context.arc(geometry.centerX, geometry.centerY, r * 0.62, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  function updateThirdPortalActivation(deltaTime) {
    if (currentLevel < 2) return;
    const allConstellationsRevealed = shatteredConstellationSections.every((s) => s.revealed);
    if (!thirdPortalState.started && allConstellationsRevealed && beamPhysics.crystalStabilized) {
      thirdPortalState.started = true;
      thirdPortalState.progress = 0;
      soundEngine.playSequenceSuccess(2);
    }
    if (thirdPortalState.started && thirdPortalState.progress < 1) {
      thirdPortalState.progress = Math.min(1, thirdPortalState.progress + deltaTime * 0.45);
    }
  }

  function drawThirdPortalActivation(context) {
    if (!thirdPortalState.started || thirdPortalState.progress <= 0) return;
    const geometry = getDiscGeometry();
    const p = thirdPortalState.progress;
    const r = geometry.outerRadius * (0.35 + p * 0.72);
    context.save();
    const grad = context.createRadialGradient(
      geometry.centerX,
      geometry.centerY,
      r * 0.1,
      geometry.centerX,
      geometry.centerY,
      r,
    );
    grad.addColorStop(0, `rgba(255, 198, 232, ${0.42 * p})`);
    grad.addColorStop(0.55, `rgba(140, 224, 214, ${0.26 * p})`);
    grad.addColorStop(1, "rgba(140, 224, 214, 0)");
    context.fillStyle = grad;
    context.beginPath();
    context.arc(geometry.centerX, geometry.centerY, r, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function updatePrecisionMechanics(deltaTime) {
    precisionWindow.angle = (precisionWindow.angle + precisionWindow.speed * deltaTime) % (Math.PI * 2);
    if (precisionWindow.hitTimer > 0) precisionWindow.hitTimer = Math.max(0, precisionWindow.hitTimer - deltaTime);
    if (precisionWindow.missTimer > 0) precisionWindow.missTimer = Math.max(0, precisionWindow.missTimer - deltaTime);

    if (resonanceInterruption.active) {
      resonanceInterruption.timer -= deltaTime;
      if (resonanceInterruption.timer <= 0) {
        resonanceInterruption.active = false;
        resonanceInterruption.cooldown = 14 + Math.random() * 6;
      }
    } else if (currentLevel > 0) {
      resonanceInterruption.cooldown -= deltaTime;
      if (resonanceInterruption.cooldown <= 0) {
        resonanceInterruption.active = true;
        resonanceInterruption.timer = resonanceInterruption.duration;
      }
    }
  }

  function checkPrecisionTimingHit(discIndex) {
    const disc = planisphereDiscs[discIndex];
    if (!disc) return false;
    const delta = Math.abs(normalizedAngleDelta(disc.rotation - precisionWindow.angle));
    if (delta <= precisionWindow.width * 0.5) {
      precisionWindow.hitTimer = 0.45;
      precisionWindow.streak += 1;
      disc.pulseTimer = Math.max(disc.pulseTimer, 0.45);
      return true;
    }
    precisionWindow.missTimer = 0.3;
    precisionWindow.streak = 0;
    return false;
  }

  function drawPrecisionTimingAndCountdown(context, geometry, seconds) {
    const r = geometry.outerRadius * 1.03;
    const startA = precisionWindow.angle - precisionWindow.width * 0.5;
    const endA = precisionWindow.angle + precisionWindow.width * 0.5;
    const hitBoost = precisionWindow.hitTimer > 0 ? 1 : 0;
    const missBoost = precisionWindow.missTimer > 0 ? 1 : 0;

    context.save();
    // Rotating precision timing window arc
    context.strokeStyle = hitBoost
      ? "rgba(140, 255, 214, 0.92)"
      : missBoost
        ? "rgba(255, 118, 132, 0.85)"
        : "rgba(164, 224, 255, 0.55)";
    context.lineWidth = hitBoost ? 5 : 3.2;
    context.beginPath();
    context.ellipse(
      geometry.centerX,
      geometry.centerY,
      r,
      r * geometry.perspective,
      0,
      startA,
      endA,
    );
    context.stroke();

    // Rhythmic beat ring pulse
    const beatPhase = (seconds * 1.5) % 1;
    context.strokeStyle = `rgba(245, 207, 115, ${(1 - beatPhase) * 0.18})`;
    context.lineWidth = 1.2;
    context.beginPath();
    context.ellipse(
      geometry.centerX,
      geometry.centerY,
      geometry.outerRadius * (0.98 + beatPhase * 0.08),
      geometry.outerRadius * (0.98 + beatPhase * 0.08) * geometry.perspective,
      0,
      0,
      Math.PI * 2,
    );
    context.stroke();

    // Visual countdown arc during temporary resonance interruption
    if (resonanceInterruption.active) {
      const frac = Math.max(0, resonanceInterruption.timer / resonanceInterruption.duration);
      context.strokeStyle = "rgba(255, 126, 148, 0.78)";
      context.lineWidth = 3;
      context.beginPath();
      context.arc(
        geometry.centerX,
        geometry.centerY,
        26,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * frac,
      );
      context.stroke();
    }
    context.restore();
  }

  function isDiscAlignedToPitch(discIndex, targetPitch) {
    const disc = planisphereDiscs[discIndex];
    if (!disc) return false;
    const pitchIndex = pitchNames.indexOf(targetPitch);
    if (pitchIndex === -1) return false;
    const targetRotation = -Math.PI / 2 - (pitchIndex / 12) * Math.PI * 2;
    const error = Math.abs(normalizedAngleDelta(disc.rotation - targetRotation));
    return disc.pitch === targetPitch && error <= 0.22;
  }

  function updateConstellationReconstruction(deltaTime) {
    shatteredConstellationSections.forEach((section) => {
      if (!section.revealed) {
        const solved = section.validCombinations.some((combo) =>
          combo.every((req) => isDiscAlignedToPitch(req.discIndex, req.pitch)),
        );
        if (solved) {
          section.revealed = true;
          section.revealProgress = motionEnabled ? 0.05 : 1;
          soundEngine.playSequenceSuccess(1);
        }
      } else if (section.revealProgress < 1) {
        section.revealProgress = Math.min(1, section.revealProgress + deltaTime * 1.4);
      }
    });
  }

  function drawShatteredConstellation(context, geometry, seconds) {
    shatteredConstellationSections.forEach((section) => {
      const points = section.stars.map((s) => ({
        x: geometry.centerX + Math.cos(s.angle) * geometry.outerRadius * s.dist,
        y: geometry.centerY + Math.sin(s.angle) * geometry.outerRadius * s.dist * geometry.perspective,
      }));

      context.save();
      // Hidden connections (faint dashed before reveal, luminous solid when revealed)
      section.connections.forEach(([aIdx, bIdx]) => {
        const a = points[aIdx];
        const b = points[bIdx];
        if (!a || !b) return;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        if (section.revealed) {
          context.setLineDash([]);
          context.strokeStyle = `rgba(${section.color}, ${0.35 + 0.65 * section.revealProgress})`;
          context.lineWidth = 1.8 + section.revealProgress * 1.2;
        } else {
          context.setLineDash([3, 6]);
          context.strokeStyle = `rgba(${section.color}, 0.18)`;
          context.lineWidth = 1;
        }
        context.stroke();
      });
      context.setLineDash([]);

      // Disconnected stars & alignment target rings
      points.forEach((pt, idx) => {
        const pulse = 0.7 + Math.sin(seconds * 2.2 + idx * 1.1) * 0.3;
        const r = section.revealed ? 3.5 + section.revealProgress * 1.5 : 2.4;
        context.fillStyle = `rgba(${section.color}, ${section.revealed ? 0.95 : 0.45 * pulse})`;
        context.beginPath();
        context.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        context.fill();

        if (!section.revealed) {
          context.strokeStyle = `rgba(${section.color}, ${0.28 * pulse})`;
          context.lineWidth = 1;
          context.beginPath();
          context.arc(pt.x, pt.y, r + 4, 0, Math.PI * 2);
          context.stroke();
        }
      });
      context.restore();
    });
  }

  function drawNetworkConnections(context, geometry, seconds) {
    const selectedRules = discCouplingRules[selectedDiscIndex] || [];
    if (!selectedRules.length && !activeNetworkLinks.length) return;

    const sourceDisc = planisphereDiscs[selectedDiscIndex];
    if (!sourceDisc) return;

    context.save();
    selectedRules.forEach(({ target, ratio }, idx) => {
      const targetDisc = planisphereDiscs[target];
      if (!targetDisc) return;
      const angle = -Math.PI * 0.25 + idx * 0.72;
      const r1 = geometry.outerRadius * sourceDisc.radius;
      const r2 = geometry.outerRadius * targetDisc.radius;
      const x1 = geometry.centerX + Math.cos(angle) * r1;
      const y1 = geometry.centerY + Math.sin(angle) * r1 * geometry.perspective;
      const x2 = geometry.centerX + Math.cos(angle) * r2;
      const y2 = geometry.centerY + Math.sin(angle) * r2 * geometry.perspective;

      const activeLink = activeNetworkLinks.find(
        (l) => l.from === selectedDiscIndex && l.to === target,
      );
      const pulseBoost = activeLink ? Math.min(1, activeLink.timer / 0.7) : 0;
      const isPositive = ratio > 0;
      const baseColor = isPositive ? "140, 224, 214" : "245, 207, 115";

      context.strokeStyle = `rgba(${baseColor}, ${0.32 + pulseBoost * 0.55})`;
      context.lineWidth = 1.6 + pulseBoost * 1.8;
      context.setLineDash([4, 4]);
      context.lineDashOffset = -seconds * 18 * Math.sign(ratio);
      context.beginPath();
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
      context.stroke();
      context.setLineDash([]);

      // Gear ratio pill at midpoint
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      const label = `${ratio > 0 ? "+" : ""}${ratio}×`;
      context.fillStyle = "rgba(12, 18, 36, 0.86)";
      context.strokeStyle = `rgba(${baseColor}, 0.65)`;
      context.lineWidth = 1;
      context.beginPath();
      context.roundRect(mx - 18, my - 9, 36, 18, 6);
      context.fill();
      context.stroke();

      context.fillStyle = `rgba(${baseColor}, 0.95)`;
      context.font = "600 10px ui-monospace, SFMono-Regular, Menlo, monospace";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(label, mx, my + 0.5);
    });
    context.restore();
  }

  function drawPlanisphere(context, timestamp) {
    const geometry = getDiscGeometry();
    const shortSide = Math.min(viewWidth, viewHeight);
    const time = timestamp / 1000;

    drawStageMechanicalTrain(context, geometry);
    drawShatteredConstellation(context, geometry, time);
    drawPrecisionTimingAndCountdown(context, geometry, time);
    drawIrregularMultiHazards(context, geometry, time);
    drawMultiDiscSyncIndicators(context, geometry, time);
    drawUltimatePuzzleProgress(context, geometry);
    drawNetworkConnections(context, geometry, time);

    if (currentLevel === 0 && gameMode === "playing") {
      const alignedCount = alignedDiscs.filter(Boolean).length;
      if (alignedCount > 0) {
        const outerMarkerY =
          geometry.centerY -
          geometry.outerRadius * planisphereDiscs[0].radius * geometry.perspective -
          Math.max(3.5, shortSide * 0.0115) * 0.6;
        context.save();
        const beamGrad = context.createLinearGradient(0, outerMarkerY, 0, geometry.centerY);
        beamGrad.addColorStop(0, "rgba(152, 255, 232, 0.08)");
        beamGrad.addColorStop(0.5, `rgba(143, 255, 234, ${0.14 + alignedCount * 0.09})`);
        beamGrad.addColorStop(1, `rgba(186, 255, 242, ${0.22 + alignedCount * 0.1})`);
        context.strokeStyle = beamGrad;
        context.lineWidth = Math.max(1.5, shortSide * (0.003 + alignedCount * 0.001));
        context.beginPath();
        context.moveTo(geometry.centerX, outerMarkerY);
        context.lineTo(geometry.centerX, geometry.centerY);
        context.stroke();
        context.restore();
      }
    }

    planisphereDiscs.forEach((disc, discIndex) => {
      const radius = geometry.outerRadius * disc.radius;
      const ellipseHeight = radius * geometry.perspective;
      const trackWidth = Math.max(3.5, shortSide * 0.0115);
      const isSelected = discIndex === selectedDiscIndex;
      const isHovered = discIndex === hoveredDiscIndex;
      const isDragging = discIndex === activeDiscIndex;
      const highlighted = isSelected || isHovered || isDragging;
      const aligned = currentLevel === 0 && alignedDiscs[discIndex];
      const selectedPitchIndex = pitchNames.indexOf(disc.pitch);

      if (isSelected) {
        context.save();
        const selectionPulse = motionEnabled ? 0.8 + Math.sin(time * 3.4) * 0.2 : 1;
        context.globalAlpha = 0.62 * selectionPulse;
        context.strokeStyle = disc.bright;
        context.shadowColor = disc.bright;
        context.shadowBlur = shortSide * 0.026;
        context.lineWidth = Math.max(1.5, shortSide * 0.004);
        context.beginPath();
        context.ellipse(
          geometry.centerX,
          geometry.centerY,
          radius + trackWidth * 0.92,
          ellipseHeight + trackWidth * 0.92,
          0,
          0,
          Math.PI * 2,
        );
        context.stroke();
        context.restore();
      }

      const metal = context.createLinearGradient(
        geometry.centerX,
        geometry.centerY - ellipseHeight,
        geometry.centerX,
        geometry.centerY + ellipseHeight,
      );
      metal.addColorStop(0, disc.bright);
      metal.addColorStop(0.28, disc.color);
      metal.addColorStop(0.58, "#292b34");
      metal.addColorStop(1, disc.color);

      context.beginPath();
      context.ellipse(
        geometry.centerX,
        geometry.centerY,
        radius + trackWidth * 0.55,
        ellipseHeight + trackWidth * 0.55,
        0,
        0,
        Math.PI * 2,
      );
      context.ellipse(
        geometry.centerX,
        geometry.centerY,
        radius - trackWidth * 0.55,
        ellipseHeight - trackWidth * 0.55,
        0,
        0,
        Math.PI * 2,
      );
      context.fillStyle = metal;
      context.fill("evenodd");

      for (let bar = 0; bar < 12; bar += 1) {
        const startAngle = disc.rotation + ((bar + 0.08) / 12) * Math.PI * 2;
        const endAngle = disc.rotation + ((bar + 0.92) / 12) * Math.PI * 2;
        context.beginPath();
        context.ellipse(
          geometry.centerX,
          geometry.centerY,
          radius,
          ellipseHeight,
          0,
          startAngle,
          endAngle,
        );
        context.strokeStyle = bar % 2 === 0
          ? "rgba(255, 240, 200, 0.2)"
          : "rgba(18, 25, 42, 0.32)";
        context.lineWidth = trackWidth * 0.48;
        context.stroke();
      }

      context.beginPath();
      context.ellipse(
        geometry.centerX,
        geometry.centerY,
        radius + trackWidth * 0.55,
        ellipseHeight + trackWidth * 0.55,
        0,
        0,
        Math.PI * 2,
      );
      context.strokeStyle = aligned
        ? "#baffec"
        : highlighted
          ? disc.bright
          : "rgba(244, 215, 159, 0.58)";
      context.lineWidth = isSelected ? 2 : highlighted ? 1.5 : 0.95;
      context.stroke();
      context.beginPath();
      context.ellipse(
        geometry.centerX,
        geometry.centerY,
        radius - trackWidth * 0.55,
        ellipseHeight - trackWidth * 0.55,
        0,
        0,
        Math.PI * 2,
      );
      context.strokeStyle = "rgba(17, 24, 38, 0.9)";
      context.lineWidth = 1;
      context.stroke();

      if (isSelected) {
        const bracketSpan = 0.26;
        [0, Math.PI].forEach((baseAngle) => {
          context.beginPath();
          context.ellipse(
            geometry.centerX,
            geometry.centerY,
            radius + trackWidth * 1.12,
            ellipseHeight + trackWidth * 1.12,
            0,
            baseAngle - bracketSpan,
            baseAngle + bracketSpan,
          );
          context.strokeStyle = "#fff4cf";
          context.lineWidth = 1.6;
          context.stroke();
        });
      }

      if (Math.abs(disc.velocity) > 0.08) {
        const pitchAngle = disc.rotation + (selectedPitchIndex / 12) * Math.PI * 2;
        const wakeSpan = Math.min(0.68, Math.abs(disc.velocity) * 0.24);
        const dir = Math.sign(disc.velocity);
        const startWake = dir > 0 ? pitchAngle - wakeSpan : pitchAngle;
        const endWake = dir > 0 ? pitchAngle : pitchAngle + wakeSpan;
        context.save();
        context.globalAlpha = Math.min(0.85, Math.abs(disc.velocity) * 0.35);
        context.strokeStyle = disc.pitchColor;
        context.lineWidth = Math.max(2, trackWidth * 0.52);
        context.beginPath();
        context.ellipse(geometry.centerX, geometry.centerY, radius, ellipseHeight, 0, startWake, endWake);
        context.stroke();
        context.restore();
      }

      for (let tick = 0; tick < 36; tick += 1) {
        const angle = disc.rotation + (tick / 36) * Math.PI * 2;
        const major = tick % 3 === 0;
        const tickLength = major ? trackWidth * 0.72 : trackWidth * 0.34;
        const directionX = Math.cos(angle);
        const directionY = Math.sin(angle) * geometry.perspective;
        const directionLength = Math.hypot(directionX, directionY);
        const centerX = geometry.centerX + directionX * radius;
        const centerY = geometry.centerY + directionY * radius;
        const halfLength = tickLength / 2;

        context.beginPath();
        context.moveTo(
          centerX - (directionX / directionLength) * halfLength,
          centerY - (directionY / directionLength) * halfLength,
        );
        context.lineTo(
          centerX + (directionX / directionLength) * halfLength,
          centerY + (directionY / directionLength) * halfLength,
        );
        context.strokeStyle = major ? disc.bright : "rgba(255, 231, 184, 0.5)";
        context.lineWidth = major ? 1.25 : 0.75;
        context.stroke();
      }

      for (let symbol = 0; symbol < disc.glyphs; symbol += 1) {
        const angle = disc.rotation + ((symbol + 0.5) / disc.glyphs) * Math.PI * 2;
        const symbolRadius = radius + trackWidth * 0.14;
        drawEngravedNote(
          context,
          geometry.centerX + Math.cos(angle) * symbolRadius,
          geometry.centerY + Math.sin(angle) * symbolRadius * geometry.perspective,
          Math.max(5.5, shortSide * 0.018),
          angle,
          highlighted ? disc.bright : "rgba(246, 225, 185, 0.72)",
        );
      }

      for (let slot = 0; slot < 12; slot += 1) {
        const angle = disc.rotation + (slot / 12) * Math.PI * 2;
        const x = geometry.centerX + Math.cos(angle) * radius;
        const y = geometry.centerY + Math.sin(angle) * radius * geometry.perspective;
        const isPitchSlot = slot < pitchNames.length;
        const slotPitch = isPitchSlot ? pitchNames[slot] : null;
        const selectedPitch = slot === selectedPitchIndex;
        const glowSize = shortSide * (selectedPitch ? 0.055 + disc.pulseTimer * 0.028 : 0.036);
        const pulse = 0.65 + (Math.sin(time * 2.6 + slot + discIndex) + 1) * 0.17;

        if (selectedPitch || (isPitchSlot && slot % 3 === 0)) {
          context.globalAlpha = selectedPitch ? Math.min(1, pulse + 0.25) : pulse * 0.55;
          context.drawImage(
            indicatorGlowSprites[discIndex].sprite,
            x - glowSize / 2,
            y - glowSize / 2,
            glowSize,
            glowSize,
          );
        }

        context.globalAlpha = highlighted ? 1 : 0.82;
        context.beginPath();
        context.arc(
          x,
          y,
          Math.max(1.5, shortSide * (selectedPitch ? 0.0072 : isPitchSlot ? 0.0044 : 0.0028)),
          0,
          Math.PI * 2,
        );
        context.fillStyle = selectedPitch
          ? aligned
            ? "#baffec"
            : "#fff5d2"
          : isPitchSlot
            ? disc.pitchColor
            : "rgba(235, 215, 175, 0.45)";
        context.fill();

        if (selectedPitch) {
          context.beginPath();
          context.arc(x, y, Math.max(4, shortSide * 0.011), 0, Math.PI * 2);
          context.strokeStyle = aligned ? "#baffec" : disc.bright;
          context.lineWidth = 1.15;
          context.stroke();

          if (gameMode === "playing") {
            drawPitchTag(
              context,
              x,
              y - Math.max(11, shortSide * 0.022),
              slotPitch,
              aligned ? "#baffec" : "#fff4cf",
              aligned ? "#8fffea" : disc.bright,
              true,
            );
          }
        } else if (isPitchSlot && isSelected && gameMode === "playing") {
          drawPitchTag(
            context,
            x,
            y - Math.max(8, shortSide * 0.015),
            slotPitch,
            "rgba(236, 224, 195, 0.8)",
            disc.bright,
            false,
          );
        }
      }

      const markerY = geometry.centerY - ellipseHeight - trackWidth * 0.65;
      const markerSize = Math.max(4, shortSide * (aligned ? 0.0155 : 0.0135)) * (1 + disc.alignFlashTimer * 0.35);
      const targetRot = -Math.PI / 2 - (selectedPitchIndex / 12) * Math.PI * 2;
      const alignError = Math.abs(normalizedAngleDelta(disc.rotation - targetRot));
      const nearAlign =
        currentLevel === 0 &&
        disc.pitch === disc.requiredPitch &&
        !aligned &&
        alignError < 0.6;

      context.save();
      context.translate(geometry.centerX, markerY);
      context.rotate(Math.PI / 4);
      context.globalAlpha = aligned ? 1 : nearAlign ? 0.92 : 0.78;
      context.shadowColor = aligned ? "#8fffea" : nearAlign ? "#fff3b8" : disc.bright;
      context.shadowBlur = aligned
        ? shortSide * (0.036 + disc.alignFlashTimer * 0.03)
        : nearAlign
          ? shortSide * 0.022
          : shortSide * 0.012;
      context.fillStyle = aligned ? "#baffec" : nearAlign ? "#fff0b5" : disc.bright;
      context.fillRect(-markerSize / 2, -markerSize / 2, markerSize, markerSize);
      context.shadowBlur = 0;
      context.strokeStyle = "rgba(255, 247, 215, 0.92)";
      context.lineWidth = 0.85;
      context.strokeRect(-markerSize / 2, -markerSize / 2, markerSize, markerSize);
      context.restore();

      if (gameMode === "playing") {
        drawDiscMallet(context, geometry, disc, discIndex, markerY, aligned, isSelected, shortSide);
      }
    });

    drawAcousticDampeners(context, geometry, time);
    drawFeedbackEffects(context, geometry);
    context.globalAlpha = 1;
  }

  function resetBeamPhysics(levelIndex = 1) {
    beamPhysics.angle = levelIndex === 2 ? -0.14 : 0.11;
    beamPhysics.angularVelocity = 0;
    beamPhysics.crystalPos = levelIndex === 2 ? -0.44 : 0.36;
    beamPhysics.crystalVel = 0;
    beamPhysics.counterweightOffset = 0;
    beamPhysics.userTiltInput = 0;
    beamPhysics.discMomentum = 0;
    beamPhysics.stabilityHoldTimer = 0;
    beamPhysics.crystalStabilized = false;
    beamPhysics.stabilityScore = 62;
    beamPhysics.trail.length = 0;
    if (counterweightSlider) counterweightSlider.value = "0";
  }

  function nudgeBeamBalance(direction) {
    if (currentLevel === 0 || gameMode !== "playing" || secondPortalStarted) return;
    beamPhysics.angularVelocity += direction * 0.32;
    beamPhysics.counterweightOffset = Math.max(
      -1,
      Math.min(1, beamPhysics.counterweightOffset + direction * 0.12),
    );
    if (counterweightSlider) {
      counterweightSlider.value = String(Math.round(beamPhysics.counterweightOffset * 100));
    }
    updateBalanceHud();
  }

  function centerBeamCounterweight() {
    if (currentLevel === 0 || gameMode !== "playing" || secondPortalStarted) return;
    beamPhysics.counterweightOffset = 0;
    beamPhysics.angularVelocity *= 0.4;
    if (counterweightSlider) counterweightSlider.value = "0";
    updateBalanceHud();
  }

  function updateBeamPhysics(deltaTime) {
    if (currentLevel === 0 || secondPortalStarted) return;

    const inertiaWeights = [1.3, 1.0, 0.78, 0.58, 0.42, 0.3, 0.22];
    let netDiscMomentum = 0;
    let discWeightTorque = 0;
    planisphereDiscs.forEach((disc, idx) => {
      netDiscMomentum += disc.velocity * inertiaWeights[idx];
      discWeightTorque += Math.sin(disc.rotation) * inertiaWeights[idx] * 0.055;
    });
    beamPhysics.discMomentum = netDiscMomentum;

    const crystalTorque =
      beamPhysics.crystalPos * ((currentLevel >= 2 ? 1.65 : 1.35) + Math.abs(beamPhysics.crystalPos) * 0.45);
    const crystalMomentumTorque = beamPhysics.crystalVel * 0.28;
    const counterweightTorque = beamPhysics.counterweightOffset * (currentLevel >= 2 ? 2.25 : 1.95);
    const momentumTorque = Math.max(-0.85, Math.min(0.85, netDiscMomentum * 0.16));
    const envTime = performance.now() / 1000;
    const environmentalForce =
      currentLevel >= 2
        ? Math.sin(envTime * 0.95) * 0.28 + Math.cos(envTime * 1.7) * 0.14
        : Math.sin(envTime * 0.72) * 0.12;
    const baseAngleShift =
      currentLevel >= 2 ? Math.sin(envTime * 0.55) * 0.06 : Math.sin(envTime * 0.4) * 0.02;
    const springTorque = -(beamPhysics.angle - baseAngleShift) * 2.2;
    const activeTiltTorque = beamPhysics.userTiltInput * (currentLevel >= 2 ? 2.65 : 2.1);
    const alpha =
      crystalTorque +
      crystalMomentumTorque +
      counterweightTorque +
      discWeightTorque +
      momentumTorque +
      environmentalForce +
      springTorque +
      activeTiltTorque -
      beamPhysics.angularVelocity * 3.5;

    beamPhysics.angularVelocity += alpha * deltaTime;
    beamPhysics.angle = Math.max(-0.4, Math.min(0.4, beamPhysics.angle + beamPhysics.angularVelocity * deltaTime));

    const crystalAccel =
      Math.sin(beamPhysics.angle) * 3.6 -
      beamPhysics.crystalPos * 0.35 -
      beamPhysics.crystalVel * 2.2;
    beamPhysics.crystalVel += crystalAccel * deltaTime;
    beamPhysics.crystalPos += beamPhysics.crystalVel * deltaTime;

    if (beamPhysics.crystalPos > 0.94) {
      beamPhysics.crystalPos = 0.94;
      beamPhysics.crystalVel *= -0.35;
    } else if (beamPhysics.crystalPos < -0.94) {
      beamPhysics.crystalPos = -0.94;
      beamPhysics.crystalVel *= -0.35;
    }

    if (Math.abs(beamPhysics.crystalVel) > 0.03) {
      beamPhysics.trail.push({ pos: beamPhysics.crystalPos, age: 0 });
      if (beamPhysics.trail.length > 10) beamPhysics.trail.shift();
    }
    for (let i = beamPhysics.trail.length - 1; i >= 0; i -= 1) {
      beamPhysics.trail[i].age += deltaTime;
      if (beamPhysics.trail[i].age > 0.45) beamPhysics.trail.splice(i, 1);
    }

    const posFactor = 1 - Math.min(1, Math.abs(beamPhysics.crystalPos) / 0.85);
    const angleFactor = 1 - Math.min(1, Math.abs(beamPhysics.angle) / 0.34);
    const velFactor =
      1 - Math.min(1, (Math.abs(beamPhysics.crystalVel) + Math.abs(beamPhysics.angularVelocity)) / 1.4);
    beamPhysics.stabilityScore = Math.round((posFactor * 0.5 + angleFactor * 0.35 + velFactor * 0.15) * 100);
    setCrystalStability(beamPhysics.stabilityScore);

    const inEquilibrium = isBeamInEquilibrium();

    if (inEquilibrium) {
      beamPhysics.stabilityHoldTimer = Math.min(
        beamPhysics.holdRequired,
        beamPhysics.stabilityHoldTimer + deltaTime,
      );
      if (beamPhysics.stabilityHoldTimer >= beamPhysics.holdRequired) {
        if (!beamPhysics.crystalStabilized) {
          beamPhysics.crystalStabilized = true;
          soundEngine.playMalletActivation(1, 0.85);
        }
      }
    } else {
      beamPhysics.stabilityHoldTimer = Math.max(0, beamPhysics.stabilityHoldTimer - deltaTime * 0.85);
      if (Math.abs(beamPhysics.crystalPos) > 0.35 || Math.abs(beamPhysics.angle) > 0.18) {
        beamPhysics.crystalStabilized = false;
      }
    }
  }

  function isBeamInEquilibrium() {
    return (
      Math.abs(beamPhysics.crystalPos) <= 0.19 &&
      Math.abs(beamPhysics.angle) <= 0.095 &&
      Math.abs(beamPhysics.crystalVel) <= 0.24 &&
      Math.abs(beamPhysics.angularVelocity) <= 0.16
    );
  }

  function updateBalanceHud() {
    if (!balanceConsole || currentLevel === 0) return;

    const tiltDeg = (beamPhysics.angle * 180) / Math.PI;
    const beamReady = beamPhysics.crystalStabilized && isBeamInEquilibrium();
    if (beamTiltReadout) {
      const sign = tiltDeg >= 0 ? "+" : "";
      beamTiltReadout.textContent = `TILT ${sign}${tiltDeg.toFixed(1)}°`;
    }
    if (crystalOffsetReadout) {
      const pos = beamPhysics.crystalPos;
      if (Math.abs(pos) < 0.05) {
        crystalOffsetReadout.textContent = "POS CENTER";
      } else {
        crystalOffsetReadout.textContent = `POS ${pos >= 0 ? "+" : ""}${pos.toFixed(2)}`;
      }
    }
    if (balanceCrystalPip) {
      const pct = ((beamPhysics.crystalPos + 1) / 2) * 100;
      balanceCrystalPip.style.left = `${Math.max(4, Math.min(96, pct)).toFixed(1)}%`;
    }
    if (balanceCounterweightPip) {
      const cwPct = ((beamPhysics.counterweightOffset + 1) / 2) * 100;
      balanceCounterweightPip.style.left = `${Math.max(4, Math.min(96, cwPct)).toFixed(1)}%`;
    }
    if (stabilizeHoldFill) {
      const holdPct = (beamPhysics.stabilityHoldTimer / beamPhysics.holdRequired) * 100;
      stabilizeHoldFill.style.width = `${Math.round(holdPct)}%`;
    }

    balanceConsole.classList.toggle("is-stabilized", beamReady);
    if (balanceStateBadge) {
      balanceStateBadge.textContent = secondPortalStarted
        ? secondPortalActivated
          ? "✦ PORTAL OPEN"
          : "✦ OPENING..."
        : beamReady
          ? "✦ STABILIZED"
          : Math.abs(beamPhysics.crystalPos) <= 0.19
            ? "LOCKING..."
            : "BALANCING";
    }

    if (gateSequencesPill) {
      const totalRounds = getActiveSequenceRounds().length;
      const doneCount = sequencesCompleted ? totalRounds : sequenceRoundIndex;
      gateSequencesPill.textContent = sequencesCompleted
        ? "SEQ ✓ READY"
        : `SEQ ${doneCount}/${totalRounds}`;
      gateSequencesPill.classList.toggle("is-ready", sequencesCompleted);
    }
    if (gateCrystalPill) {
      gateCrystalPill.textContent = beamReady ? "BEAM ✓ READY" : "BEAM ···";
      gateCrystalPill.classList.toggle("is-ready", beamReady);
    }
  }

  function checkSecondPortalAwakening(deltaTime) {
    if (currentLevel === 0) return;

    if (secondPortalStarted) {
      secondPortalTimer += deltaTime;
      if (secondPortalTimer >= 3.0 && !secondPortalActivated) {
        secondPortalActivated = true;
        gameMode = "complete";
        configureCompletionScreen("sequence");
        showOverlay("completion-screen");
      }
      return;
    }

    if (
      sequencesCompleted &&
      beamPhysics.crystalStabilized &&
      isBeamInEquilibrium() &&
      sequenceMode !== "free_play"
    ) {
      secondPortalStarted = true;
      secondPortalTimer = 0;
      activePointerId = null;
      activeDiscIndex = -1;
      canvas.classList.remove("disc-dragging");
      planisphereDiscs.forEach((disc) => {
        disc.holdDirection = 0;
      });
      if (sequenceMessage) {
        sequenceMessage.textContent = "Crystal stabilized & sequences mastered! The Second Portal awakens...";
      }
      playPortalAwakeningChord();
      emitPhraseSuccessBurst();
      updateBalanceHud();
    }
  }

  function drawTiltingBalanceBeam(context, timestamp) {
    if (currentLevel === 0 || gameMode !== "playing") return;

    const shortSide = Math.min(viewWidth, viewHeight);
    const centerX = viewWidth * 0.5;
    const centerY = viewHeight * 0.445;
    const halfLen = Math.min(viewWidth * 0.19, shortSide * 0.28);
    const time = timestamp / 1000;
    const stabilized = beamPhysics.crystalStabilized;

    context.save();
    context.translate(centerX, centerY);

    if (Math.abs(beamPhysics.discMomentum) > 0.15) {
      const momDir = Math.sign(beamPhysics.discMomentum);
      const momSpan = Math.min(Math.PI * 0.75, Math.abs(beamPhysics.discMomentum) * 0.25);
      const startA = momDir > 0 ? -Math.PI / 2 - momSpan : -Math.PI / 2;
      const endA = momDir > 0 ? -Math.PI / 2 : -Math.PI / 2 + momSpan;
      context.save();
      context.strokeStyle = "rgba(140, 240, 224, 0.62)";
      context.lineWidth = Math.max(1.5, shortSide * 0.004);
      context.beginPath();
      context.arc(0, 0, shortSide * 0.052, startA, endA);
      context.stroke();
      context.restore();
    }

    const fulcrumHeight = shortSide * 0.044;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(-fulcrumHeight * 0.55, fulcrumHeight);
    context.lineTo(fulcrumHeight * 0.55, fulcrumHeight);
    context.closePath();
    context.fillStyle = "rgba(28, 43, 62, 0.9)";
    context.fill();
    context.strokeStyle = stabilized ? "#a8fff0" : "rgba(230, 197, 118, 0.78)";
    context.lineWidth = 1.4;
    context.stroke();

    context.save();
    context.rotate(beamPhysics.angle);

    const zoneHalf = halfLen * 0.19;
    context.fillStyle = stabilized
      ? "rgba(128, 255, 226, 0.26)"
      : "rgba(114, 224, 214, 0.14)";
    context.fillRect(-zoneHalf, -shortSide * 0.012, zoneHalf * 2, shortSide * 0.024);
    context.strokeStyle = stabilized ? "#baffec" : "rgba(140, 224, 214, 0.55)";
    context.lineWidth = 1;
    context.strokeRect(-zoneHalf, -shortSide * 0.012, zoneHalf * 2, shortSide * 0.024);

    const beamGrad = context.createLinearGradient(-halfLen, 0, halfLen, 0);
    beamGrad.addColorStop(0, "#755830");
    beamGrad.addColorStop(0.5, stabilized ? "#9ff6e4" : "#f0cb78");
    beamGrad.addColorStop(1, "#755830");
    context.strokeStyle = beamGrad;
    context.lineWidth = Math.max(3.5, shortSide * 0.009);
    context.beginPath();
    context.moveTo(-halfLen, 0);
    context.lineTo(halfLen, 0);
    context.stroke();

    [-0.78, -0.44, 0.44, 0.78].forEach((posFactor, idx) => {
      const nx = posFactor * halfLen;
      const disc = planisphereDiscs[idx];
      const weightRadius = Math.max(2.6, shortSide * 0.006);
      context.beginPath();
      context.arc(nx, 0, weightRadius, 0, Math.PI * 2);
      context.fillStyle = disc ? disc.bright : "#e8c878";
      context.fill();
    });

    const cwX = beamPhysics.counterweightOffset * halfLen * 0.88;
    context.fillStyle = "#f5cf73";
    context.beginPath();
    context.moveTo(cwX, shortSide * 0.012);
    context.lineTo(cwX - shortSide * 0.008, shortSide * 0.026);
    context.lineTo(cwX + shortSide * 0.008, shortSide * 0.026);
    context.closePath();
    context.fill();

    beamPhysics.trail.forEach((pt) => {
      const trailAlpha = Math.max(0, 1 - pt.age / 0.45) * 0.42;
      context.fillStyle = `rgba(143, 255, 234, ${trailAlpha})`;
      context.beginPath();
      context.arc(pt.pos * halfLen * 0.88, -shortSide * 0.012, shortSide * 0.006, 0, Math.PI * 2);
      context.fill();
    });

    const crystalX = beamPhysics.crystalPos * halfLen * 0.88;
    const crystalY = -shortSide * 0.015;
    const crystalSize = Math.max(8, shortSide * 0.024);
    context.save();
    context.translate(crystalX, crystalY);
    context.rotate(beamPhysics.crystalVel * 0.25);
    context.shadowColor = stabilized ? "#baffec" : "#67e6d4";
    context.shadowBlur = shortSide * (stabilized ? 0.04 : 0.022);
    context.beginPath();
    context.moveTo(0, -crystalSize);
    context.lineTo(crystalSize * 0.62, 0);
    context.lineTo(0, crystalSize * 0.65);
    context.lineTo(-crystalSize * 0.62, 0);
    context.closePath();
    const crysGrad = context.createLinearGradient(0, -crystalSize, 0, crystalSize * 0.65);
    crysGrad.addColorStop(0, "#ecfffb");
    crysGrad.addColorStop(0.55, stabilized ? "#8fffea" : "#55c9be");
    crysGrad.addColorStop(1, "#1e5b72");
    context.fillStyle = crysGrad;
    context.fill();
    context.strokeStyle = "#e6fff8";
    context.lineWidth = 1.1;
    context.stroke();
    context.restore();

    context.restore();

    context.beginPath();
    context.arc(0, 0, Math.max(4, shortSide * 0.009), 0, Math.PI * 2);
    context.fillStyle = stabilized ? "#baffec" : "#f5cf73";
    context.fill();
    if (stabilized && motionEnabled) {
      context.beginPath();
      context.arc(0, 0, shortSide * (0.016 + Math.sin(time * 4) * 0.003), 0, Math.PI * 2);
      context.strokeStyle = "rgba(168, 255, 240, 0.65)";
      context.lineWidth = 1.2;
      context.stroke();
    }
    context.restore();
  }

  function drawSecondPortalActivation(context) {
    if (!secondPortalStarted || currentLevel === 0) return;

    const geometry = getDiscGeometry();
    const shortSide = Math.min(viewWidth, viewHeight);
    const progress = motionEnabled ? Math.min(secondPortalTimer / 3.0, 1) : 1;
    const beamY = viewHeight * 0.445;

    context.save();
    const tetherGrad = context.createLinearGradient(0, beamY, 0, geometry.centerY);
    tetherGrad.addColorStop(0, `rgba(186, 255, 242, ${0.4 + progress * 0.5})`);
    tetherGrad.addColorStop(1, `rgba(110, 232, 244, ${0.65 + progress * 0.35})`);
    context.strokeStyle = tetherGrad;
    context.lineWidth = Math.max(3, shortSide * (0.008 + progress * 0.014));
    context.beginPath();
    context.moveTo(geometry.centerX, beamY);
    context.lineTo(geometry.centerX, geometry.centerY);
    context.stroke();

    const vortexRadius = shortSide * (0.11 + progress * 0.44);
    const glow = context.createRadialGradient(
      geometry.centerX,
      geometry.centerY,
      0,
      geometry.centerX,
      geometry.centerY,
      vortexRadius * 1.25,
    );
    glow.addColorStop(0, `rgba(220, 255, 250, ${0.38 + progress * 0.45})`);
    glow.addColorStop(0.42, `rgba(92, 224, 238, ${0.22 + progress * 0.25})`);
    glow.addColorStop(1, "rgba(74, 150, 226, 0)");
    context.fillStyle = glow;
    context.fillRect(
      geometry.centerX - vortexRadius * 1.3,
      geometry.centerY - vortexRadius * 1.3,
      vortexRadius * 2.6,
      vortexRadius * 2.6,
    );

    context.translate(geometry.centerX, geometry.centerY);
    for (let ring = 0; ring < 3; ring += 1) {
      const r = shortSide * (0.09 + ((progress + ring * 0.33) % 1) * 0.36);
      context.globalAlpha = 0.72 * (1 - ((progress + ring * 0.33) % 1));
      context.strokeStyle = ring % 2 === 0 ? "#baffec" : "#d8c4ff";
      context.lineWidth = Math.max(1.4, shortSide * 0.004);
      context.beginPath();
      context.ellipse(0, 0, r, r * 0.34, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }

  function drawPortalActivation(context) {
    if (!portalActivationStarted) return;

    const geometry = getDiscGeometry();
    const shortSide = Math.min(viewWidth, viewHeight);
    const progress = motionEnabled ? Math.min(portalActivationTimer / 3.2, 1) : 1;
    const glowRadius = shortSide * (0.12 + progress * 0.52);
    const glow = context.createRadialGradient(
      geometry.centerX,
      geometry.centerY,
      0,
      geometry.centerX,
      geometry.centerY,
      glowRadius,
    );
    glow.addColorStop(0, `rgba(186, 255, 242, ${0.28 + progress * 0.42})`);
    glow.addColorStop(0.35, `rgba(77, 212, 224, ${0.16 + progress * 0.22})`);
    glow.addColorStop(1, "rgba(74, 173, 226, 0)");
    context.fillStyle = glow;
    context.fillRect(
      geometry.centerX - glowRadius,
      geometry.centerY - glowRadius,
      glowRadius * 2,
      glowRadius * 2,
    );

    context.save();
    context.translate(geometry.centerX, geometry.centerY);
    context.strokeStyle = `rgba(191, 255, 233, ${0.28 + progress * 0.5})`;
    context.lineWidth = Math.max(1, shortSide * 0.003);
    for (let wave = 0; wave < 3; wave += 1) {
      const waveProgress = (progress + wave / 3) % 1;
      const radius = shortSide * (0.08 + waveProgress * 0.48);
      context.globalAlpha = Math.max(0.12, 1 - waveProgress);
      context.beginPath();
      context.ellipse(radius * 0.8, 0, radius, radius * 0.44, 0, 0, Math.PI * 2);
      context.stroke();
    }

    context.globalAlpha = 0.5 + progress * 0.5;
    context.strokeStyle = "rgba(222, 255, 224, 0.75)";
    for (let ray = 0; ray < 16; ray += 1) {
      const angle = (ray / 16) * Math.PI * 2;
      const innerRadius = shortSide * 0.09;
      const outerRadius = shortSide * (0.16 + progress * 0.3);
      context.beginPath();
      context.moveTo(Math.cos(angle) * innerRadius, Math.sin(angle) * innerRadius);
      context.lineTo(Math.cos(angle) * outerRadius, Math.sin(angle) * outerRadius);
      context.stroke();
    }
    context.restore();
  }

  function findDiscAt(x, y) {
    const geometry = getDiscGeometry();
    const dx = x - geometry.centerX;
    const dy = (y - geometry.centerY) / geometry.perspective;
    const distance = Math.hypot(dx, dy);
    const hitRadius = Math.max(9, Math.min(viewWidth, viewHeight) * 0.03);
    let nearestDisc = -1;
    let nearestDistance = Infinity;

    planisphereDiscs.forEach((disc, index) => {
      const ringDistance = Math.abs(distance - geometry.outerRadius * disc.radius);
      if (ringDistance <= hitRadius && ringDistance < nearestDistance) {
        nearestDisc = index;
        nearestDistance = ringDistance;
      }
    });

    return nearestDisc;
  }

  function getPointerAngle(event) {
    const bounds = canvas.getBoundingClientRect();
    const geometry = getDiscGeometry();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    return Math.atan2(
      (y - geometry.centerY) / geometry.perspective,
      x - geometry.centerX,
    );
  }

  function normalizedAngleDelta(delta) {
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    return delta;
  }

  function createParticleGlow() {
    particleGlow.width = 32;
    particleGlow.height = 32;
    const glow = particleGlowContext.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, "rgba(166, 207, 255, 0.8)");
    glow.addColorStop(0.22, "rgba(116, 171, 255, 0.28)");
    glow.addColorStop(1, "rgba(91, 141, 255, 0)");
    particleGlowContext.fillStyle = glow;
    particleGlowContext.fillRect(0, 0, 32, 32);
  }

  function createAmbientFields() {
    const area = viewWidth * viewHeight;
    const starCount = Math.min(360, Math.max(220, Math.round(area / 3200)));
    const particleCount = Math.min(30, Math.max(12, Math.round(area / 42000)));
    const starColors = ["219, 231, 255", "183, 199, 255", "255, 232, 214"];

    starField.length = 0;
    particleField.length = 0;

    for (let index = 0; index < starCount; index += 1) {
      starField.push({
        x: Math.random(),
        y: Math.random(),
        radius: Math.random() * 1.05 + 0.35,
        depth: Math.random() * 0.26 + 0.08,
        phase: Math.random() * Math.PI * 2,
        frequency: Math.random() * 1.1 + 0.35,
        opacity: Math.random() * 0.45 + 0.35,
        color: starColors[Math.floor(Math.random() * starColors.length)],
      });
    }

    for (let index = 0; index < particleCount; index += 1) {
      particleField.push({
        x: Math.random(),
        y: Math.random(),
        size: Math.random() * 9 + 5,
        depth: Math.random() * 0.28 + 0.18,
        speed: Math.random() * 7 + 2,
        phase: Math.random() * Math.PI * 2,
        opacity: Math.random() * 0.28 + 0.12,
      });
    }
  }

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    viewWidth = bounds.width;
    viewHeight = bounds.height;
    const pixelWidth = Math.round(bounds.width * pixelRatio);
    const pixelHeight = Math.round(bounds.height * pixelRatio);

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    drawBackground();
    if (sceneTransitionActive && transitionTargetScene) {
      drawSceneLayer(transitionLayer, transitionContext, transitionTargetScene);
    }
    createAmbientFields();
  }

  function hideOverlays() {
    overlayScreens.forEach((screen) => {
      screen.hidden = true;
    });
  }

  function showOverlay(screenId) {
    const screen = document.getElementById(screenId);
    if (!screen || !overlayScreens.includes(screen)) {
      throw new Error(`Unknown game screen: ${screenId}`);
    }

    hideOverlays();
    screen.hidden = false;
    const firstButton = screen.querySelector("button");
    if (firstButton) firstButton.focus({ preventScroll: true });
  }

  function setCrystalStability(value) {
    const stability = Math.max(0, Math.min(100, Math.round(value)));
    if (stability === crystalStability) return;

    crystalStability = stability;
    stabilityValue.textContent = `${stability}%`;
    stabilityMeter.setAttribute("aria-valuenow", String(stability));
    stabilityFill.style.width = `${stability}%`;
  }

  function updateLevelHud() {
    hudLevelName.textContent = levels[currentLevel].name;
    hudLevelNumber.textContent = levels[currentLevel].number;
  }

  function resetDiscStates() {
    portalChordTimers.splice(0).forEach((id) => window.clearTimeout(id));
    planisphereDiscs.forEach((disc, index) => {
      disc.rotation = startingDiscRotations[index];
      disc.velocity = 0;
      disc.targetRotation = null;
      disc.holdDirection = 0;
      disc.pulseTimer = 0;
      disc.alignFlashTimer = 0;
      disc.malletStrikeTimer = 0;
      disc.soundingTimer = 0;
      disc.lastNoteTime = 0;
      disc.lastTickTime = 0;
      disc.dampenedTimer = 0;
      disc.mechanicalPhase = 0;
      disc.pitch = "C";
      disc.lastSlotIndex = getTopSlotIndex(disc);
    });
    alignedDiscs = [false, false, false, false];
    previousAlignedDiscs = [false, false, false, false];
    feedbackEffects.length = 0;
    globalDisruptionTimer = 0;
  }

  function clearSequenceTimers() {
    sequenceTimers.splice(0).forEach((id) => window.clearTimeout(id));
  }

  function getActiveSequenceRounds() {
    return sequenceChallenges[currentLevel] || sequenceChallenges[1];
  }

  function getActivePhrase() {
    const rounds = getActiveSequenceRounds();
    return rounds[sequenceRoundIndex] || rounds[0];
  }

  function renderSequenceHud() {
    if (!sequenceTracker || currentLevel === 0) return;

    const rounds = getActiveSequenceRounds();
    const phrase = getActivePhrase();
    const totalNotes = phrase.notes.length;

    if (sequencePhraseTitle) sequencePhraseTitle.textContent = phrase.title;
    if (sequenceProgressCount) {
      sequenceProgressCount.textContent = `${sequenceStepIndex} / ${totalNotes}`;
    }
    if (sequenceRoundLabel) {
      sequenceRoundLabel.textContent = `CHALLENGE ${sequenceRoundIndex + 1} OF ${rounds.length}`;
    }
    if (sequenceProgressFill) {
      const pct = totalNotes > 0 ? (sequenceStepIndex / totalNotes) * 100 : 0;
      sequenceProgressFill.style.width = `${pct}%`;
    }

    sequenceTracker.classList.toggle("has-error", sequenceErrorIndex !== -1);
    sequenceTracker.classList.toggle("is-success", sequenceMode === "phrase_complete");

    if (replaySequenceButton) {
      replaySequenceButton.disabled =
        sequenceMode === "playing_prompt" || sequenceMode === "phrase_complete";
    }
    if (hintSequenceButton) {
      hintSequenceButton.disabled =
        sequenceMode !== "awaiting_input" || sequenceHintRevealed;
    }

    if (sequenceNotesContainer) {
      sequenceNotesContainer.innerHTML = "";
      phrase.notes.forEach((note, index) => {
        const disc = planisphereDiscs[note.disc];
        const node = document.createElement("div");
        node.className = "sequence-note-node";
        node.dataset.seqStep = String(index);
        node.style.setProperty("--node-accent", disc.bright);
        node.style.setProperty("--node-glow", disc.pitchColor);

        const matched = index < sequenceStepIndex;
        const playing = sequenceMode === "playing_prompt" && index === sequencePlaybackIndex;
        const current = sequenceMode === "awaiting_input" && index === sequenceStepIndex;
        const errored = index === sequenceErrorIndex;
        const hinted = sequenceHintRevealed && current;

        if (matched) node.classList.add("is-matched");
        if (playing) node.classList.add("is-playing");
        if (current) node.classList.add("is-current");
        if (errored) node.classList.add("is-error");
        if (hinted) node.classList.add("is-hinted");

        const discLabel = document.createElement("small");
        discLabel.textContent = disc.roman;

        const pitchLabel = document.createElement("strong");
        pitchLabel.textContent = matched || hinted ? note.pitch : playing ? "♪" : "?";

        node.appendChild(discLabel);
        node.appendChild(pitchLabel);
        sequenceNotesContainer.appendChild(node);
      });
    }
  }

  function playSequencePrompt() {
    if (currentLevel === 0 || sequenceMode === "free_play") return;
    clearSequenceTimers();
    const phrase = getActivePhrase();
    sequenceMode = "playing_prompt";
    sequencePlaybackIndex = -1;
    sequenceErrorIndex = -1;
    if (sequenceMessage) {
      sequenceMessage.textContent = "Listen closely and watch the harmonic rings...";
    }
    renderSequenceHud();

    phrase.notes.forEach((note, index) => {
      const playId = window.setTimeout(() => {
        if (gameMode !== "playing" || sequenceMode !== "playing_prompt") return;
        sequencePlaybackIndex = index;
        renderSequenceHud();
        triggerMalletStrike(note.disc, note.pitch, {
          velocity: 0.85,
          centsOffset: 0,
          withMalletClick: true,
          bypassDampeners: true,
        });
        emitFloatingNote(note.disc, note.pitch, "prompt");
        emitPitchSlotBeacon(note.disc, note.pitch);
        pulseDiscCard(note.disc);
      }, 280 + index * 580);
      sequenceTimers.push(playId);
    });

    const endId = window.setTimeout(() => {
      if (gameMode !== "playing" || sequenceMode !== "playing_prompt") return;
      sequencePlaybackIndex = -1;
      sequenceMode = "awaiting_input";
      if (sequenceMessage) {
        sequenceMessage.textContent = `Your turn: reproduce note ${sequenceStepIndex + 1} of ${phrase.notes.length}.`;
      }
      renderSequenceHud();
      updateDiscHud();
    }, 320 + phrase.notes.length * 580 + 260);
    sequenceTimers.push(endId);
  }

  function startSequenceChallenge(levelIndex) {
    clearSequenceTimers();
    sequenceRoundIndex = 0;
    sequenceStepIndex = 0;
    sequencePlaybackIndex = -1;
    sequenceErrorIndex = -1;
    sequenceHintRevealed = false;
    sequencesCompleted = false;
    secondPortalStarted = false;
    secondPortalTimer = 0;
    secondPortalActivated = false;
    sequenceMode = "playing_prompt";
    if (sequenceTracker) sequenceTracker.hidden = false;
    if (chamberObjective) chamberObjective.hidden = true;
    if (puzzleTracker) puzzleTracker.hidden = true;
    if (balanceConsole) balanceConsole.hidden = false;
    renderSequenceHud();
    updateBalanceHud();
    if (gameMode === "playing") {
      playSequencePrompt();
    }
  }

  function enterFreeResonance() {
    clearSequenceTimers();
    sequenceMode = "free_play";
    sequencePlaybackIndex = -1;
    sequenceErrorIndex = -1;
    sequenceHintRevealed = false;
    if (sequenceTracker) sequenceTracker.hidden = true;
    if (chamberObjective) chamberObjective.hidden = false;
    setCrystalStability(100);
    hideOverlays();
    gameMode = "playing";
    updateDiscHud();
    pauseButton.focus({ preventScroll: true });
  }

  function revealSequenceHint() {
    if (currentLevel === 0 || sequenceMode !== "awaiting_input") return;
    const phrase = getActivePhrase();
    const expected = phrase.notes[sequenceStepIndex];
    if (!expected) return;

    sequenceHintRevealed = true;
    selectDisc(expected.disc, { silent: true });
    emitPitchSlotBeacon(expected.disc, expected.pitch);
    if (sequenceMessage) {
      const disc = planisphereDiscs[expected.disc];
      sequenceMessage.textContent = `Hint: select Disc ${disc.roman} (${disc.name}) and play ${expected.pitch}.`;
    }
    renderSequenceHud();
    updateDiscHud();
  }

  function configureCompletionScreen(mode) {
    if (mode === "constellation") {
      if (completionEyebrow) completionEyebrow.textContent = "CONSTELLATION ALIGNED";
      if (completionTitle) completionTitle.textContent = "The portal awakens";
      if (completionCopy) {
        completionCopy.textContent =
          "The first celestial passage opens. The amphitheater remembers its song.";
      }
      if (enterChamberLabel) enterChamberLabel.textContent = "ENTER RESONANCE CHAMBER";
      if (enterChamberButton) enterChamberButton.hidden = false;
      if (freeResonanceButton) freeResonanceButton.hidden = true;
    } else if (currentLevel === 1) {
      if (completionEyebrow) completionEyebrow.textContent = "SECOND PORTAL AWAKENED";
      if (completionTitle) completionTitle.textContent = "The second portal opens";
      if (completionCopy) {
        completionCopy.textContent =
          "The lunar phrases and stabilized crystal beam reveal a passage into the Sunken Scale.";
      }
      if (enterChamberLabel) enterChamberLabel.textContent = "DESCEND TO SUNKEN SCALE";
      if (enterChamberButton) enterChamberButton.hidden = false;
      if (freeResonanceButton) freeResonanceButton.hidden = false;
    } else {
      if (completionEyebrow) completionEyebrow.textContent = "ANCIENT SONG MASTERED";
      if (completionTitle) completionTitle.textContent = "The Sunken Scale awakens";
      if (completionCopy) {
        completionCopy.textContent =
          "All four marimba rings sing as one across the crystalline vault.";
      }
      if (enterChamberButton) enterChamberButton.hidden = true;
      if (freeResonanceButton) freeResonanceButton.hidden = false;
    }
  }

  function submitSequenceNote(discIndex, pitch) {
    if (currentLevel === 0 || secondPortalStarted || sequenceMode !== "awaiting_input") return;

    const rounds = getActiveSequenceRounds();
    const phrase = getActivePhrase();
    const expected = phrase.notes[sequenceStepIndex];
    if (!expected) return;

    if (expected.disc === discIndex && expected.pitch === pitch) {
      sequenceStepIndex += 1;
      sequenceErrorIndex = -1;
      sequenceHintRevealed = false;
      beamPhysics.crystalVel -= beamPhysics.crystalPos * 0.32;
      beamPhysics.angularVelocity -= beamPhysics.angle * 0.36;
      emitFloatingNote(discIndex, pitch, "match");
      emitDiscRipple(discIndex, 1.1, "#baffec");

      if (sequenceStepIndex >= phrase.notes.length) {
        sequenceMode = "phrase_complete";
        emitPhraseSuccessBurst();
        soundEngine.playSequenceSuccess(phrase.notes);

        if (sequenceRoundIndex + 1 < rounds.length) {
          if (sequenceMessage) {
            sequenceMessage.textContent = "Phrase mastered! Preparing next harmonic sequence...";
          }
          renderSequenceHud();
          const nextId = window.setTimeout(() => {
            if (gameMode !== "playing") return;
            sequenceRoundIndex += 1;
            sequenceStepIndex = 0;
            sequenceHintRevealed = false;
            playSequencePrompt();
          }, 1350);
          sequenceTimers.push(nextId);
        } else {
          sequencesCompleted = true;
          renderSequenceHud();
          updateBalanceHud();
          if (beamPhysics.crystalStabilized) {
            checkSecondPortalAwakening(0);
          } else if (sequenceMessage) {
            sequenceMessage.textContent =
              "Sequences mastered! Stabilize the crystal beam to open the Second Portal.";
          }
        }
      } else {
        if (sequenceMessage) {
          sequenceMessage.textContent = `Matched! Play note ${sequenceStepIndex + 1} of ${phrase.notes.length}.`;
        }
        renderSequenceHud();
      }
    } else {
      sequenceErrorIndex = sequenceStepIndex;
      beamPhysics.crystalVel += beamPhysics.crystalPos >= 0 ? 0.24 : -0.24;
      beamPhysics.angularVelocity += beamPhysics.crystalPos >= 0 ? 0.14 : -0.14;
      soundEngine.playSequenceError(discIndex);
      emitErrorRipple(discIndex);
      const playedDisc = planisphereDiscs[discIndex];
      const expectedDisc = planisphereDiscs[expected.disc];
      if (sequenceMessage) {
        sequenceMessage.textContent = `Played ${playedDisc.roman} · ${pitch}. Listen again or try Disc ${expectedDisc.roman}.`;
      }
      renderSequenceHud();
      const clearErrId = window.setTimeout(() => {
        sequenceErrorIndex = -1;
        renderSequenceHud();
      }, 700);
      sequenceTimers.push(clearErrId);
    }
  }

  function showMainMenu() {
    clearSequenceTimers();
    sequenceMode = "idle";
    gameMode = "menu";
    gameHud.hidden = true;
    puzzleTracker.hidden = true;
    if (sequenceTracker) sequenceTracker.hidden = true;
    if (balanceConsole) balanceConsole.hidden = true;
    chamberObjective.hidden = true;
    portalActivationStarted = false;
    portalActivationTimer = 0;
    portalActivated = false;
    sequencesCompleted = false;
    secondPortalStarted = false;
    secondPortalTimer = 0;
    secondPortalActivated = false;
    resetDiscStates();
    sceneTransitionActive = false;
    transitionTargetScene = null;
    transitionCurtain.classList.remove("is-visible");
    transitionCurtain.setAttribute("aria-hidden", "true");
    if (currentScene !== "amphitheater") {
      currentScene = "amphitheater";
      soundEngine.setScene("amphitheater");
      drawBackground();
    }
    showOverlay("main-menu");
  }

  function startGame(levelIndex) {
    if (!Number.isInteger(levelIndex) || !levels[levelIndex]) {
      throw new Error(`Invalid level index: ${levelIndex}`);
    }
    if (levelIndex > 0) {
      startResonanceLevel(levelIndex);
      return;
    }

    clearSequenceTimers();
    sequenceMode = "idle";
    soundEngine.unlock();
    currentLevel = levelIndex;
    if (currentScene !== "amphitheater") {
      currentScene = "amphitheater";
      drawBackground();
    }
    soundEngine.setScene("amphitheater");
    puzzleTracker.hidden = false;
    if (sequenceTracker) sequenceTracker.hidden = true;
    if (balanceConsole) balanceConsole.hidden = true;
    chamberObjective.hidden = true;
    sequencesCompleted = false;
    secondPortalStarted = false;
    secondPortalTimer = 0;
    secondPortalActivated = false;
    resetDiscStates();
    createLevelDampeners(levelIndex);
    hoveredDiscIndex = -1;
    portalActivationStarted = false;
    portalActivationTimer = 0;
    portalActivated = false;
    gameMode = "playing";
    gameHud.hidden = false;
    setCrystalStability(0);
    selectDisc(0, { silent: true });
    updateLevelHud();
    hideOverlays();
    updatePuzzleState(0);
    updateDiscHud();
    updateHazardHud();
    pauseButton.focus({ preventScroll: true });
  }

  function startResonanceLevel(levelIndex) {
    soundEngine.unlock();
    currentLevel = levelIndex;
    resetDiscStates();
    resetBeamPhysics(levelIndex);
    createLevelDampeners(levelIndex);
    selectedDiscIndex = 0;
    portalActivationStarted = false;
    portalActivationTimer = 0;
    portalActivated = false;
    sequencesCompleted = false;
    secondPortalStarted = false;
    secondPortalTimer = 0;
    secondPortalActivated = false;
    gameMode = "transition";
    gameHud.hidden = false;
    puzzleTracker.hidden = true;
    chamberObjective.hidden = true;
    if (sequenceTracker) sequenceTracker.hidden = false;
    if (balanceConsole) balanceConsole.hidden = false;
    setCrystalStability(beamPhysics.stabilityScore);
    updateLevelHud();
    selectDisc(0, { silent: true });
    hideOverlays();
    updateDiscHud();
    updateHazardHud();
    updateBalanceHud();

    if (currentScene === "resonance") {
      soundEngine.setScene("resonance");
      gameMode = "playing";
      drawBackground();
      startSequenceChallenge(levelIndex);
      pauseButton.focus({ preventScroll: true });
      return;
    }

    transitionTargetScene = "resonance";
    soundEngine.setScene("resonance");
    drawSceneLayer(transitionLayer, transitionContext, transitionTargetScene);
    sceneTransitionActive = true;
    sceneTransitionTimer = 0;
    sceneTransitionProgress = 0;
    transitionCurtain.classList.add("is-visible");
    transitionCurtain.setAttribute("aria-hidden", "false");
    startSequenceChallenge(levelIndex);
  }

  function finishSceneTransition() {
    if (!transitionTargetScene) {
      throw new Error("Cannot finish a scene transition without a destination.");
    }

    currentScene = transitionTargetScene;
    transitionTargetScene = null;
    sceneTransitionActive = false;
    sceneTransitionProgress = 1;
    gameMode = "playing";
    drawBackground();
    transitionCurtain.classList.remove("is-visible");
    transitionCurtain.setAttribute("aria-hidden", "true");
    if (currentLevel > 0 && sequenceMode !== "free_play") {
      playSequencePrompt();
    }
    pauseButton.focus({ preventScroll: true });
  }

  function pauseGame() {
    if (gameMode !== "playing") return;
    clearSequenceTimers();
    if (sequenceMode === "playing_prompt") {
      sequencePlaybackIndex = -1;
      sequenceMode = "awaiting_input";
      renderSequenceHud();
    }
    planisphereDiscs.forEach((disc) => {
      disc.holdDirection = 0;
    });
    gameMode = "paused";
    showOverlay("pause-screen");
  }

  function resumeGame() {
    if (gameMode !== "paused") return;
    gameMode = "playing";
    hideOverlays();
    pauseButton.focus({ preventScroll: true });
  }

  function restartGame() {
    startGame(currentLevel);
  }

  function pulseDiscCard(discIndex) {
    const card = discCards[discIndex];
    if (!card || !motionEnabled) return;
    card.classList.remove("is-pulsing");
    void card.offsetWidth;
    card.classList.add("is-pulsing");
  }

  function syncPitchButtons() {
    const selectedDisc = planisphereDiscs[selectedDiscIndex];
    const selectedPitch = selectedDisc.pitch;
    activePitch = selectedPitch;
    if (pitchCaption) {
      pitchCaption.textContent =
        currentLevel === 0
          ? `PITCH FOR DISC ${selectedDisc.roman} · ${selectedDisc.name.toUpperCase()} (TARGET ${selectedDisc.requiredPitch})`
          : `PITCH FOR DISC ${selectedDisc.roman} · ${selectedDisc.name.toUpperCase()}`;
    }
    pitchButtons.forEach((button) => {
      const pitch = button.dataset.pitch;
      button.setAttribute("aria-pressed", String(pitch === selectedPitch));
      button.classList.toggle(
        "is-target-pitch",
        currentLevel === 0 && pitch === selectedDisc.requiredPitch,
      );
    });
  }

  function updateDiscHud() {
    planisphereDiscs.forEach((disc, index) => {
      const card = discCards[index];
      const selectBtn = discSelectButtons[index];
      const pitchBadge = discPitchBadges[index];
      const angleOut = discAngleOutputs[index];
      const cueOut = discTuneCues[index];
      if (!card) return;

      const isSelected = index === selectedDiscIndex;
      const selectedRules = discCouplingRules[selectedDiscIndex] || [];
      const coupledRule = selectedRules.find((r) => r.target === index);
      const isCoupledTarget = !isSelected && Boolean(coupledRule);
      const isAligned = currentLevel === 0 && alignedDiscs[index];
      const isRotating =
        Math.abs(disc.velocity) > 0.08 ||
        disc.targetRotation !== null ||
        disc.holdDirection !== 0 ||
        index === activeDiscIndex;

      const isDampened = disc.dampenedTimer > 0.05;
      const hasWarning = acousticDampeners.some(
        (d) => d.discIndex === index && d.state === "warning",
      );
      const hasActiveHazard = acousticDampeners.some(
        (d) => d.discIndex === index && d.state === "active",
      );
      const hazardPill = discHazardPills[index];

      card.classList.toggle("is-selected", isSelected);
      card.classList.toggle("is-coupled-target", isCoupledTarget);
      card.classList.toggle("is-aligned", isAligned);
      card.classList.toggle("is-rotating", isRotating);
      card.classList.toggle("is-sounding", disc.soundingTimer > 0.05);
      card.classList.toggle("is-hazard-warning", !isDampened && hasWarning);
      card.classList.toggle("is-hazard-active", !isDampened && hasActiveHazard);
      card.classList.toggle("is-dampened", isDampened);
      if (hazardPill) {
        const showPill = isDampened || hasWarning || hasActiveHazard;
        hazardPill.hidden = !showPill;
        if (showPill) {
          hazardPill.textContent = isDampened || hasActiveHazard ? "⊘" : "⚠";
        }
      }
      if (selectBtn) selectBtn.setAttribute("aria-pressed", String(isSelected));
      if (pitchBadge) pitchBadge.textContent = disc.pitch;

      if (angleOut) {
        const degrees = Math.round((((disc.rotation * 180) / Math.PI) % 360 + 360) % 360);
        angleOut.textContent = `${String(degrees).padStart(3, "0")}°`;
      }

      if (cueOut) {
        if (currentLevel === 0) {
          if (isAligned) {
            cueOut.textContent = "✦ LOCKED";
          } else if (disc.pitch !== disc.requiredPitch) {
            cueOut.textContent = `TUNE ${disc.requiredPitch}`;
          } else {
            const pitchIndex = pitchNames.indexOf(disc.pitch);
            const targetRotation = -Math.PI / 2 - (pitchIndex / 12) * Math.PI * 2;
            const delta = normalizedAngleDelta(targetRotation - disc.rotation);
            cueOut.textContent = delta >= 0 ? "↻ TURN" : "↺ TURN";
          }
        } else if (sequenceMode === "awaiting_input" && sequenceHintRevealed) {
          const expected = getActivePhrase().notes[sequenceStepIndex];
          cueOut.textContent = expected && expected.disc === index ? `✦ ${expected.pitch}` : isSelected ? "STRIKE ♪" : "READY";
        } else if (sequenceMode !== "idle" && sequenceMode !== "free_play") {
          cueOut.textContent = isSelected ? "STRIKE ♪" : isRotating ? "RESONANT" : "READY";
        } else {
          cueOut.textContent = isRotating ? "RESONANT" : "READY";
        }
      }
    });
  }

  function strikeDiscNote(discIndex) {
    const disc = planisphereDiscs[discIndex];
    if (!disc || gameMode !== "playing" || portalActivationStarted || secondPortalStarted) return;

    selectDisc(discIndex, { silent: true });
    const struck = triggerMalletStrike(discIndex, disc.pitch, {
      velocity: 0.88,
      centsOffset: 0,
      withMalletClick: true,
    });
    pulseDiscCard(discIndex);
    if (struck && currentLevel > 0) {
      submitSequenceNote(discIndex, disc.pitch);
    }
    updateDiscHud();
    updateHazardHud();
  }

  function setActivePitch(pitch) {
    const pitchButton = pitchButtons.find((button) => button.dataset.pitch === pitch);
    if (!pitchButton) {
      throw new Error(`Unknown musical pitch: ${pitch}`);
    }

    if (portalActivationStarted || secondPortalStarted) return;

    const disc = planisphereDiscs[selectedDiscIndex];
    disc.pitch = pitch;
    activePitch = pitch;
    syncPitchButtons();
    const struck = triggerMalletStrike(selectedDiscIndex, pitch, {
      velocity: 0.86,
      centsOffset: (Math.random() - 0.5) * 3,
      withMalletClick: true,
    });
    pulseDiscCard(selectedDiscIndex);
    if (gameMode === "playing") {
      if (currentLevel === 0) {
        updatePuzzleState(0);
      } else if (struck) {
        submitSequenceNote(selectedDiscIndex, pitch);
      }
      updateDiscHud();
      updateHazardHud();
    }
  }

  function selectDisc(index, options = {}) {
    if (!planisphereDiscs[index]) {
      throw new Error(`Unknown planisphere disc: ${index}`);
    }
    if (secondPortalStarted) return;

    const changed = selectedDiscIndex !== index;
    selectedDiscIndex = index;
    syncPitchButtons();
    constellationSteps.forEach((step, stepIndex) => {
      const isCurrent = stepIndex === selectedDiscIndex;
      step.classList.toggle("is-selected", isCurrent);
      step.setAttribute("aria-pressed", String(isCurrent));
    });
    if (changed) {
      planisphereDiscs[index].pulseTimer = Math.max(planisphereDiscs[index].pulseTimer, 0.5);
    }
    if (!options.silent && gameMode === "playing") {
      soundEngine.playMalletActivation(index, 0.65);
      triggerMalletStrike(index, planisphereDiscs[index].pitch, {
        velocity: 0.45,
        centsOffset: 0,
        withMalletClick: true,
      });
    }
    updateDiscHud();
  }

  function recordNetworkLinkPulse(from, to, ratio, direction) {
    const existing = activeNetworkLinks.find((link) => link.from === from && link.to === to);
    if (existing) {
      existing.timer = 0.7;
      existing.direction = direction;
      return;
    }
    activeNetworkLinks.push({ from, to, ratio, timer: 0.7, direction });
  }

  function applyInterconnectedRotation(sourceIndex, deltaAngle) {
    const visited = new Set([sourceIndex]);
    const queue = [{ index: sourceIndex, delta: deltaAngle, hop: 1 }];

    while (queue.length > 0) {
      const { index, delta, hop } = queue.shift();
      const rules = discCouplingRules[index];
      if (!rules || !rules.length) continue;

      rules.forEach(({ target, ratio }) => {
        const neighbor = planisphereDiscs[target];
        if (!neighbor || visited.has(target)) return;
        const hopScale = hop === 1 ? 1 : 0.35;
        const coupledDelta = delta * ratio * hopScale;

        if (!motionEnabled) {
          neighbor.rotation += coupledDelta;
          neighbor.targetRotation = null;
          neighbor.velocity = 0;
          checkDiscSlotCrossings(target);
        } else {
          const base = neighbor.targetRotation !== null ? neighbor.targetRotation : neighbor.rotation;
          neighbor.targetRotation = base + coupledDelta;
        }
        neighbor.pulseTimer = Math.max(neighbor.pulseTimer, hop === 1 ? 0.35 : 0.2);
        recordNetworkLinkPulse(index, target, ratio * hopScale, Math.sign(coupledDelta));

        if (hop < 2) {
          visited.add(target);
          queue.push({ index: target, delta: coupledDelta, hop: hop + 1 });
        }
      });
    }
  }

  function propagatePitchChange(sourceIndex, semitoneStep) {
    const rules = discCouplingRules[sourceIndex];
    if (!rules || !rules.length || !semitoneStep) return;
    rules.forEach(({ target, ratio }) => {
      const neighbor = planisphereDiscs[target];
      if (!neighbor) return;
      const currentIdx = pitchNames.indexOf(neighbor.pitch);
      if (currentIdx === -1) return;
      const shift = Math.sign(ratio) * semitoneStep;
      const nextIdx = (currentIdx + shift + pitchNames.length) % pitchNames.length;
      neighbor.pitch = pitchNames[nextIdx];
      neighbor.pulseTimer = Math.max(neighbor.pulseTimer, 0.28);
      recordNetworkLinkPulse(sourceIndex, target, ratio, shift);
    });
  }

  function stepDiscRotation(discIndex, direction, stepAngle = Math.PI / 12) {
    const disc = planisphereDiscs[discIndex];
    if (!disc || gameMode !== "playing" || portalActivationStarted || secondPortalStarted) return;

    selectDisc(discIndex, { silent: true });
    const delta = direction * stepAngle;
    if (!motionEnabled) {
      disc.rotation += delta;
      disc.targetRotation = null;
      disc.velocity = 0;
      checkDiscSlotCrossings(discIndex);
    } else {
      const baseAngle = disc.targetRotation !== null ? disc.targetRotation : disc.rotation;
      disc.targetRotation = baseAngle + delta;
    }
    applyInterconnectedRotation(discIndex, delta);
    checkPrecisionTimingHit(discIndex);
    soundEngine.playMechanicalTick(discIndex, 0.6);
    triggerMalletStrike(discIndex, disc.pitch, {
      velocity: 0.62,
      centsOffset: direction * 4,
      withMalletClick: true,
    });
    if (currentLevel === 0) updatePuzzleState(0);
    updateDiscHud();
  }

  function updatePuzzleState(deltaTime) {
    const tolerance = 0.15;
    let stabilityTotal = 0;
    let alignedCount = 0;

    planisphereDiscs.forEach((disc, index) => {
      const pitchIndex = pitchNames.indexOf(disc.pitch);
      const targetRotation = -Math.PI / 2 - (pitchIndex / 12) * Math.PI * 2;
      const error = Math.abs(normalizedAngleDelta(disc.rotation - targetRotation));
      const pitchMatches = disc.pitch === disc.requiredPitch;
      const dampened = disc.dampenedTimer > 0.05 || Boolean(findCollidingDampener(index, -Math.PI / 2));
      const nowAligned = !dampened && pitchMatches && error <= tolerance;
      if (nowAligned && !previousAlignedDiscs[index]) {
        emitAlignBurst(index);
        pulseDiscCard(index);
        triggerMalletStrike(index, disc.pitch, {
          velocity: 0.94,
          centsOffset: 0,
          harmonicShimmer: true,
          withMalletClick: true,
          bypassDampeners: true,
        });
      }
      previousAlignedDiscs[index] = nowAligned;
      alignedDiscs[index] = nowAligned;
      if (nowAligned) alignedCount += 1;

      const pitchWeight = pitchMatches ? 1 : 0.22;
      stabilityTotal += pitchWeight * (1 - error / Math.PI);

      const step = constellationSteps[index];
      if (step) {
        step.classList.toggle("is-aligned", nowAligned);
        step.setAttribute(
          "aria-label",
          `${disc.name} ring: ${disc.requiredPitch}, ${nowAligned ? "aligned" : "not aligned"}`,
        );
      }
    });

    alignmentCountOutput.textContent = `${alignedCount} / ${planisphereDiscs.length}`;
    setCrystalStability(
      alignedCount === planisphereDiscs.length
        ? 100
        : (stabilityTotal / planisphereDiscs.length) * 100,
    );

    if (portalActivationStarted) {
      portalActivationTimer += deltaTime;
      if (portalActivationTimer >= 3.2 && !portalActivated) {
        portalActivated = true;
        gameMode = "complete";
        puzzleMessage.textContent = "The constellation is aligned. The portal is open.";
        configureCompletionScreen("constellation");
        showOverlay("completion-screen");
      }
      return;
    }

    if (alignedCount === planisphereDiscs.length) {
      portalActivationStarted = true;
      portalActivationTimer = 0;
      planisphereDiscs.forEach((disc) => {
        disc.holdDirection = 0;
      });
      puzzleMessage.textContent = "Harmony found. The portal is awakening...";
      playPortalAwakeningChord();
      updateDiscHud();
      return;
    }

    const nextDiscIndex = alignedDiscs.findIndex((isAligned) => !isAligned);
    const nextDisc = planisphereDiscs[nextDiscIndex];
    if (alignedCount > 0) {
      puzzleMessage.textContent = `${alignedCount} of ${planisphereDiscs.length} aligned. Tune ${nextDisc.name.toLowerCase()} to ${nextDisc.requiredPitch}.`;
    } else {
      puzzleMessage.textContent = "Set C, E, G, and B; align each pitch with its star.";
    }
  }

  function syncSoundControls() {
    if (soundToggleButton) {
      soundToggleButton.setAttribute("aria-pressed", String(soundEnabled));
      soundToggleButton.setAttribute(
        "aria-label",
        soundEnabled ? "Mute marimba sound" : "Unmute marimba sound",
      );
    }
    if (soundToggle) soundToggle.checked = soundEnabled;
    if (volumeSlider) volumeSlider.value = String(Math.round(masterVolume * 100));
    if (volumeValue) volumeValue.textContent = `${Math.round(masterVolume * 100)}%`;
  }

  function initializeGameUi() {
    gameHud.hidden = true;
    puzzleTracker.hidden = false;
    chamberObjective.hidden = true;
    motionToggle.checked = motionEnabled;
    document.body.classList.toggle("motion-disabled", !motionEnabled);
    syncSoundControls();
    setCrystalStability(100);
    updateLevelHud();

    document.getElementById("play-button").addEventListener("click", () => {
      startGame(currentLevel);
    });

    document.querySelectorAll("[data-open-screen]").forEach((button) => {
      button.addEventListener("click", () => showOverlay(button.dataset.openScreen));
    });

    document.querySelectorAll("[data-back-menu]").forEach((button) => {
      button.addEventListener("click", showMainMenu);
    });

    document.querySelectorAll("[data-level]").forEach((button) => {
      button.addEventListener("click", () => {
        const levelIndex = Number(button.dataset.level);
        startGame(levelIndex);
      });
    });

    pitchButtons.forEach((button) => {
      button.addEventListener("click", () => setActivePitch(button.dataset.pitch));
    });

    constellationSteps.forEach((step) => {
      step.addEventListener("click", () => {
        if (gameMode !== "playing" || portalActivationStarted || secondPortalStarted) return;
        selectDisc(Number(step.dataset.constellationStep));
      });
    });

    discSelectButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (gameMode !== "playing" || portalActivationStarted || secondPortalStarted) return;
        selectDisc(Number(button.dataset.selectDisc));
      });
    });

    discStrikeButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (gameMode !== "playing" || portalActivationStarted || secondPortalStarted) return;
        strikeDiscNote(Number(button.dataset.strikeDisc));
      });
    });

    if (replaySequenceButton) {
      replaySequenceButton.addEventListener("click", () => {
        if (gameMode !== "playing" || currentLevel === 0 || secondPortalStarted) return;
        soundEngine.unlock();
        playSequencePrompt();
      });
    }
    if (hintSequenceButton) {
      hintSequenceButton.addEventListener("click", () => {
        if (gameMode !== "playing" || currentLevel === 0 || secondPortalStarted) return;
        revealSequenceHint();
      });
    }
    if (startSequenceButton) {
      startSequenceButton.addEventListener("click", () => {
        if (gameMode !== "playing" || currentLevel === 0 || secondPortalStarted) return;
        soundEngine.unlock();
        startSequenceChallenge(currentLevel);
      });
    }

    discRotateButtons.forEach((button) => {
      const discIndex = Number(button.dataset.rotateDisc);
      const direction = Number(button.dataset.dir);

      const stopHold = () => {
        const timerId = holdButtonTimers.get(button);
        if (timerId !== undefined) {
          window.clearTimeout(timerId);
          holdButtonTimers.delete(button);
        }
        if (planisphereDiscs[discIndex]) {
          planisphereDiscs[discIndex].holdDirection = 0;
        }
        button.classList.remove("is-active");
      };

      button.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        if (gameMode !== "playing" || portalActivationStarted || secondPortalStarted) return;

        event.preventDefault();
        button.classList.add("is-active");
        stepDiscRotation(discIndex, direction);

        const timerId = window.setTimeout(() => {
          holdButtonTimers.delete(button);
          if (gameMode === "playing" && !portalActivationStarted && !secondPortalStarted) {
            planisphereDiscs[discIndex].targetRotation = null;
            planisphereDiscs[discIndex].holdDirection = direction;
          }
        }, 210);
        holdButtonTimers.set(button, timerId);
        button.setPointerCapture?.(event.pointerId);
      });

      button.addEventListener("pointerup", stopHold);
      button.addEventListener("pointercancel", stopHold);
      button.addEventListener("lostpointercapture", stopHold);
      button.addEventListener("click", (event) => {
        if (event.detail === 0) {
          stepDiscRotation(discIndex, direction);
        }
      });
    });

    document.getElementById("pause-button").addEventListener("click", pauseGame);
    const bindTiltButton = (button, dir) => {
      if (!button) return;
      const stopTilt = () => {
        beamPhysics.userTiltInput = 0;
        button.classList.remove("is-active");
      };
      button.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        if (gameMode !== "playing" || currentLevel === 0 || secondPortalStarted) return;
        event.preventDefault();
        button.classList.add("is-active");
        nudgeBeamBalance(dir);
        beamPhysics.userTiltInput = dir;
        button.setPointerCapture?.(event.pointerId);
      });
      button.addEventListener("pointerup", stopTilt);
      button.addEventListener("pointercancel", stopTilt);
      button.addEventListener("lostpointercapture", stopTilt);
      button.addEventListener("click", (event) => {
        if (event.detail === 0) nudgeBeamBalance(dir);
      });
    };
    bindTiltButton(tiltLeftButton, -1);
    bindTiltButton(tiltRightButton, 1);
    if (tiltCenterButton) {
      tiltCenterButton.addEventListener("click", centerBeamCounterweight);
    }
    if (counterweightSlider) {
      counterweightSlider.addEventListener("input", () => {
        if (gameMode !== "playing" || currentLevel === 0 || secondPortalStarted) return;
        beamPhysics.counterweightOffset = Number(counterweightSlider.value) / 100;
        updateBalanceHud();
      });
    }
    if (soundToggleButton) {
      soundToggleButton.addEventListener("click", () => {
        soundEngine.unlock();
        soundEngine.setEnabled(!soundEnabled);
        syncSoundControls();
        if (soundEnabled && gameMode === "playing") {
          soundEngine.playMalletActivation(selectedDiscIndex, 0.7);
        }
      });
    }
    if (soundToggle) {
      soundToggle.addEventListener("change", () => {
        soundEngine.unlock();
        soundEngine.setEnabled(soundToggle.checked);
        syncSoundControls();
      });
    }
    if (volumeSlider) {
      volumeSlider.addEventListener("input", () => {
        soundEngine.unlock();
        soundEngine.setVolume(Number(volumeSlider.value) / 100);
        syncSoundControls();
      });
    }
    document.getElementById("resume-button").addEventListener("click", resumeGame);
    document.getElementById("restart-button").addEventListener("click", restartGame);
    document.getElementById("return-menu-button").addEventListener("click", showMainMenu);
    document.getElementById("replay-button").addEventListener("click", () => {
      startGame(currentLevel);
    });
    document.getElementById("enter-chamber-button").addEventListener("click", () => {
      const nextLevel = currentLevel === 0 ? 1 : 2;
      startResonanceLevel(nextLevel);
    });
    if (freeResonanceButton) {
      freeResonanceButton.addEventListener("click", enterFreeResonance);
    }
    document.getElementById("complete-menu-button").addEventListener("click", showMainMenu);
    motionToggle.addEventListener("change", () => {
      motionEnabled = motionToggle.checked;
      document.body.classList.toggle("motion-disabled", !motionEnabled);
      if (!motionEnabled) {
        planisphereDiscs.forEach((disc) => {
          if (disc.targetRotation !== null) {
            disc.rotation = disc.targetRotation;
            disc.targetRotation = null;
          }
          disc.velocity = 0;
          disc.holdDirection = 0;
        });
        feedbackEffects.length = 0;
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (gameMode === "playing") {
          pauseGame();
        } else if (gameMode === "paused") {
          resumeGame();
        } else if (gameMode === "complete") {
          showMainMenu();
        } else if (document.getElementById("main-menu").hidden) {
          showMainMenu();
        }
        return;
      }

      if (gameMode !== "playing" || portalActivationStarted || secondPortalStarted) return;

      if (event.key >= "1" && event.key <= "4") {
        selectDisc(Number(event.key) - 1);
        return;
      }

      const key = event.key.toLowerCase();
      const selectedDisc = planisphereDiscs[selectedDiscIndex];
      if (key === "q" || event.key === "[") {
        nudgeBeamBalance(-1);
        event.preventDefault();
        return;
      } else if (key === "e" || event.key === "]") {
        nudgeBeamBalance(1);
        event.preventDefault();
        return;
      } else if (event.key === " ") {
        strikeDiscNote(selectedDiscIndex);
        event.preventDefault();
        return;
      } else if (event.key === "ArrowLeft" || key === "a") {
        stepDiscRotation(selectedDiscIndex, -1, Math.PI / 24);
        event.preventDefault();
        return;
      } else if (event.key === "ArrowRight" || key === "d") {
        stepDiscRotation(selectedDiscIndex, 1, Math.PI / 24);
        event.preventDefault();
        return;
      } else if (event.key === "ArrowUp" || key === "w") {
        const pitchIndex = pitchNames.indexOf(selectedDisc.pitch);
        setActivePitch(pitchNames[(pitchIndex + 1) % pitchNames.length]);
        event.preventDefault();
        return;
      } else if (event.key === "ArrowDown" || key === "s") {
        const pitchIndex = pitchNames.indexOf(selectedDisc.pitch);
        setActivePitch(pitchNames[(pitchIndex + pitchNames.length - 1) % pitchNames.length]);
        event.preventDefault();
        return;
      }
    });
  }

  function update(deltaTime) {
    if (gameMode === "paused" || gameMode === "complete") return;

    updateCamera(deltaTime, performance.now() / 1000);
    updateConstellationReconstruction(deltaTime);
    updatePrecisionMechanics(deltaTime);
    updateIrregularMultiHazards(deltaTime, performance.now() / 1000);
    updateMultiDiscSyncEngine(deltaTime);
    updateThirdPortalActivation(deltaTime);
    updateFourthPortalActivation(deltaTime);
    updateUltimatePuzzle(deltaTime);
    updateGrandSkyPortal(deltaTime);
    updateVictorySequence(deltaTime);

    for (let i = activeNetworkLinks.length - 1; i >= 0; i -= 1) {
      activeNetworkLinks[i].timer -= deltaTime;
      if (activeNetworkLinks[i].timer <= 0) {
        activeNetworkLinks.splice(i, 1);
      }
    }

    for (let i = feedbackEffects.length - 1; i >= 0; i -= 1) {
      const effect = feedbackEffects[i];
      effect.age += deltaTime;
      if (effect.type === "spark") {
        effect.x += effect.vx * deltaTime;
        effect.y += effect.vy * deltaTime;
        effect.vx *= Math.exp(-2.6 * deltaTime);
        effect.vy *= Math.exp(-2.6 * deltaTime);
      } else if (effect.type === "note") {
        effect.y += effect.vy * deltaTime;
      }
      if (effect.age >= effect.duration) {
        feedbackEffects.splice(i, 1);
      }
    }

    if (gameMode === "transition") {
      if (!motionEnabled) {
        finishSceneTransition();
        return;
      }

      sceneTransitionTimer += deltaTime;
      sceneTransitionProgress = Math.min(sceneTransitionTimer / sceneTransitionDuration, 1);
      if (sceneTransitionProgress >= 1) finishSceneTransition();
      return;
    }

    if (gameMode === "menu") {
      if (!motionEnabled) return;
      planisphereDiscs.forEach((disc, index) => {
        if (index === activeDiscIndex) return;
        disc.rotation += disc.speed * deltaTime;
        disc.rotation %= Math.PI * 2;
      });
      return;
    }

    if (gameMode !== "playing") return;

    globalDisruptionTimer = Math.max(0, globalDisruptionTimer - deltaTime);
    updateDampeners(deltaTime);

    planisphereDiscs.forEach((disc, index) => {
      disc.pulseTimer = Math.max(0, disc.pulseTimer - deltaTime * 2.4);
      disc.alignFlashTimer = Math.max(0, disc.alignFlashTimer - deltaTime * 1.35);
      disc.malletStrikeTimer = Math.max(0, disc.malletStrikeTimer - deltaTime * 5.2);
      disc.soundingTimer = Math.max(0, disc.soundingTimer - deltaTime * 2.6);
      disc.dampenedTimer = Math.max(0, disc.dampenedTimer - deltaTime);

      if (index === activeDiscIndex || portalActivationStarted || secondPortalStarted) return;

      if (disc.holdDirection !== 0) {
        const targetVel = disc.holdDirection * 1.65;
        if (motionEnabled) {
          disc.velocity += (targetVel - disc.velocity) * Math.min(1, 10 * deltaTime);
          disc.rotation += disc.velocity * deltaTime;
        } else {
          disc.rotation += targetVel * deltaTime;
          disc.velocity = 0;
        }
        disc.targetRotation = null;
      } else if (disc.targetRotation !== null) {
        if (!motionEnabled) {
          disc.rotation = disc.targetRotation;
          disc.targetRotation = null;
          disc.velocity = 0;
        } else {
          const diff = normalizedAngleDelta(disc.targetRotation - disc.rotation);
          const springForce = diff * 68;
          disc.velocity = (disc.velocity + springForce * deltaTime) * Math.exp(-11 * deltaTime);
          disc.rotation += disc.velocity * deltaTime;
          if (Math.abs(diff) < 0.002 && Math.abs(disc.velocity) < 0.02) {
            disc.rotation = disc.targetRotation;
            disc.velocity = 0;
            disc.targetRotation = null;
          }
        }
      } else if (motionEnabled && Math.abs(disc.velocity) > 0.001) {
        disc.rotation += disc.velocity * deltaTime;
        disc.velocity *= Math.exp(-3.2 * deltaTime);
        if (Math.abs(disc.velocity) < 0.002) {
          disc.velocity = 0;
        }
      }

      disc.mechanicalPhase += Math.abs(disc.velocity) * deltaTime;
      disc.rotation %= Math.PI * 2;
      checkDiscSlotCrossings(index);
    });

    if (currentLevel === 0) {
      updatePuzzleState(deltaTime);
    } else {
      updateBeamPhysics(deltaTime);
      checkSecondPortalAwakening(deltaTime);
      updateBalanceHud();
    }
    updateDiscHud();
    updateHazardHud();
  }

  function getParallaxOffset(depth) {
    return {
      x: -cameraState.x * depth,
      y: -cameraState.y * depth,
    };
  }

  function updateCamera(deltaTime, seconds) {
    if (!motionEnabled) {
      cameraState.x = 0;
      cameraState.y = 0;
      return;
    }

    const driftX = Math.sin(seconds * 0.16) * 7;
    const driftY = Math.cos(seconds * 0.12) * 5;
    const goalX = cameraState.targetX + driftX;
    const goalY = cameraState.targetY + driftY;
    const smoothing = 1 - Math.exp(-deltaTime * 3.2);
    cameraState.x += (goalX - cameraState.x) * smoothing;
    cameraState.y += (goalY - cameraState.y) * smoothing;
  }

  function drawObservatoryEnvironment(context, seconds) {
    const minDim = Math.min(viewWidth, viewHeight);

    // 1. Distant Planets
    observatoryPlanets.forEach((planet) => {
      const shift = getParallaxOffset(planet.depth);
      const px = planet.x * viewWidth + shift.x;
      const py = planet.y * viewHeight + shift.y;
      const r = planet.radius * minDim;

      context.save();
      const grad = context.createRadialGradient(
        px - r * 0.32,
        py - r * 0.32,
        r * 0.08,
        px,
        py,
        r,
      );
      grad.addColorStop(0, planet.coreColor);
      grad.addColorStop(0.55, planet.midColor);
      grad.addColorStop(1, planet.darkColor);

      context.fillStyle = grad;
      context.beginPath();
      context.arc(px, py, r, 0, Math.PI * 2);
      context.fill();

      context.strokeStyle = planet.rimColor;
      context.lineWidth = 1.4;
      context.beginPath();
      context.arc(px, py, r + 0.5, -Math.PI * 0.85, Math.PI * 0.15);
      context.stroke();

      if (planet.hasRing) {
        context.translate(px, py);
        context.rotate(planet.ringTilt);
        context.strokeStyle = planet.ringColor;
        context.lineWidth = Math.max(1.5, r * 0.08);
        context.beginPath();
        context.ellipse(0, 0, r * 1.85, r * 0.42, 0, 0, Math.PI * 2);
        context.stroke();
      }
      context.restore();
    });

    // 2. Glowing Constellation Fragments
    constellationFragments.forEach((frag) => {
      const shift = getParallaxOffset(frag.depth);
      const cx = frag.x * viewWidth + shift.x;
      const cy = frag.y * viewHeight + shift.y + Math.sin(seconds * 0.45 + frag.phase) * 4;
      const pulse = 0.55 + Math.sin(seconds * 1.2 + frag.phase) * 0.25;

      context.save();
      context.strokeStyle = `rgba(${frag.color}, ${0.26 * pulse})`;
      context.lineWidth = 1.1;
      context.beginPath();
      frag.nodes.forEach((node, idx) => {
        const nx = cx + node.dx * minDim;
        const ny = cy + node.dy * minDim;
        if (idx === 0) context.moveTo(nx, ny);
        else context.lineTo(nx, ny);
      });
      context.stroke();

      frag.nodes.forEach((node, idx) => {
        const nx = cx + node.dx * minDim;
        const ny = cy + node.dy * minDim;
        const nodeR = idx === 1 ? 2.6 : 1.9;
        context.fillStyle = `rgba(${frag.color}, ${0.85 * pulse})`;
        context.beginPath();
        context.arc(nx, ny, nodeR, 0, Math.PI * 2);
        context.fill();
      });
      context.restore();
    });

    // 3. Broken Astronomical Structures
    brokenStructures.forEach((item) => {
      const shift = getParallaxOffset(item.depth);
      const bx = item.x * viewWidth + shift.x;
      const by = item.y * viewHeight + shift.y + Math.sin(seconds * 0.35 + item.phase) * 6;
      const s = item.scale * minDim * 0.055;
      const rot = item.angle + Math.sin(seconds * item.driftSpeed + item.phase) * 0.06;

      context.save();
      context.translate(bx, by);
      context.rotate(rot);
      context.strokeStyle = "rgba(180, 198, 228, 0.34)";
      context.fillStyle = "rgba(28, 38, 66, 0.65)";
      context.lineWidth = 1.3;

      if (item.type === "arch") {
        context.beginPath();
        context.arc(0, 0, s, Math.PI * 1.05, Math.PI * 1.82);
        context.stroke();
        context.fillRect(-s * 1.08, -s * 0.1, s * 0.24, s * 0.9);
      } else if (item.type === "astrolabe") {
        context.strokeStyle = "rgba(225, 192, 128, 0.38)";
        context.beginPath();
        context.arc(0, 0, s * 0.95, 0.3, Math.PI * 1.45);
        context.stroke();
        context.beginPath();
        context.arc(0, 0, s * 0.62, Math.PI * 0.7, Math.PI * 1.9);
        context.stroke();
      } else {
        context.beginPath();
        context.moveTo(-s * 0.18, s * 0.75);
        context.lineTo(-s * 0.12, -s * 0.65);
        context.lineTo(s * 0.06, -s * 0.85);
        context.lineTo(s * 0.18, s * 0.75);
        context.closePath();
        context.fill();
        context.stroke();
      }
      context.restore();
    });

    // 4. Suspended Platforms
    suspendedPlatforms.forEach((plat) => {
      const shift = getParallaxOffset(plat.depth);
      const px = plat.x * viewWidth + shift.x;
      const py = plat.y * viewHeight + shift.y + Math.sin(seconds * 0.5 + plat.phase) * 5;
      const w = plat.width * viewWidth;
      const h = Math.max(8, w * 0.14);

      context.save();
      // Faint energy tether
      const tetherGrad = context.createLinearGradient(px, py + h, px, py + h + 42);
      tetherGrad.addColorStop(0, plat.crystalColor);
      tetherGrad.addColorStop(1, "rgba(120, 230, 255, 0)");
      context.strokeStyle = tetherGrad;
      context.globalAlpha = 0.28;
      context.lineWidth = 1.2;
      context.beginPath();
      context.moveTo(px, py + h);
      context.lineTo(px, py + h + 42);
      context.stroke();

      context.globalAlpha = 0.82;
      context.fillStyle = "rgba(24, 34, 58, 0.85)";
      context.strokeStyle = "rgba(196, 214, 244, 0.38)";
      context.lineWidth = 1.2;
      context.beginPath();
      context.moveTo(px - w * 0.5, py);
      context.lineTo(px + w * 0.5, py);
      context.lineTo(px + w * 0.32, py + h);
      context.lineTo(px - w * 0.32, py + h);
      context.closePath();
      context.fill();
      context.stroke();

      // Glowing underside crystal
      context.fillStyle = plat.crystalColor;
      context.beginPath();
      context.moveTo(px - w * 0.1, py + h);
      context.lineTo(px + w * 0.1, py + h);
      context.lineTo(px, py + h + 9);
      context.closePath();
      context.fill();
      context.restore();
    });
  }

  function drawAtmosphericEffects(context, seconds) {
    // Deep navy, midnight blue, and dark purple atmospheric wash
    const skyGrad = context.createLinearGradient(0, 0, 0, viewHeight);
    skyGrad.addColorStop(0, "rgba(4, 8, 22, 0.42)");
    skyGrad.addColorStop(0.5, "rgba(10, 21, 54, 0.25)");
    skyGrad.addColorStop(1, "rgba(38, 18, 68, 0.36)");
    context.fillStyle = skyGrad;
    context.fillRect(0, 0, viewWidth, viewHeight);

    // Soft golden ambient lighting around the planisphere horizon
    const goldShift = getParallaxOffset(0.1);
    const gx = viewWidth * 0.5 + goldShift.x;
    const gy = viewHeight * 0.52 + goldShift.y;
    const goldR = Math.max(viewWidth, viewHeight) * 0.48;
    const goldGrad = context.createRadialGradient(gx, gy, goldR * 0.05, gx, gy, goldR);
    goldGrad.addColorStop(0, "rgba(245, 207, 115, 0.09)");
    goldGrad.addColorStop(0.5, "rgba(138, 76, 214, 0.06)");
    goldGrad.addColorStop(1, "rgba(4, 8, 22, 0)");
    context.fillStyle = goldGrad;
    context.fillRect(0, 0, viewWidth, viewHeight);

    // Atmospheric light rays
    context.save();
    for (let i = 0; i < 3; i += 1) {
      const rayX = viewWidth * (0.2 + i * 0.3) + Math.sin(seconds * 0.14 + i) * 24;
      const rayGrad = context.createLinearGradient(rayX, 0, rayX + viewWidth * 0.12, viewHeight * 0.85);
      rayGrad.addColorStop(0, "rgba(245, 207, 115, 0.045)");
      rayGrad.addColorStop(1, "rgba(245, 207, 115, 0)");
      context.fillStyle = rayGrad;
      context.beginPath();
      context.moveTo(rayX - 28, 0);
      context.lineTo(rayX + 28, 0);
      context.lineTo(rayX + viewWidth * 0.16, viewHeight * 0.85);
      context.lineTo(rayX + viewWidth * 0.06, viewHeight * 0.85);
      context.closePath();
      context.fill();
    }

    // Small golden celestial particles
    for (let g = 0; g < 18; g += 1) {
      const gx = ((g * 0.17 + seconds * 0.012) % 1) * viewWidth;
      const gy = ((g * 0.23 - seconds * 0.018 + 10) % 1) * viewHeight;
      const gAlpha = 0.22 + 0.25 * Math.sin(seconds * 1.6 + g);
      context.fillStyle = `rgba(245, 207, 115, ${Math.max(0.05, gAlpha)})`;
      context.beginPath();
      context.arc(gx, gy, 1.35, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();

    observatoryNebulae.forEach((cloud) => {
      const shift = getParallaxOffset(cloud.depth);
      const cx = cloud.x * viewWidth + shift.x + Math.sin(seconds * 0.09 + cloud.phase) * 14;
      const cy = cloud.y * viewHeight + shift.y + Math.cos(seconds * 0.07 + cloud.phase) * 10;
      const r = Math.max(cloud.rx * viewWidth, cloud.ry * viewHeight);

      context.save();
      const grad = context.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
      grad.addColorStop(0, `rgba(${cloud.color}, ${cloud.alpha})`);
      grad.addColorStop(0.55, `rgba(${cloud.color}, ${cloud.alpha * 0.35})`);
      grad.addColorStop(1, `rgba(${cloud.color}, 0)`);
      context.fillStyle = grad;
      context.beginPath();
      context.arc(cx, cy, r, 0, Math.PI * 2);
      context.fill();
      context.restore();
    });
  }

  function drawGrandAmphitheaterEnvironment(context, seconds) {
    const minDim = Math.min(viewWidth, viewHeight);
    const shift = getParallaxOffset(0.18);
    const cx = viewWidth * 0.5 + shift.x;
    const cy = viewHeight * 0.5 + shift.y;

    context.save();
    // 1. Dramatic Lighting & Central Legendary Crystal Chamber Aura
    const chamberGrad = context.createRadialGradient(cx, cy, minDim * 0.05, cx, cy, minDim * 0.62);
    chamberGrad.addColorStop(0, "rgba(158, 255, 216, 0.14)");
    chamberGrad.addColorStop(0.45, "rgba(120, 180, 255, 0.08)");
    chamberGrad.addColorStop(1, "rgba(12, 18, 36, 0)");
    context.fillStyle = chamberGrad;
    context.beginPath();
    context.arc(cx, cy, minDim * 0.62, 0, Math.PI * 2);
    context.fill();

    // 2. Enormous Rotating Astronomical Rings
    const ringSpecs = [
      { r: 0.44, speed: 0.045, width: 1.8, color: "rgba(245, 207, 115, 0.24)", dash: [14, 10], markers: 4 },
      { r: 0.52, speed: -0.032, width: 2.2, color: "rgba(140, 224, 214, 0.22)", dash: [8, 14], markers: 6 },
      { r: 0.6, speed: 0.022, width: 1.4, color: "rgba(245, 207, 115, 0.16)", dash: [22, 12], markers: 3 },
      { r: 0.67, speed: -0.016, width: 1.1, color: "rgba(140, 224, 214, 0.14)", dash: [4, 10], markers: 5 },
    ];
    ringSpecs.forEach((ring) => {
      context.save();
      context.translate(cx, cy);
      context.rotate(seconds * ring.speed);
      context.shadowColor = ring.color;
      context.shadowBlur = 8;
      context.strokeStyle = ring.color;
      context.lineWidth = ring.width;
      context.setLineDash(ring.dash);
      context.beginPath();
      context.ellipse(0, 0, minDim * ring.r, minDim * ring.r * 0.78, 0, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);

      // Decorative orbital markers
      context.fillStyle = ring.color;
      for (let m = 0; m < ring.markers; m += 1) {
        const ma = (m / ring.markers) * Math.PI * 2;
        const mx = Math.cos(ma) * minDim * ring.r;
        const my = Math.sin(ma) * minDim * ring.r * 0.78;
        context.beginPath();
        context.arc(mx, my, 2.4, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    });

    // 3. Glowing Constellation Pathways bridging rings
    context.strokeStyle = "rgba(164, 224, 255, 0.16)";
    context.lineWidth = 1.2;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + seconds * 0.015;
      context.beginPath();
      context.moveTo(cx + Math.cos(a) * minDim * 0.28, cy + Math.sin(a) * minDim * 0.22);
      context.lineTo(cx + Math.cos(a + 0.35) * minDim * 0.56, cy + Math.sin(a + 0.35) * minDim * 0.44);
      context.stroke();
    }
    context.restore();
  }

  function drawGrandCelestialTemple(context, seconds) {
    const minDim = Math.min(viewWidth, viewHeight);

    // 1. Animated Star Showers
    starShowers.forEach((meteor) => {
      const shift = getParallaxOffset(meteor.depth);
      const cycle = (seconds * meteor.speed + meteor.phase) % 3.2;
      if (cycle > 1.2) return;
      const progress = cycle / 1.2;
      const mx = ((meteor.x + progress * 0.28) % 1.1) * viewWidth + shift.x;
      const my = ((meteor.y + progress * 0.22) % 0.85) * viewHeight + shift.y;
      const tailLen = meteor.length * minDim;
      const alpha = Math.sin(progress * Math.PI) * 0.75;

      context.save();
      const grad = context.createLinearGradient(mx, my, mx - tailLen, my - tailLen * 0.72);
      grad.addColorStop(0, `rgba(255, 244, 214, ${alpha})`);
      grad.addColorStop(1, "rgba(164, 224, 255, 0)");
      context.strokeStyle = grad;
      context.lineWidth = 1.8;
      context.beginPath();
      context.moveTo(mx, my);
      context.lineTo(mx - tailLen, my - tailLen * 0.72);
      context.stroke();
      context.restore();
    });

    // 2. Illuminated Constellation Pillars
    templePillars.forEach((pillar) => {
      const shift = getParallaxOffset(pillar.depth);
      const px = pillar.x * viewWidth + shift.x;
      const py = pillar.y * viewHeight + shift.y + Math.sin(seconds * 0.4 + pillar.phase) * 4;
      const pw = Math.max(12, pillar.width * viewWidth);
      const ph = pillar.height * viewHeight;
      const pulse = 0.65 + Math.sin(seconds * 1.4 + pillar.phase) * 0.35;

      context.save();
      context.fillStyle = "rgba(18, 26, 48, 0.78)";
      context.strokeStyle = `rgba(${pillar.color}, 0.42)`;
      context.lineWidth = 1.2;
      context.fillRect(px - pw * 0.5, py - ph * 0.5, pw, ph);
      context.strokeRect(px - pw * 0.5, py - ph * 0.5, pw, ph);

      // Glowing constellation rune nodes along the pillar
      for (let i = 0; i < 3; i += 1) {
        const ny = py - ph * 0.3 + i * (ph * 0.3);
        context.fillStyle = `rgba(${pillar.color}, ${0.85 * pulse})`;
        context.beginPath();
        context.arc(px, ny, 2.4, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    });

    // 3. Golden Percussion Machinery
    goldenMachinery.forEach((gear) => {
      const shift = getParallaxOffset(gear.depth);
      const gx = gear.x * viewWidth + shift.x;
      const gy = gear.y * viewHeight + shift.y;
      const gr = gear.radius * minDim;
      const rot = seconds * gear.speed;

      context.save();
      context.translate(gx, gy);
      context.rotate(rot);
      context.strokeStyle = "rgba(245, 207, 115, 0.42)";
      context.lineWidth = 1.4;
      context.beginPath();
      context.arc(0, 0, gr, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.arc(0, 0, gr * 0.55, 0, Math.PI * 2);
      context.stroke();

      for (let t = 0; t < gear.teeth; t += 1) {
        const a = (t / gear.teeth) * Math.PI * 2;
        context.beginPath();
        context.moveTo(Math.cos(a) * gr * 0.88, Math.sin(a) * gr * 0.88);
        context.lineTo(Math.cos(a) * gr * 1.14, Math.sin(a) * gr * 1.14);
        context.stroke();
      }
      context.restore();
    });
  }

  function render(timestamp) {
    if (sceneTransitionActive) {
      context.drawImage(backgroundLayer, 0, 0, viewWidth, viewHeight);
      if (currentScene === "amphitheater") {
        context.globalAlpha = 1 - sceneTransitionProgress;
        drawAmphitheaterGears(context);
      }
      context.globalAlpha = sceneTransitionProgress;
      context.drawImage(transitionLayer, 0, 0, viewWidth, viewHeight);
      if (transitionTargetScene === "resonance") {
        drawChamberAnimations(context, timestamp);
      }
      context.globalAlpha = 1;
    } else {
      context.drawImage(backgroundLayer, 0, 0, viewWidth, viewHeight);
      if (currentScene === "amphitheater") {
        drawAmphitheaterGears(context);
      } else if (currentScene === "resonance") {
        drawChamberAnimations(context, timestamp);
      }
    }

    const seconds = motionEnabled ? timestamp / 1000 : 0;
    drawAtmosphericEffects(context, seconds);

    starField.forEach((star) => {
      const shift = getParallaxOffset(star.depth || 0.15);
      const sx = (star.x * viewWidth + shift.x + viewWidth) % viewWidth;
      const sy = (star.y * viewHeight + shift.y + viewHeight) % viewHeight;
      const twinkle = (Math.sin(seconds * star.frequency + star.phase) + 1) / 2;
      context.fillStyle = `rgba(${star.color}, ${star.opacity * (0.45 + twinkle * 0.55)})`;
      context.beginPath();
      context.arc(sx, sy, star.radius, 0, Math.PI * 2);
      context.fill();
    });

    drawObservatoryEnvironment(context, seconds);
    drawGrandAmphitheaterEnvironment(context, seconds);
    drawGrandCelestialTemple(context, seconds);

    particleField.forEach((particle) => {
      const shift = getParallaxOffset(particle.depth || 0.22);
      const y = (particle.y * viewHeight - seconds * particle.speed + shift.y) % viewHeight;
      const x =
        particle.x * viewWidth +
        shift.x +
        Math.sin(seconds * 0.22 + particle.phase) * viewWidth * 0.012;
      const opacity = particle.opacity * (0.72 + Math.sin(seconds + particle.phase) * 0.28);
      context.globalAlpha = opacity;
      context.drawImage(
        particleGlow,
        x - particle.size / 2,
        (y + viewHeight) % viewHeight - particle.size / 2,
        particle.size,
        particle.size,
      );
    });

    context.globalAlpha = 1;
    drawPlanisphere(context, motionEnabled ? timestamp : 0);
    if (currentLevel > 0) {
      drawTiltingBalanceBeam(context, motionEnabled ? timestamp : 0);
      drawSecondPortalActivation(context);
      drawThirdPortalActivation(context);
      drawFourthPortalActivation(context);
      drawGrandSkyPortal(context);
      drawVictorySequence(context, motionEnabled ? timestamp / 1000 : 0);
    } else {
      drawPortalActivation(context);
    }
  }

  function frame(timestamp) {
    if (previousTime === 0) {
      previousTime = timestamp;
    }

    const elapsed = Math.min((timestamp - previousTime) / 1000, 0.25);
    previousTime = timestamp;
    accumulator += elapsed;

    while (accumulator >= fixedStep) {
      update(fixedStep);
      accumulator -= fixedStep;
    }

    render(timestamp);
    window.requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resizeCanvas);
  window.visualViewport?.addEventListener("resize", resizeCanvas);
  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (gameMode !== "playing" || portalActivationStarted || secondPortalStarted) return;

    const bounds = canvas.getBoundingClientRect();
    const discIndex = findDiscAt(event.clientX - bounds.left, event.clientY - bounds.top);
    if (discIndex === -1) return;

    soundEngine.unlock();
    selectDisc(discIndex);
    activeDiscIndex = discIndex;
    hoveredDiscIndex = discIndex;
    activePointerId = event.pointerId;
    lastPointerAngle = getPointerAngle(event);
    lastPointerTime = event.timeStamp;
    planisphereDiscs[discIndex].velocity = 0;
    planisphereDiscs[discIndex].targetRotation = null;
    planisphereDiscs[discIndex].holdDirection = 0;
    canvas.classList.add("disc-dragging");
    canvas.classList.remove("disc-hovered");
    canvas.setPointerCapture(event.pointerId);
    updateDiscHud();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerId === activePointerId && activeDiscIndex !== -1) {
      const disc = planisphereDiscs[activeDiscIndex];
      const angle = getPointerAngle(event);
      const angleDelta = normalizedAngleDelta(angle - lastPointerAngle);
      const elapsed = Math.max((event.timeStamp - lastPointerTime) / 1000, 1 / 120);

      disc.rotation += angleDelta;
      disc.velocity = Math.max(-5, Math.min(5, angleDelta / elapsed));
      lastPointerAngle = angle;
      lastPointerTime = event.timeStamp;
      checkDiscSlotCrossings(activeDiscIndex);
      if (gameMode === "playing" && currentLevel === 0) updatePuzzleState(0);
      updateDiscHud();
      return;
    }

    hoveredDiscIndex = findDiscAt(
      event.clientX - canvas.getBoundingClientRect().left,
      event.clientY - canvas.getBoundingClientRect().top,
    );
    canvas.classList.toggle("disc-hovered", hoveredDiscIndex !== -1);
  });
  canvas.addEventListener(
    "wheel",
    (event) => {
      if (gameMode !== "playing" || portalActivationStarted || secondPortalStarted) return;
      const bounds = canvas.getBoundingClientRect();
      const discIndex = findDiscAt(event.clientX - bounds.left, event.clientY - bounds.top);
      if (discIndex === -1) return;

      event.preventDefault();
      if (event.timeStamp - lastWheelTime < 35) return;
      lastWheelTime = event.timeStamp;
      stepDiscRotation(discIndex, event.deltaY > 0 ? 1 : -1, Math.PI / 24);
    },
    { passive: false },
  );
  const endDiscDrag = (event) => {
    if (event.pointerId !== activePointerId) return;

    activePointerId = null;
    activeDiscIndex = -1;
    canvas.classList.remove("disc-dragging");
    updateDiscHud();
  };
  canvas.addEventListener("pointerup", endDiscDrag);
  canvas.addEventListener("pointercancel", endDiscDrag);
  canvas.addEventListener("lostpointercapture", endDiscDrag);
  canvas.addEventListener("pointerleave", () => {
    if (activePointerId === null) {
      hoveredDiscIndex = -1;
      canvas.classList.remove("disc-hovered");
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      previousTime = 0;
      accumulator = 0;
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!motionEnabled || viewWidth <= 0 || viewHeight <= 0) return;
    const rect = canvas.getBoundingClientRect();
    const normX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const normY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    cameraState.targetX = Math.max(-1, Math.min(1, normX)) * cameraState.maxPanX;
    cameraState.targetY = Math.max(-1, Math.min(1, normY)) * cameraState.maxPanY;
  });

  window.MarimbaPlanisphereModule = {
    getLevelCount: () => levels.length,
    getCurrentLevel: () => currentLevel,
    getScore: () => computeFinalScore(),
    getSavedProgress: () => victorySequenceState.savedProgress,
  };

  resizeCanvas();
  createParticleGlow();
  createIndicatorGlowSprites();
  initializeGameUi();
  window.requestAnimationFrame(frame);
})();