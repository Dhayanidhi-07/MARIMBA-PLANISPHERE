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
  let previousTime = 0;
  let accumulator = 0;

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(bounds.width * pixelRatio);
    const pixelHeight = Math.round(bounds.height * pixelRatio);

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function update(_deltaTime) {
    // Add game state updates here; this is called at a fixed 60 Hz.
  }

  function render() {
    const bounds = canvas.getBoundingClientRect();
    context.clearRect(0, 0, bounds.width, bounds.height);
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

    render();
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
  window.requestAnimationFrame(frame);
})();