import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { ToastProvider } from './components/ui.jsx';
import ShopPage from './features/shop/ShopPage.jsx';

const HomePage = lazy(() => import('./features/home/HomePage.jsx'));
const CartPage = lazy(() => import('./features/cart/CartPage.jsx'));
const CheckoutPage = lazy(() => import('./features/checkout/CheckoutPage.jsx'));
const OrderPage = lazy(() => import('./features/orders/OrderPage.jsx'));
const MyOrdersPage = lazy(() => import('./features/orders/MyOrdersPage.jsx'));
const ProfilePage = lazy(() => import('./features/profile/ProfilePage.jsx'));
const PrivacyPage = lazy(() => import('./features/profile/PrivacyPage.jsx'));
const AdminApp = lazy(() => import('./features/admin/AdminApp.jsx'));

function Loading() {
  return (
    <div className="grid min-h-[50vh] place-items-center" aria-busy="true">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-furrow border-t-leaf" />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/admin/*" element={<AdminApp />} />
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="shop" element={<ShopPage />} />
              <Route path="shop/:categoryId" element={<ShopPage />} />
              <Route path="cart" element={<CartPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="orders" element={<MyOrdersPage />} />
              <Route path="orders/:id" element={<OrderPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ToastProvider>
  );
}
