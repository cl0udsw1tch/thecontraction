import type { Metadata } from "next";
import { Geist, Geist_Mono, STIX_Two_Text } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { canWrite } from "@/lib/server-api";
import { SITE } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const stix = STIX_Two_Text({ variable: "--font-stix", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  description: SITE.description,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${stix.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <SiteHeader canWrite={await canWrite()} />
        {children}
      </body>
    </html>
  );
}
