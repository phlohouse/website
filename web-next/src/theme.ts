// The docs (Blume) keep the reader's choice under this key, on the same origin. Sharing it keeps both parts of the site in one theme.
const KEY = 'blume-theme'

// Runs in <head> before anything paints, and again when the browser brings a page back from its history.
// Without a choice, the page follows the device.
export const THEME_SCRIPT = `(()=>{const q=matchMedia("(prefers-color-scheme: light)");const apply=()=>{let s=null;try{s=localStorage.getItem("${KEY}")}catch{}document.documentElement.dataset.theme=s==="light"||s==="dark"?s:q.matches?"light":"dark"};apply();q.addEventListener("change",apply);addEventListener("pageshow",(e)=>{if(e.persisted)apply()});addEventListener("storage",apply)})();`

export function toggleTheme() {
  const root = document.documentElement
  const next = root.dataset.theme === 'light' ? 'dark' : 'light'
  root.dataset.theme = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // Storage is blocked: the choice lasts for this page.
  }
}
