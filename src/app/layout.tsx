import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { LanguageProvider } from '@/components/LanguageProvider';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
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
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
