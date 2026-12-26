import type { Metadata } from 'next';
import {
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
} from 'next/font/google';
import { LanguageProvider } from '@/components/LanguageProvider';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ['bengali'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-bengali',
  display: 'swap',
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-devanagari',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'LCRadar: Global Trade Finance & Zero-Trust LC Command Center',
  description:
    'Global Letter of Credit, FX, and maritime disruption simulator across 18 trade hubs with live OpenER/ECB/World Bank data, BigInt precision, and PostgreSQL 17 RLS.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} ${notoBengali.variable} ${notoDevanagari.variable}`}
    >
      <body className="min-h-screen font-sans font-medium text-slate-900">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
