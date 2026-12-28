"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

type ThemeMode = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "theme";

function getStoredMode(): ThemeMode {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
}

function getServerMode(): ThemeMode {
    return "system";
}

function subscribeToStorage(callback: () => void) {
    window.addEventListener("storage", callback);
    return () => window.removeEventListener("storage", callback);
}

function getSystemTheme(): ResolvedTheme {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
}

function getServerSystemTheme(): ResolvedTheme {
    return "light";
}

function subscribeToSystemTheme(callback: () => void) {
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    mql.addEventListener("change", callback);
    return () => mql.removeEventListener("change", callback);
}

export function useTheme() {
    const mode = useSyncExternalStore(
        subscribeToStorage,
        getStoredMode,
        getServerMode
    );

    const systemTheme = useSyncExternalStore(
        subscribeToSystemTheme,
        getSystemTheme,
        getServerSystemTheme
    );

    const resolvedTheme: ResolvedTheme = mode === "system" ? systemTheme : mode;

    // Genuine side effect — mutating the DOM outside React's tree.
    useEffect(() => {
        document.documentElement.setAttribute("data-theme", resolvedTheme);
    }, [resolvedTheme]);

    const setThemeMode = useCallback((newMode: ThemeMode) => {
        if (newMode === "system") {
            localStorage.removeItem(STORAGE_KEY);
        } else {
            localStorage.setItem(STORAGE_KEY, newMode);
        }
        // The native "storage" event only fires in OTHER tabs, not the one
        // that made the change — dispatch manually so this tab's subscribers
        // (useSyncExternalStore above) pick up the change immediately.
        window.dispatchEvent(new StorageEvent("storage"));
    }, []);

    return { mode, resolvedTheme, setThemeMode };
}
