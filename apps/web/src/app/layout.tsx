import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { Analytics } from "@vercel/analytics/next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SwRegistrar } from "@/components/layout/SwRegistrar";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { PrivacyProvider } from "@/lib/privacy/PrivacyProvider";
import { VaultProvider } from "@/lib/vault/VaultProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "CyberSaathi — Check the scam. Keep your privacy.",
  description:
    "Check suspicious messages, links, screenshots and QR codes before you act. Get clear answers in your own language.",
  metadataBase: new URL("https://cybersaathi.abarjun.online"),
  openGraph: {
    siteName: "CyberSaathi",
    type: "website",
    images: [{ url: "/brand/cybersaathi-dark.jpg", width: 1254, height: 1254, alt: "CyberSaathi" }],
  },
  twitter: { card: "summary", images: ["/brand/cybersaathi-dark.jpg"] },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/brand/favicon.png",
    apple: "/brand/favicon.png",
  },
};

const themeInitScript = `
(function() {
  try {
    var pref = localStorage.getItem('cs_theme') || 'dark';
    var resolved = pref === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : pref;
    document.documentElement.setAttribute('data-theme', resolved);
  } catch (e) {}
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const t = await getTranslations("offline");
  const messages = await getMessages();

  return (
    <html lang={locale} data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Manrope:wght@600;700;800&family=Noto+Sans+Malayalam:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--background)] text-[var(--text-primary)]">
        <ThemeProvider>
          <PrivacyProvider>
            <VaultProvider>
              <NextIntlClientProvider locale={locale} messages={messages}>
                <SwRegistrar />
                <Navbar />
                {process.env.NEXT_PUBLIC_LOCAL_ONLY === "1" && (
                  <p className="bg-[var(--background-secondary)] px-4 py-2 text-center text-sm text-[var(--text-secondary)]">
                    {t("localOnly")}
                  </p>
                )}
                {process.env.NEXT_PUBLIC_ACCOUNT_BACKEND === "supabase" && process.env.NEXT_PUBLIC_LOCAL_ONLY !== "1" && (
                  <p className="px-4 py-2 text-center text-sm">
                    {t("accountBeta")}{" "}
                    <a className="underline" href="/auth/login">{t("accountLink")}</a>{" · "}
                    <a className="underline" href="/settings/privacy">{t("modeLink")}</a>
                  </p>
                )}
                <main className="flex-1">{children}</main>
                <Footer />
              </NextIntlClientProvider>
            </VaultProvider>
          </PrivacyProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
