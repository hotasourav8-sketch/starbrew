const AUTO_DISMISS_MS = 2600;

export function initSplash({ overlayEl, enterBtnEl, replayBtnEl }) {
  let dismissTimer = null;

  function hideSplash() {
    if (dismissTimer) {
      clearTimeout(dismissTimer);
      dismissTimer = null;
    }
    overlayEl.classList.add("is-hidden");
    overlayEl.setAttribute("aria-hidden", "true");
  }

  function showSplash() {
    if (dismissTimer) {
      clearTimeout(dismissTimer);
      dismissTimer = null;
    }
    overlayEl.classList.remove("is-hidden");
    overlayEl.removeAttribute("aria-hidden");
    dismissTimer = window.setTimeout(hideSplash, AUTO_DISMISS_MS);
  }

  enterBtnEl.addEventListener("click", hideSplash);
  replayBtnEl.addEventListener("click", showSplash);

  // Auto-slide upward after ~2.6s on initial load
  dismissTimer = window.setTimeout(hideSplash, AUTO_DISMISS_MS);

  return { showSplash, hideSplash };
}
