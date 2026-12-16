import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { SwRegister } from "@/components/sw-register";
import { site } from "@/lib/site";
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from "@/lib/zoom";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    metadataBase: new URL(site.url),
    title: { default: site.name, template: `%s | ${site.name}` },
    description: site.description,
    keywords: site.keywords,
    applicationName: site.name,
    openGraph: {
        type: "website",
        siteName: site.name,
        title: site.name,
        description: site.description,
        url: "/",
    },
    twitter: {
        card: "summary",
        title: site.name,
        description: site.description,
    },
    appleWebApp: {
        capable: true,
        statusBarStyle: "black-translucent",
        title: site.shortName,
    },
};

export const viewport: Viewport = {
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#ffffff" },
        { media: "(prefers-color-scheme: dark)", color: "#09090b" },
    ],
};

// Dark by default; runs before paint so there is no theme flash.
const themeScript = `try{document.documentElement.classList.toggle("dark",localStorage.getItem("theme")!=="light")}catch(e){document.documentElement.classList.add("dark")}`;

// Runs before paint so the page does not jump; invalid saved values are ignored.
const zoomScript = `try{const z=Number(localStorage.getItem("zoom"));if(z>=${MIN_ZOOM}&&z<=${MAX_ZOOM}&&z%${ZOOM_STEP}===0)document.documentElement.style.setProperty("--zoom",z+"%")}catch(e){}`;

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            className={`${geistSans.variable} ${geistMono.variable} dark antialiased`}
        >
            <body className="min-h-dvh font-sans">
                <Script id="theme" strategy="beforeInteractive">
                    {themeScript}
                </Script>
                <Script id="zoom" strategy="beforeInteractive">
                    {zoomScript}
                </Script>
                {children}
                <SwRegister />
            </body>
        </html>
    );
}
