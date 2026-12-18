import type { Metadata } from 'next';
import { Poppins, Playfair_Display } from 'next/font/google';
import type { ReactNode } from 'react';
import { AppMotion } from '@/components/motion/motion-provider';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-playfair',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ARTHAKARSA Order System — HIPMI PT Telkom University',
  description:
    'Sistem pengajuan dan pemantauan layanan desain Mekraf serta publikasi Broadcast organisasi secara terpusat.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${poppins.variable} ${playfair.variable}`}>
      <body className="min-h-screen antialiased">
        <AppMotion>{children}</AppMotion>
      </body>
    </html>
  );
}
