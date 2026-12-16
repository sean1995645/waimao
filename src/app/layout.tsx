import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { B2BShortlistProvider } from '@/components/B2BShortlist';
import { FloatingContact } from '@/components/FloatingContact';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { site } from '@/config/site';
import '@/styles/globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: 'HeatNexis | Smart Heating, Better Living — Smart Thermostat OEM/ODM',
    template: '%s | HeatNexis',
  },
  description:
    'HeatNexis (Shanghai HeatNexis Industrial Co., Ltd.) — Smart Heating, Better Living. Professional B2B smart thermostat and heating control OEM/ODM solutions for global distributors, HVAC contractors and brand partners.',
  robots: {
    index: process.env.INDEX_SITE === 'true',
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <B2BShortlistProvider>
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <FloatingContact />
        </B2BShortlistProvider>
      </body>
    </html>
  );
}
