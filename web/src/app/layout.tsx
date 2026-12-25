import type { Metadata } from 'next';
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

export const metadata: Metadata = {
  title: 'FOODIE EXPRESS — Location-Based Food Delivery Across Pakistan',
  description:
    'Discover verified nearby restaurants in Karachi, Lahore & across Pakistan. Explore real maps, menus, customizations, and live order status updates.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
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
              </CartProvider>
            </LocationProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
