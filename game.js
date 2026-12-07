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
  const starField = [];
  const particleField = [];
  const particleGlow = document.createElement("canvas");
  const particleGlowContext = particleGlow.getContext("2d");
  let previousTime = 0;
  let accumulator = 0;
  let viewWidth = 0;
  let viewHeight = 0;

  if (!backgroundContext || !particleGlowContext) {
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

  function drawBackground() {
    backgroundLayer.width = canvas.width;
    backgroundLayer.height = canvas.height;
    backgroundContext.setTransform(
      canvas.width / viewWidth,
      0,
      0,
      canvas.height / viewHeight,
      0,
      0,
    );

    const sky = backgroundContext.createLinearGradient(0, 0, 0, viewHeight);
    sky.addColorStop(0, "#080d24");
    sky.addColorStop(0.48, "#111b3a");
    sky.addColorStop(1, "#050817");
    backgroundContext.fillStyle = sky;
    backgroundContext.fillRect(0, 0, viewWidth, viewHeight);

    const horizonLight = backgroundContext.createRadialGradient(
      viewWidth * 0.5,
      viewHeight * 0.5,
      0,
      viewWidth * 0.5,
      viewHeight * 0.5,
      Math.max(viewWidth, viewHeight) * 0.78,
    );
    horizonLight.addColorStop(0, "rgba(45, 70, 131, 0.18)");
    horizonLight.addColorStop(1, "rgba(5, 8, 23, 0)");
    backgroundContext.fillStyle = horizonLight;
    backgroundContext.fillRect(0, 0, viewWidth, viewHeight);

    nebulaClouds.forEach((cloud) => drawNebula(backgroundContext, cloud));

    const atmosphericGlow = backgroundContext.createRadialGradient(
      viewWidth * 0.5,
      viewHeight * 0.92,
      0,
      viewWidth * 0.5,
      viewHeight * 0.92,
      viewHeight * 0.72,
    );
    atmosphericGlow.addColorStop(0, "rgba(47, 105, 179, 0.12)");
    atmosphericGlow.addColorStop(1, "rgba(47, 105, 179, 0)");
    backgroundContext.fillStyle = atmosphericGlow;
    backgroundContext.fillRect(0, 0, viewWidth, viewHeight);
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
    const starCount = Math.min(240, Math.max(70, Math.round(area / 6200)));
    const particleCount = Math.min(30, Math.max(12, Math.round(area / 42000)));
    const starColors = ["219, 231, 255", "183, 199, 255", "255, 232, 214"];

    starField.length = 0;
    particleField.length = 0;

    for (let index = 0; index < starCount; index += 1) {
      starField.push({
        x: Math.random(),
        y: Math.random(),
        radius: Math.random() * 1.05 + 0.35,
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
    createAmbientFields();
  }

  function update(_deltaTime) {
    // Add game state updates here; this is called at a fixed 60 Hz.
  }

  function render(timestamp) {
    context.drawImage(backgroundLayer, 0, 0, viewWidth, viewHeight);

    const seconds = timestamp / 1000;
    particleField.forEach((particle) => {
      const y = (particle.y * viewHeight - seconds * particle.speed) % viewHeight;
      const x =
        particle.x * viewWidth +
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

    starField.forEach((star) => {
      const twinkle = (Math.sin(seconds * star.frequency + star.phase) + 1) / 2;
      context.fillStyle = `rgba(${star.color}, ${star.opacity * (0.45 + twinkle * 0.55)})`;
      context.beginPath();
      context.arc(star.x * viewWidth, star.y * viewHeight, star.radius, 0, Math.PI * 2);
      context.fill();
    });

    context.globalAlpha = 1;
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
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      previousTime = 0;
      accumulator = 0;
    }
  });

  resizeCanvas();
  createParticleGlow();
  window.requestAnimationFrame(frame);
})();