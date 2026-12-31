(function () {
  const storageKey = 'Stellar.theme';

  try {
    const savedTheme = window.localStorage.getItem(storageKey);
    if (savedTheme === 'light' || savedTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', savedTheme);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  } catch (error) {
    document.documentElement.removeAttribute('data-theme');
  }
})();
