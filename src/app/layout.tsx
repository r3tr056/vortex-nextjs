import type { Metadata, Viewport } from 'next';
import { Barlow_Condensed, Barlow, Geist, Geist_Mono, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import './vx.css';
import MotionEffects from '@/components/motion/MotionEffects';
import PageTransition from '@/components/site/PageTransition';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

const barlow = Barlow({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-barlow',
  display: 'swap',
  preload: false,
});

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['300', '400', '600', '700'],
  variable: '--font-barlow-condensed',
  display: 'swap',
  preload: false,
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex-mono',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL('https://vortexsystem.org'),
  title: {
    default: 'Vortex Autonomous Systems · Making machines think',
    template: '%s · Vortex Autonomous Systems',
  },
  description: 'Physical AI, command software and unmanned platforms. One system, designed and integrated in India.',
  openGraph: {
    title: 'Vortex Autonomous Systems · Making machines think',
    description: 'Physical AI, command software and unmanned platforms. Designed and integrated in India.',
    type: 'website',
    siteName: 'Vortex Autonomous Systems',
    locale: 'en_IN',
  },
  twitter: { card: 'summary_large_image' },
  alternates: { canonical: './' },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#0B0D0C',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

// Structured data for search engines. It uses only facts that the site shows.
const organisation = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Vortex Autonomous Systems Pvt. Ltd.',
  url: 'https://vortexsystem.org',
  logo: 'https://vortexsystem.org/media/brand/logo.png',
  email: 'info@vortexsystem.org',
  description: 'Physical AI, command software and unmanned platforms, designed and integrated in India.',
  address: { '@type': 'PostalAddress', addressLocality: 'Ghaziabad', addressRegion: 'Uttar Pradesh', addressCountry: 'IN' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} ${barlow.variable} ${barlowCondensed.variable} ${plexMono.variable}`}
    >
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organisation) }} />
        <a href="#main" className="skip-link">Skip to content</a>
        {children}
        <MotionEffects />
        <PageTransition />
      </body>
    </html>
  );
}
