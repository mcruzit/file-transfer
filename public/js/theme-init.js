(function () {
    var stored = null;
    try {
        stored = localStorage.getItem('color-scheme');
    } catch (e) {
        stored = null;
    }

    var metaContent = (stored === 'dark' || stored === 'light') ? stored : 'light dark';
    var metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) {
        metaScheme.setAttribute('content', metaContent);
    }

    var prefersDark = false;
    try {
        prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch (e) {
        prefersDark = true;
    }

    var resolved = (stored === 'dark' || stored === 'light') ? stored : (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', resolved);

    var themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
        themeColor.setAttribute('content', resolved === 'dark' ? '#110E07' : '#FAF6EE');
    }
})();
