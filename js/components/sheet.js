import { openOverlay } from "./modal.js";

export function openSheet(options = {}) {
  return openOverlay({ ...options, variant: "sheet" });
}
