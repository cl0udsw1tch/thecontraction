const STORAGE_KEY = "auth_token";

export function getToken(): string | null {
    return localStorage.getItem(STORAGE_KEY);
}

export function getServerToken(): string | null {
    return null;
}

export function setStoredToken(token: string | null) {
    if (token) {
        localStorage.setItem(STORAGE_KEY, token);
    } else {
        localStorage.removeItem(STORAGE_KEY);
    }
    window.dispatchEvent(new StorageEvent("storage"));
}

export function subscribeToToken(callback: () => void) {
    window.addEventListener("storage", callback);
    return () => window.removeEventListener("storage", callback);
}
