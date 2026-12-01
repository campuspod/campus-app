/**
 * Public-page theme (light / dark). Runs inline before the page paints: uses the visitor's
 * saved choice from the `cp-theme` cookie (a display preference only), otherwise their
 * system setting. Sets <html data-theme="light|dark">.
 */
export const THEME_COOKIE = "cp-theme";

export const THEME_SCRIPT =
  "(function(){try{var m=document.cookie.match(/(?:^|; )cp-theme=(light|dark)/);" +
  "var t=m?m[1]:(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');" +
  "document.documentElement.dataset.theme=t;}catch(e){}})();";
