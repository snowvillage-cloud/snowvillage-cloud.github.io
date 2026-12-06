import { NEW_YEAR_EVENT, isNewYearActive, isNewYearPreview } from "./calendar.js";

const preview = isNewYearPreview(new URL(window.location.href));
const storageKey = `snowvillage:${NEW_YEAR_EVENT.id}:seen`;
let shown = false;
let card = null;
let pending = false;
let timer;

function hasSeenCard() {
  if (shown) return true;
  if (preview) return false;
  try {
    return window.sessionStorage.getItem(storageKey) === "1";
  } catch {
    return false;
  }
}

function markSeen() {
  shown = true;
  if (preview) return;
  try {
    window.sessionStorage.setItem(storageKey, "1");
  } catch {
    // Storage restrictions should never prevent the greeting or site from working.
  }
}

function scheduleBoundary() {
  window.clearTimeout(timer);
  if (preview) return;
  const now = Date.now();
  const next = now < NEW_YEAR_EVENT.startsAt
    ? NEW_YEAR_EVENT.startsAt
    : now < NEW_YEAR_EVENT.endsAt ? NEW_YEAR_EVENT.endsAt : null;
  if (next === null) return;
  // A short upper bound also recovers from clock changes and suspended tabs.
  timer = window.setTimeout(syncCard, Math.max(1, Math.min(next - now, 60_000)));
}

async function syncCard() {
  scheduleBoundary();
  if (!preview && !isNewYearActive()) {
    card?.destroy();
    card = null;
    return;
  }
  if (document.visibilityState === "hidden" || pending || hasSeenCard()) return;

  pending = true;
  try {
    const { createNewYearCard } = await import("./card.js");
    const nextCard = await createNewYearCard();
    // Assets may finish loading after midnight or after the tab was hidden.
    if ((!preview && !isNewYearActive()) || document.visibilityState === "hidden" || hasSeenCard()) {
      nextCard.destroy();
      return;
    }
    nextCard.open();
    card = nextCard;
    markSeen();
  } catch (error) {
    console.warn("SnowVillage: the New Year greeting could not be loaded.", error);
  } finally {
    pending = false;
  }
}

document.addEventListener("visibilitychange", syncCard);
window.addEventListener("pageshow", syncCard);
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", syncCard, { once: true });
} else {
  syncCard();
}
