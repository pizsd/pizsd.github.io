(function () {
  const sitebg = document.querySelector('body > .sitebg');
  if (!sitebg) return;

  const holder = sitebg.querySelector('.siteblur') || sitebg;
  let canvas = document.getElementById('background-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'background-canvas';
    holder.prepend(canvas);
  }

  // Local replacement for the article's `import { createNoise2D } from 'simplex-noise'`.
  function createNoise2D() {
    const seed = 0x5f3759df;

    function hash(x, y) {
      let h = x * 374761393 + y * 668265263 + seed;
      h = (h ^ (h >> 13)) * 1274126177;
      return ((h ^ (h >> 16)) >>> 0) / 4294967295;
    }

    function fade(t) {
      return t * t * t * (t * (t * 6 - 15) + 10);
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function valueNoise(x, y) {
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const tx = fade(x - x0);
      const ty = fade(y - y0);
      const a = hash(x0, y0);
      const b = hash(x0 + 1, y0);
      const c = hash(x0, y0 + 1);
      const d = hash(x0 + 1, y0 + 1);
      return lerp(lerp(a, b, tx), lerp(c, d, tx), ty) * 2 - 1;
    }

    return function noise2D(x, y) {
      let value = 0;
      let amplitude = 0.58;
      let frequency = 1;
      let total = 0;

      for (let i = 0; i < 4; i++) {
        value += valueNoise(x * frequency, y * frequency) * amplitude;
        total += amplitude;
        amplitude *= 0.52;
        frequency *= 2;
      }

      return value / total;
    };
  }

  function drawBackground(status, theme = 'light') {
    const canvas = document.getElementById('background-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = Math.max(1, Math.round(window.innerWidth));
    const H = Math.max(1, Math.round(window.innerHeight));
    canvas.width = W;
    canvas.height = H;

    const keyW = 'background-canvas-width';
    const keyH = 'background-canvas-height';
    const keyData = 'background-canvas-data';
    const keyCacheTime = 'background-canvas-cache-time';
    const keyTheme = 'background-theme';
    const keyVersion = 'background-cache-version';
    const cacheVersion = '3';
    const cachedW = localStorage.getItem(keyW);
    const cachedH = localStorage.getItem(keyH);
    const cachedImg = localStorage.getItem(keyData);
    const cachedCacheTime = localStorage.getItem(keyCacheTime);
    const cachedTheme = localStorage.getItem(keyTheme);
    const cachedVersion = localStorage.getItem(keyVersion);
    const currentTime = new Date().getTime();

    if (cachedImg && +cachedW === W && +cachedH === H && (currentTime - cachedCacheTime < 10 * 60 * 1000) && !status && cachedTheme === theme && cachedVersion === cacheVersion) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(img, 0, 0);
      };
      img.src = cachedImg;
      return;
    }

    console.log('[background] start drawing');
    const noise2D = new createNoise2D();

    const cols = W;
    const rows = H;
    const cellSize = 1;
    const contourLevels = 18;
    const noiseScale = 4.4;

    const heightMap = [];
    for (let y = 0; y <= rows; y++) {
      heightMap[y] = [];
      for (let x = 0; x <= cols; x++) {
        const nx = x / cols;
        const ny = y / rows;
        heightMap[y][x] = noise2D(nx * noiseScale, ny * noiseScale);
      }
    }

    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < contourLevels; i++) {
      const level = -1 + (2 * i) / contourLevels;
      drawContour(ctx, cellSize, cols, rows, heightMap, level, theme);
    }

    try {
      const dataURL = canvas.toDataURL('image/png');
      localStorage.setItem(keyW, W);
      localStorage.setItem(keyH, H);
      localStorage.setItem(keyData, dataURL);
      localStorage.setItem(keyCacheTime, currentTime);
      localStorage.setItem(keyTheme, theme);
      localStorage.setItem(keyVersion, cacheVersion);
      console.log('[Background] cached');
    } catch (err) {
      console.warn('[Background] localStorage cache failed:', err);
    }
  }

  function drawSmoothLine(ctx, points) {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length - 2; i++) {
      const xc = (points[i][0] + points[i + 1][0]) / 2;
      const yc = (points[i][1] + points[i + 1][1]) / 2;
      ctx.quadraticCurveTo(points[i][0], points[i][1], xc, yc);
    }
    const n = points.length;
    ctx.quadraticCurveTo(points[n - 2][0], points[n - 2][1], points[n - 1][0], points[n - 1][1]);
    ctx.stroke();
  }

  function drawContour(ctx, cellSize, cols, rows, heightMap, level, theme) {
    if (theme === 'light') {
      ctx.strokeStyle = 'rgba(0,0,0,0.05)';
    } else if (theme === 'dark') {
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,0.05)';
    }
    ctx.lineWidth = 1;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const tl = heightMap[y][x];
        const tr = heightMap[y][x + 1];
        const br = heightMap[y + 1][x + 1];
        const bl = heightMap[y + 1][x];

        const sx = x * cellSize;
        const sy = y * cellSize;

        const interpolate = (v1, v2, p1, p2) => {
          const t = (level - v1) / (v2 - v1);
          return [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t];
        };

        const points = [];

        if ((tl - level) * (tr - level) < 0)
          points.push(interpolate(tl, tr, [sx, sy], [sx + cellSize, sy]));
        if ((tr - level) * (br - level) < 0)
          points.push(interpolate(tr, br, [sx + cellSize, sy], [sx + cellSize, sy + cellSize]));
        if ((br - level) * (bl - level) < 0)
          points.push(interpolate(br, bl, [sx + cellSize, sy + cellSize], [sx, sy + cellSize]));
        if ((bl - level) * (tl - level) < 0)
          points.push(interpolate(bl, tl, [sx, sy + cellSize], [sx, sy]));

        if (points.length >= 2) {
          drawSmoothLine(ctx, points);
        }
      }
    }
  }

  function targetPageRerender(status) {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    let theme = 'light';
    if (currentTheme) {
      theme = currentTheme;
    } else {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    drawBackground(Boolean(status), theme);
  }

  let rerenderFrame = 0;
  let pendingForceRerender = false;

  function schedulePageRerender(force) {
    pendingForceRerender = pendingForceRerender || Boolean(force);
    if (rerenderFrame) return;

    rerenderFrame = window.requestAnimationFrame(() => {
      const shouldForceRerender = pendingForceRerender;
      rerenderFrame = 0;
      pendingForceRerender = false;
      targetPageRerender(shouldForceRerender);
    });
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => schedulePageRerender(true), 180);
  });

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => schedulePageRerender(false));

  const observer = new MutationObserver(() => schedulePageRerender(false));
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => targetPageRerender(false));
  } else {
    targetPageRerender(false);
  }
})();
