/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { CatalogPage } from './components/CatalogPage';
import { ProductDetailsPage } from './components/ProductDetailsPage';
import { CartDrawer, CartPage } from './components/CartViews';
import { CheckoutPage, OrderSuccessPage } from './components/CheckoutPage';
import { OrderTrackingPage } from './components/OrderTrackingPage';
import { AccountPage } from './components/AccountPage';
import { AdminDashboardPage } from './components/AdminDashboardPage';
import { SellerPortalPage } from './components/SellerPortalPage';
import { GoogleAuthModal } from './components/GoogleAuthModal';
import {
  CompareFloatingBar,
  ComparePage,
  QuickViewModal,
  WishlistPage,
} from './components/WishlistAndCompareViews';
import { BackToTopButton, Footer, ToastStack } from './components/FooterAndOverlays';

const MarketplaceShell: React.FC = () => {
  const { currentView } = useStore();

  const renderView = () => {
    switch (currentView) {
      case 'home':
        return <HomePage />;
      case 'catalog':
        return <CatalogPage />;
      case 'product':
        return <ProductDetailsPage />;
      case 'cart':
        return <CartPage />;
      case 'wishlist':
        return <WishlistPage />;
      case 'compare':
        return <ComparePage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'order-success':
        return <OrderSuccessPage />;
      case 'track-order':
        return <OrderTrackingPage />;
      case 'sell':
        return <SellerPortalPage />;
      case 'account':
        return <AccountPage />;
      case 'admin':
        return <AdminDashboardPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar />
      <main className="flex-1">{renderView()}</main>
      <Footer />

      {/* Global Overlays */}
      <CartDrawer />
      <QuickViewModal />
      <CompareFloatingBar />
      <GoogleAuthModal />
      <ToastStack />
      <BackToTopButton />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <MarketplaceShell />
    </StoreProvider>
  );
}
