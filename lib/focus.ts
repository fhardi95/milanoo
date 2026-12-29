/** Moves keyboard focus to the page content after the focused control has been removed. */
export const focusMain = () => document.getElementById('main')?.focus({ preventScroll: true });
