import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Playfair_Display, Source_Sans_3 } from "next/font/google";
import { Header } from "@/components/header";

import { getIsAuthenticated } from "@/lib/auth/get-server-auth";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/lib/auth/auth-context";
import { AuthLoginModal } from "@/components/auth-login-modal";

const playfairDisplay = Playfair_Display({
    variable: "--font-playfair",
    subsets: ["latin"],
});

const sourceSans3 = Source_Sans_3({
    variable: "--font-source-sans",
    subsets: ["latin"],
});

const generalSansRegular = localFont({
    src: "./fonts/GeneralSans-Regular.woff2",
    variable: "--font-general-sans-regular",
    weight: "400",
});

const generalSansSemibold = localFont({
    src: "./fonts/GeneralSans-Semibold.woff2",
    variable: "--font-general-sans-semibold",
    weight: "600",
});

export const metadata: Metadata = {
    title: "The Contraction",
    description: "A personal archive of TeX-authored articles.",
};

// Runs before paint to avoid a flash of the wrong theme.
// Reads the same "theme" localStorage key the theme toggle will write to.
const themeInitScript = `
(function () {
  try {
    var stored = localStorage.getItem("theme");
    var theme = stored === "light" || stored === "dark"
      ? stored
      : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {}
})();
`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
    const isAuthenticated = await getIsAuthenticated();

    return (
        <html
            lang="en"
            suppressHydrationWarning
            className={`${playfairDisplay.variable} ${sourceSans3.variable} ${generalSansRegular.variable} ${generalSansSemibold.variable} h-full antialiased`}
        >
            <body className="min-h-full flex flex-col">
                <AuthProvider initialIsAuthenticated={isAuthenticated}>
                    <Header />
                    {children}
                    <AuthLoginModal />
                </AuthProvider>
            </body>
        </html>
    );
}
