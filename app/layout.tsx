import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Strate — Virtualisation, Réseau & Cloud Computing",
    template: "%s · Strate",
  },
  description:
    "Strate : cours interactif illustré étape par étape en isométrique sur la virtualisation matérielle, la pile réseau OSI, les réseaux virtualisés et le cloud computing.",
};

const themeInitScript = `
try {
  var t = localStorage.getItem('cloud-learn-theme');
  document.documentElement.dataset.theme = (t === 'dark') ? 'dark' : 'light';
} catch (e) {
  document.documentElement.dataset.theme = 'light';
}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      data-theme="light"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        {children}
      </body>
    </html>
  );
}
