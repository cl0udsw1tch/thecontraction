"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

type AuthMode = "login" | "signup";

interface AuthContextValue {
    isAuthenticated: boolean;
    login: () => void;
    logout: () => Promise<void>;
    isAuthModalOpen: boolean;
    authMode: AuthMode;
    openAuthModal: (mode?: AuthMode) => void;
    closeAuthModal: () => void;
    setAuthMode: (mode: AuthMode) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
    children,
    initialIsAuthenticated,
}: {
    children: ReactNode;
    initialIsAuthenticated: boolean;
}) {
    const router = useRouter();
    const [isAuthenticated, setIsAuthenticated] = useState(initialIsAuthenticated);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [authMode, setAuthMode] = useState<AuthMode>("login");

    function login() {
        setIsAuthenticated(true);
        setIsAuthModalOpen(false);
        router.refresh();
    }

    async function logout() {
        await fetch("/api/auth/logout", { method: "POST" });
        setIsAuthenticated(false);
        router.refresh();
    }

    function openAuthModal(mode: AuthMode = "login") {
        setAuthMode(mode);
        setIsAuthModalOpen(true);
    }

    return (
        <AuthContext.Provider
            value={{
                isAuthenticated,
                login,
                logout,
                isAuthModalOpen,
                authMode,
                openAuthModal,
                closeAuthModal: () => setIsAuthModalOpen(false),
                setAuthMode,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within AuthProvider");
    return ctx;
}
