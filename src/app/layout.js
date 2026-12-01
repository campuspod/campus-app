import { Inter, Plus_Jakarta_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.scss";
import { getBrand } from "@/lib/server/settings";
import { SITE_DESCRIPTION, siteUrl } from "@/lib/shared/site";
import { DialogHost } from "@/components/ui/DialogHost";
import { THEME_SCRIPT } from "@/lib/shared/theme";

const display = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], style: ["normal", "italic"], variable: "--font-display", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const editorial = Source_Serif_4({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-editorial", display: "swap" });

export async function generateMetadata() {
  const brand = await getBrand();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${brand.wordmark} — ${brand.tagline}`, template: `%s · ${brand.wordmark}` },
    description: SITE_DESCRIPTION,
    applicationName: brand.wordmark,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName: brand.wordmark,
      locale: "en_IN",
      title: brand.tagline,
      description: SITE_DESCRIPTION,
      url: "/",
    },
    twitter: { card: "summary_large_image", title: brand.tagline, description: SITE_DESCRIPTION },
    formatDetection: { telephone: false },
  };
}

export const viewport = {
  themeColor: "#0f0f10",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN" suppressHydrationWarning className={`${display.variable} ${body.variable} ${editorial.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
        <DialogHost />
      </body>
    </html>
  );
}
