import { useSyncExternalStore } from 'react';

/** Tiny store: lets a full-screen flow (a running quiz) hide the floating tab bar. */
let hidden = false;
const subs = new Set<() => void>();
export function setTabBarHidden(v: boolean) {
  if (hidden === v) return;
  hidden = v;
  subs.forEach((f) => f());
}
export const useTabBarHidden = () =>
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => hidden, () => hidden);
