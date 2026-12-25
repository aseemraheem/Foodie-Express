import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { LocationProvider } from '@/context/LocationContext';
import { CartProvider } from '@/context/CartContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { CartDrawer } from '@/components/CartDrawer';
import { LocationPickerModal } from '@/components/LocationPickerModal';
import { PwaInstaller } from '@/components/PwaInstaller';

export const viewport: Viewport = {
  themeColor: '#E21B70',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'FOODIE EXPRESS — by Aseem Raheem | GPS Food Delivery',
  description:
    'Location-based food delivery app built by Aseem Raheem. Track GPS location, discover nearest restaurants within 3km & 5km, browse complete menus, and order with live tracking.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Foodie Express',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/icon-192.png" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <ToastProvider>
          <AuthProvider>
            <LocationProvider>
              <CartProvider>
                <Navbar />
                <main className="flex-1 pb-20 md:pb-0">{children}</main>
                <Footer />
                <MobileBottomNav />
                <CartDrawer />
                <LocationPickerModal />
                <PwaInstaller />
              </CartProvider>
            </LocationProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
