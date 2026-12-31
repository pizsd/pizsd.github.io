(function () {
  const storageKey = 'Stellar.theme';
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const transitionClass = 'theme-transition';
  const transitionDuration = 560;
  let hasExplicitTheme = readSavedTheme() !== null;
  let transitionTimer = 0;

  function readSavedTheme() {
    try {
      const savedTheme = window.localStorage.getItem(storageKey);
      return savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : null;
    } catch (error) {
      return null;
    }
  }

  function saveTheme(theme) {
    hasExplicitTheme = true;
    try {
      window.localStorage.setItem(storageKey, theme);
    } catch (error) {
      console.warn('[theme-toggle] Unable to save theme preference:', error);
    }
  }

  function getActiveTheme() {
    const theme = document.documentElement.getAttribute('data-theme');
    if (theme === 'light' || theme === 'dark') return theme;
    return mediaQuery.matches ? 'dark' : 'light';
  }

  function createButton() {
    const container = document.querySelector('.l_left .leftbar-container');
    if (!container || container.querySelector('.theme-toggle')) return;

    const button = document.createElement('button');
    button.className = 'theme-toggle';
    button.type = 'button';
    button.innerHTML = [
      '<svg class="theme-toggle-icon theme-toggle-icon-moon" aria-hidden="true" viewBox="0 0 24 24">',
      '<path fill="currentColor" d="M20.7 14.4A8.5 8.5 0 0 1 9.6 3.3 9 9 0 1 0 20.7 14.4Z"/>',
      '</svg>',
      '<svg class="theme-toggle-icon theme-toggle-icon-sun" aria-hidden="true" viewBox="0 0 24 24">',
      '<path fill="currentColor" d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1Zm0 17a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1ZM5.6 4.2 7 5.6A1 1 0 0 1 5.6 7L4.2 5.6a1 1 0 0 1 1.4-1.4Zm12.8 12.8 1.4 1.4a1 1 0 0 1-1.4 1.4L17 18.4a1 1 0 0 1 1.4-1.4ZM2 12a1 1 0 0 1 1-1h2a1 1 0 1 1 0 2H3a1 1 0 0 1-1-1Zm17 0a1 1 0 0 1 1-1h2a1 1 0 1 1 0 2h-2a1 1 0 0 1-1-1ZM5.6 17a1 1 0 0 1 1.4 1.4l-1.4 1.4a1 1 0 0 1-1.4-1.4L5.6 17Zm12.8-12.8a1 1 0 0 1 1.4 1.4L18.4 7A1 1 0 0 1 17 5.6l1.4-1.4Z"/>',
      '</svg>'
    ].join('');

    container.appendChild(button);
  }

  function updateButton(theme) {
    const button = document.querySelector('.theme-toggle');
    if (!button) return;

    const nextThemeName = theme === 'dark' ? '浅色' : '深色';
    const label = `切换到${nextThemeName}模式`;
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  }

  function updateGiscus(theme) {
    const container = document.getElementById('giscus');
    if (container) container.setAttribute('data-theme', theme);

    const frame = document.querySelector('#comments .giscus-frame');
    if (frame?.contentWindow) {
      frame.contentWindow.postMessage({
        giscus: {
          setConfig: { theme }
        }
      }, 'https://giscus.app');
    }
  }

  function notifyThemeChange(theme) {
    if (typeof utils !== 'undefined' && utils.dark?.method?.toggle) {
      utils.dark.mode = theme;
      utils.dark.method.toggle.start();
    }

    updateButton(theme);
    updateGiscus(theme);
  }

  // 让全站在 0.5s 内把所有配色属性一起渐变过去（样式见 custom.css 的 .theme-transition）。
  // 类名只在切换过程中存在，切换结束后立刻移除，不影响日常的交互动效。
  function prepareThemeTransition() {
    const root = document.documentElement;
    const button = document.querySelector('.theme-toggle');

    if (reducedMotionQuery.matches) {
      window.clearTimeout(transitionTimer);
      root.classList.remove(transitionClass);
      button?.classList.remove('is-toggling');
      return;
    }

    root.classList.add(transitionClass);
    button?.classList.add('is-toggling');
    // 强制一次样式计算：让过渡的起始值停在旧主题上，避免与主题变更同帧被合并成瞬变
    void root.offsetWidth;

    window.clearTimeout(transitionTimer);
    transitionTimer = window.setTimeout(() => {
      root.classList.remove(transitionClass);
      document.querySelector('.theme-toggle')?.classList.remove('is-toggling');
    }, transitionDuration);
  }

  function applyTheme(theme, persist) {
    document.documentElement.setAttribute('data-theme', theme);
    if (persist) saveTheme(theme);
    notifyThemeChange(theme);
  }

  function switchTheme(theme, persist) {
    prepareThemeTransition();
    applyTheme(theme, persist);
  }

  function toggleTheme() {
    switchTheme(getActiveTheme() === 'dark' ? 'light' : 'dark', true);
  }

  function handleSystemThemeChange() {
    if (hasExplicitTheme) return;

    // 跟随系统时需要移除 data-theme，让 CSS 里的媒体查询重新接管
    prepareThemeTransition();
    document.documentElement.removeAttribute('data-theme');
    notifyThemeChange(getActiveTheme());
  }

  function initialize() {
    createButton();

    const button = document.querySelector('.theme-toggle');
    if (!button) return;

    button.addEventListener('click', toggleTheme);
    notifyThemeChange(getActiveTheme());
    mediaQuery.addEventListener('change', handleSystemThemeChange);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }
})();
