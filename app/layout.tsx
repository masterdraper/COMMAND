import './globals.css';
import { Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';

const grotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-display',
});
const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-mono',
});

export const metadata = {
  title: 'Calyx Command',
  description: 'Fleet operations bridge for Calyx Containers',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${grotesk.variable} ${jetbrains.variable}`}>
      <body>{children}</body>
    </html>
  );
}
