import type { Metadata } from 'next';
import { Lato } from 'next/font/google';
import './globals.css';

// Lato for all text. It has no 500/600 weights, so "medium" shows as regular and "semibold" as bold.
const lato = Lato({ variable: '--font-lato', subsets: ['latin', 'latin-ext'], weight: ['400', '700', '900'] });

export const metadata: Metadata = {
  title: 'Courier Pay Tracker',
  description: 'Track your courier shifts, work hours and pay in one place.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${lato.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
