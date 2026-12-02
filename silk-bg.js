// Zero-GPU Silk Backdrop (pure CSS gradient — frees 100% of WebGL GPU swapchain for live CDP tiles!)
(() => {
  const canvas = document.getElementById("silkBgCanvas");
  if (!canvas) return;
  canvas.style.display = "none";
  document.body.style.background =
    "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 38%, #f4ede4 68%, #f8fafc 100%)";
})();
