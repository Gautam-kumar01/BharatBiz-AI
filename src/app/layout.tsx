import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';
import './globals.css';

export const metadata: Metadata = {
  title: 'BharatBiz AI — Indore Multilingual Civic Issue-to-Action Loop',
  description:
    'BUILD 2036 Hackathon Prototype: Privacy-aware, bilingual (EN/HI/Hinglish) civic issue reporting, AI-assisted triage with deterministic fallback, human-confirmed routing, and transparent public tracking.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FAF8F3] text-[#1C1917] font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#EA580C] focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
