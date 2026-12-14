import { useSyncExternalStore } from "react";

/* ------------------------------------------------------------------ */
/* Tiny shared store for the Compare feature.                          */
/* Lives outside React so every card / page sees the same selection,   */
/* and it is saved in localStorage so it survives page changes.        */
/* ------------------------------------------------------------------ */

const KEY = "cinematch.compare.v1";
export const MAX_COMPARE = 3;

function loadItems() {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
}

let snap = { items: loadItems(), notice: null, picker: false, view: false };
const listeners = new Set();
let noticeTimer = null;

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(snap.items));
  } catch {
    /* storage may be unavailable */
  }
}

function commit(patch) {
  snap = { ...snap, ...patch };
  if (patch.items) persist();
  listeners.forEach((l) => l());
}

function subscribe(l) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function getSnapshot() {
  return snap;
}

function notify(notice) {
  clearTimeout(noticeTimer);
  commit({ notice: { ...notice, id: Date.now() } });
  noticeTimer = setTimeout(() => commit({ notice: null }), 5000);
}

const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

export function isComparedNow(title) {
  return snap.items.some((m) => same(m.title, title));
}

export function addCompare(movie) {
  if (!movie?.title) return false;
  if (isComparedNow(movie.title)) return true;
  if (snap.items.length >= MAX_COMPARE) {
    notify({ type: "full", title: movie.title });
    return false;
  }
  let copy;
  try {
    copy = JSON.parse(JSON.stringify(movie));
  } catch {
    copy = { ...movie };
  }
  const items = [...snap.items, copy];
  commit({ items });
  notify({ type: "added", title: movie.title, count: items.length });
  return true;
}

export function removeCompare(title) {
  if (!isComparedNow(title)) return;
  const items = snap.items.filter((m) => !same(m.title, title));
  commit({ items });
  notify({ type: "removed", title });
}

export function toggleCompare(movie) {
  if (!movie?.title) return false;
  if (isComparedNow(movie.title)) {
    removeCompare(movie.title);
    return false;
  }
  return addCompare(movie);
}

export function clearCompare() {
  clearTimeout(noticeTimer);
  commit({ items: [], notice: null, picker: false, view: false });
}

export function openComparePicker() {
  commit({ picker: true, view: false });
}

export function openCompareView() {
  commit({ view: true, picker: false });
}

export function closeCompareUi() {
  commit({ picker: false, view: false });
}

/* React hook: same function names the old context used, plus extras */
export function useCompare() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return {
    items: s.items,
    count: s.items.length,
    isFull: s.items.length >= MAX_COMPARE,
    notice: s.notice,
    picker: s.picker,
    view: s.view,
    isCompared: (title) => s.items.some((m) => same(m.title, title)),
    toggleCompare,
    addCompare,
    removeCompare,
    clearCompare,
    openComparePicker,
    openCompareView,
    closeCompareUi,
  };
}
