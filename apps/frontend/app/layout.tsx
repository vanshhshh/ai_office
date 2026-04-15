import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Sora } from 'next/font/google';
import './globals.css';
import { AppProviders } from '../components/providers';

const sansFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap'
});

const displayFont = Sora({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap'
});

export const metadata: Metadata = {
  title: {
    default: 'AI Office OS Control Plane',
    template: '%s | AI Office OS'
  },
  description:
    'Production multi-tenant autonomous agent control plane for orchestration, integrations, billing, observability, and governance.',
  applicationName: 'AI Office OS',
  keywords: ['autonomous agents', 'control plane', 'multi-tenant SaaS', 'composio', 'enterprise AI'],
  robots: {
    index: true,
    follow: true
  }
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>): JSX.Element {
  return (
    <html lang="en" suppressHydrationWarning className={`${sansFont.variable} ${displayFont.variable}`}>
      <body className="font-sans antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}