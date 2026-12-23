import type { Metadata, Viewport } from 'next';
import { Barlow, Barlow_Condensed } from 'next/font/google';
import './globals.css';

const body = Barlow({ subsets: ['latin', 'latin-ext'], weight: ['400', '500', '600'], variable: '--font-body', display: 'swap' });
const display = Barlow_Condensed({ subsets: ['latin', 'latin-ext'], weight: ['600', '700'], variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  title: 'Futbol karar oyunu',
  description: 'Pozisyon pozisyon karar ver, rakibinle eşleş, takımını ligde yukarı taşı.'
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${body.variable} ${display.variable}`}>
      <body className="min-h-screen px-4 pb-12 pt-4 font-body leading-relaxed antialiased">{children}</body>
    </html>
  );
}
