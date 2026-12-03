/**
 * Tracks the pointer inside an element and exposes it as CSS variables.
 * Pair with the `.spotlight` class in index.css.
 */
export function updateSpotlight(event) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  el.style.setProperty("--my", `${event.clientY - rect.top}px`);
}
