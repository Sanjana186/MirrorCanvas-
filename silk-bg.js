// Real-time 60fps WebGL Liquid-Silk Wave Backdrop (with smooth 2D Canvas fallback)
(() => {
  const canvas = document.getElementById("silkBgCanvas");
  if (!canvas) return;

  const gl =
    canvas.getContext("webgl", {
      alpha: false,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance"
    }) ||
    canvas.getContext("experimental-webgl", {
      alpha: false,
      antialias: true,
      preserveDrawingBuffer: true
    });

  let width = 0;
  let height = 0;
  let rafId = null;
  let needsStaticRedraw = true;
  let startTime = performance.now();

  function resizeCanvas() {
    const dpr = window.innerWidth > 1280 ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
    width = Math.max(1, Math.floor(window.innerWidth * dpr));
    height = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      needsStaticRedraw = true;
    }
    if (gl) {
      gl.viewport(0, 0, width, height);
    }
  }

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function initWebGL() {
    const vertSrc = `
      attribute vec2 a_pos;
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision highp float;
      uniform vec2 u_res;
      uniform float u_time;

      float silkHeight(vec2 q, float t) {
        // Diagonal S-curve carrier bending continuously across the viewport
        float s1 = sin(q.x * 1.35 - t * 0.26) * 0.42 + cos(q.x * 0.68 + t * 0.17) * 0.26;
        float s2 = sin(q.y * 1.15 - q.x * 0.55 + t * 0.21) * 0.22;

        // Layered satin folds with gentle undulating ripple deformation
        float fold1 = sin(q.y * 2.85 + s1 * 2.55 - t * 0.34);
        float fold2 = sin(q.y * 4.95 - q.x * 1.25 + fold1 * 0.92 + s2 * 1.8 + t * 0.28);
        float fold3 = sin(q.y * 7.80 + q.x * 1.75 - fold2 * 0.55 - t * 0.22);
        float ripple = cos((q.x * 2.1 - q.y * 1.9) + s1 * 1.4 + t * 0.40) * 0.18;

        return fold1 * 0.52 + fold2 * 0.30 + fold3 * 0.16 + ripple;
      }

      void main() {
        float minDim = min(u_res.x, u_res.y);
        vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / minDim;

        // Diagonal orientation for sweeping satin ribbons
        float ang = -0.64;
        float c = cos(ang);
        float s = sin(ang);
        vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y);

        float t = u_time;
        float eps = 0.008;
        float hC = silkHeight(q, t);
        float hX = silkHeight(q + vec2(eps, 0.0), t);
        float hY = silkHeight(q + vec2(0.0, eps), t);

        // Compute surface normal for authentic silk lighting
        vec2 grad = vec2(hX - hC, hY - hC) / eps;
        vec3 normal = normalize(vec3(-grad.x * 0.32, -grad.y * 0.32, 1.0));

        // Soft studio key light + subtle secondary rim light
        vec3 lightDir = normalize(vec3(0.42, 0.54, 0.73));
        vec3 viewDir = vec3(0.0, 0.0, 1.0);
        vec3 halfVec = normalize(lightDir + viewDir);

        float diff = clamp(dot(normal, lightDir), 0.0, 1.0);
        float spec = pow(clamp(dot(normal, halfVec), 0.0, 1.0), 14.0);
        float ridge = smoothstep(0.15, 0.92, hC * 0.5 + 0.5);

        // Requested palette: pure white, cool-silver shadows (#B0BEC5 -> #CFD8DC), warm-champagne (#EFE4D6)
        vec3 pureWhite = vec3(1.0, 1.0, 1.0);
        vec3 silverDeep = vec3(0.690, 0.745, 0.773);   // #B0BEC5
        vec3 silverLight = vec3(0.812, 0.847, 0.863);  // #CFD8DC
        vec3 champagne = vec3(0.937, 0.894, 0.839);    // #EFE4D6

        // Base satin shading from deep silver troughs to light silver mid-folds to pure white crests
        float tone = clamp(diff * 0.72 + ridge * 0.38, 0.0, 1.0);
        vec3 col = mix(silverDeep, silverLight, smoothstep(0.08, 0.54, tone));
        col = mix(col, pureWhite, smoothstep(0.46, 0.90, tone));

        // Subtle warm-champagne refraction along fold inflection slopes
        float slopeBand = smoothstep(0.18, 0.82, length(grad) * 0.24) * (1.0 - smoothstep(0.75, 0.98, ridge));
        float champagneWave = 0.5 + 0.5 * sin(q.x * 1.9 + q.y * 1.3 - t * 0.32);
        col = mix(col, champagne, slopeBand * (0.28 + 0.24 * champagneWave));

        // Glossy white satin ridge highlights
        col = mix(col, pureWhite, clamp(spec * 0.82 + smoothstep(0.80, 0.98, ridge) * 0.45, 0.0, 1.0));

        // Keep overall surface luminous and crisp on pure white base
        col = clamp(col * 0.96 + vec3(0.04), 0.0, 1.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const vs = compileShader(gl.VERTEX_SHADER, vertSrc);
    const fs = compileShader(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return false;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const resLoc = gl.getUniformLocation(program, "u_res");
    const timeLoc = gl.getUniformLocation(program, "u_time");

    let lastRender = 0;
    function frame(now) {
      const hasTiles = Boolean(document.querySelector(".tile-card"));
      if (!document.hidden && (needsStaticRedraw || (!hasTiles && now - lastRender >= 80))) {
        needsStaticRedraw = false;
        lastRender = now;
        const elapsed = (now - startTime) * 0.001;
        gl.uniform2f(resLoc, width, height);
        gl.uniform1f(timeLoc, elapsed);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);
    return true;
  }

  function initFallback2D() {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function draw(now) {
      if (!document.hidden) {
        const t = (now - startTime) * 0.0007;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);

        for (let i = 0; i < 6; i++) {
          const offset = i / 6;
          const yBase = height * (0.12 + offset * 0.85);
          const grad = ctx.createLinearGradient(0, yBase - 220, width, yBase + 220);
          grad.addColorStop(0, "rgba(255, 255, 255, 0)");
          grad.addColorStop(0.28, "rgba(176, 190, 197, 0.42)");
          grad.addColorStop(0.48, "rgba(239, 228, 214, 0.34)");
          grad.addColorStop(0.65, "rgba(207, 216, 220, 0.45)");
          grad.addColorStop(0.82, "rgba(255, 255, 255, 0.92)");
          grad.addColorStop(1, "rgba(255, 255, 255, 0)");

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, height);
          for (let x = 0; x <= width; x += Math.max(24, Math.floor(width / 28))) {
            const nx = x / width;
            const wave =
              Math.sin(nx * 4.2 + t + i * 1.1) * 90 +
              Math.cos(nx * 2.4 - t * 0.8 + i) * 55;
            ctx.lineTo(x, yBase - nx * height * 0.35 + wave);
          }
          ctx.lineTo(width, height);
          ctx.closePath();
          ctx.fill();
        }
      }
      rafId = requestAnimationFrame(draw);
    }

    rafId = requestAnimationFrame(draw);
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  if (!(gl && initWebGL())) {
    initFallback2D();
  }
})();
