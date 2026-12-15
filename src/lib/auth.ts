import { useSyncExternalStore } from "react";
import type { User } from "./types";
import { getToken, registerUnauthorizedHandler, setToken } from "./api/client";

const KEY = "medistock.user";
let listeners: (() => void)[] = [];
let cached: User | null | undefined;
function read(): User | null {
  if (typeof window === "undefined") return null;
  if (!getToken()) {
    cached = null;
    return null;
  }
  if (cached !== undefined) return cached;
  try {
    cached = JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    cached = null;
  }
  return cached ?? null;
}
export function setSession(token: string | null, user: User | null) {
  setToken(token);
  if (typeof window !== "undefined") {
    if (user) localStorage.setItem(KEY, JSON.stringify(user));
    else localStorage.removeItem(KEY);
  }
  cached = user;
  listeners.forEach((l) => l());
}
registerUnauthorizedHandler(() => setSession(null, null));

export function useUser() {
  return useSyncExternalStore(
    (l) => {
      listeners.push(l);
      return () => {
        listeners = listeners.filter((x) => x !== l);
      };
    },
    read,
    () => null,
  );
}
