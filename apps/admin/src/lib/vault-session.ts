import { useSyncExternalStore } from "react";

/** The open vault key: in this tab's memory only, so a reload locks. Also locked after LOCK_AFTER without use. */
const LOCK_AFTER = 10 * 60_000;

let key: CryptoKey | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let lockAt = 0;
const subs = new Set<() => void>();

function set(next: CryptoKey | null) {
  key = next;
  for (const s of subs) s();
}

function rearm() {
  clearTimeout(timer);
  lockAt = Date.now() + LOCK_AFTER;
  timer = setTimeout(lockVault, LOCK_AFTER);
}

export function unlockVault(k: CryptoKey) {
  set(k);
  rearm();
}
export function lockVault() {
  clearTimeout(timer);
  if (key) set(null);
}

/** The key for one operation; using it restarts the clock. */
export function vaultKey() {
  if (!key) throw new Error("Locked again. Unlock the files first.");
  rearm();
  return key;
}

export const useVaultKey = () =>
  useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => key,
  );

// A sleeping phone or laptop stops timers: check the clock when the tab is back.
document.addEventListener("visibilitychange", () => {
  if (key && Date.now() > lockAt) lockVault();
});
