import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';

import MainLayout from './layouts/MainLayout';
import AdminLayout from './layouts/AdminLayout';
import { ProtectedRoute, AdminRoute } from './routes/ProtectedRoute';

import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import CollectionsPage from './pages/CollectionsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderSuccessPage from './pages/OrderSuccessPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import CustomDesignsPage from './pages/CustomDesignsPage';
import {
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from './pages/AuthPages';
import CustomerDashboardPage from './pages/account/CustomerDashboardPage';
import { AboutPage, ContactPage, PolicyPage } from './pages/StaticPages';

import { AdminDashboardPage, AdminAnalyticsPage } from './pages/admin/AdminDashboardPage';
import { AdminProductsPage, AdminCategoriesPage } from './pages/admin/AdminProductsCategoriesPage';
import {
  AdminInventoryPage,
  AdminOrdersPage,
  AdminPaymentsPage,
} from './pages/admin/AdminOperationsPage';
import AdminCustomRequestsPage from './pages/admin/AdminCustomRequestsPage';
import {
  AdminCustomersPage,
  AdminReviewsPage,
  AdminShippingPage,
  AdminSettingsPage,
} from './pages/admin/AdminManagementPages';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <Routes>
                {/* Public & Customer Storefront */}
                <Route element={<MainLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/collections" element={<CollectionsPage />} />
                  <Route path="/products/:id" element={<ProductDetailPage />} />
                  <Route path="/custom-designs" element={<CustomDesignsPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route
                    path="/checkout"
                    element={
                      <ProtectedRoute>
                        <CheckoutPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/order-success/:orderId"
                    element={
                      <ProtectedRoute>
                        <OrderSuccessPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/track-order" element={<OrderTrackingPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/policies/:type" element={<PolicyPage />} />

                  {/* Auth */}
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />

                  {/* Customer Dashboard */}
                  <Route
                    path="/account"
                    element={
                      <ProtectedRoute>
                        <CustomerDashboardPage initialTab="profile" />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/account/addresses"
                    element={
                      <ProtectedRoute>
                        <CustomerDashboardPage initialTab="addresses" />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/account/orders"
                    element={
                      <ProtectedRoute>
                        <CustomerDashboardPage initialTab="orders" />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/account/orders/:orderId"
                    element={
                      <ProtectedRoute>
                        <OrderTrackingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/account/wishlist"
                    element={
                      <ProtectedRoute>
                        <CustomerDashboardPage initialTab="wishlist" />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/account/custom-requests"
                    element={
                      <ProtectedRoute>
                        <CustomerDashboardPage initialTab="custom-requests" />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/account/notifications"
                    element={
                      <ProtectedRoute>
                        <CustomerDashboardPage initialTab="notifications" />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                {/* Admin Console (RBAC Protected) */}
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminLayout />
                    </AdminRoute>
                  }
                >
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="inventory" element={<AdminInventoryPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="customers" element={<AdminCustomersPage />} />
                  <Route path="custom-requests" element={<AdminCustomRequestsPage />} />
                  <Route path="payments" element={<AdminPaymentsPage />} />
                  <Route path="reviews" element={<AdminReviewsPage />} />
                  <Route path="shipping" element={<AdminShippingPage />} />
                  <Route path="analytics" element={<AdminAnalyticsPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
