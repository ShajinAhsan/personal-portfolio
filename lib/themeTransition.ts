let themeTransitionTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Temporarily enables `.theme-transition` on `<html>` only during an explicit
 * theme switch so the browser does not evaluate a universal transition selector
 * across the entire DOM during normal scrolling, hovering, and animations.
 */
export function triggerThemeTransition(): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.add("theme-transition");
  if (themeTransitionTimer !== null) {
    clearTimeout(themeTransitionTimer);
  }
  themeTransitionTimer = setTimeout(() => {
    root.classList.remove("theme-transition");
    themeTransitionTimer = null;
  }, 380);
}
