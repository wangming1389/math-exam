export const THEME_STORAGE_KEY = "math-theme";

// Apply the preference before page content paints to avoid a flash of the wrong theme.
export const THEME_BOOTSTRAP = `(function(){var value;try{value=localStorage.getItem('${THEME_STORAGE_KEY}')}catch(e){}var theme=value==='light'||value==='dark'?value:window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=theme;})();`;
