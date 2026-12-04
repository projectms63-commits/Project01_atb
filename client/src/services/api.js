import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('architha_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Something went wrong. Please try again.';
    return Promise.reject({
      status: error.response?.status || 500,
      message,
      details: error.response?.data?.details || null,
      raw: error,
    });
  }
);

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (payload) => api.post('/auth/reset-password', payload).then((r) => r.data),
  getAddresses: () => api.get('/auth/addresses').then((r) => r.data),
  createAddress: (payload) => api.post('/auth/addresses', payload).then((r) => r.data),
  updateAddress: (id, payload) => api.put(`/auth/addresses/${id}`, payload).then((r) => r.data),
  setDefaultAddress: (id) => api.patch(`/auth/addresses/${id}/default`).then((r) => r.data),
  deleteAddress: (id) => api.delete(`/auth/addresses/${id}`).then((r) => r.data),
  getNotifications: () => api.get('/auth/notifications').then((r) => r.data),
  markNotificationRead: (id) => api.patch(`/auth/notifications/${id}/read`).then((r) => r.data),
  markAllNotificationsRead: () => api.patch('/auth/notifications/read-all').then((r) => r.data),
};

export const catalogAPI = {
  getProducts: (params) => api.get('/products', { params }).then((r) => r.data),
  getProduct: (idOrSlug) => api.get(`/products/${idOrSlug}`).then((r) => r.data),
  addReview: (productId, payload) => api.post(`/products/${productId}/reviews`, payload).then((r) => r.data),
  getCategories: (params) => api.get('/categories', { params }).then((r) => r.data),
  getDesignTemplates: () => api.get('/design-templates').then((r) => r.data),
  getStoreSettings: () => api.get('/store-settings').then((r) => r.data),
  subscribeNewsletter: (email) => api.post('/newsletter', { email }).then((r) => r.data),
};

export const cartAPI = {
  getCart: () => api.get('/cart').then((r) => r.data),
  addToCart: (payload) => api.post('/cart', payload).then((r) => r.data),
  updateItem: (id, payload) => api.put(`/cart/${id}`, payload).then((r) => r.data),
  removeItem: (id) => api.delete(`/cart/${id}`).then((r) => r.data),
  applyCoupon: (code) => api.post('/cart/apply-coupon', { code }).then((r) => r.data),
  removeCoupon: () => api.delete('/cart/coupon').then((r) => r.data),
  getWishlist: () => api.get('/wishlist').then((r) => r.data),
  addToWishlist: (productId) => api.post(`/wishlist/${productId}`).then((r) => r.data),
  removeFromWishlist: (productId) => api.delete(`/wishlist/${productId}`).then((r) => r.data),
};

export const shippingAPI = {
  validate: (payload) => api.post('/shipping/validate', payload).then((r) => r.data),
  lookup: (pincode, subtotal = 0) =>
    api.get(`/shipping/lookup/${pincode}`, { params: { subtotal } }).then((r) => r.data),
  getServiceablePincodes: (params) =>
    api.get('/shipping/serviceable-pincodes', { params }).then((r) => r.data),
};

export const orderAPI = {
  simulatePayment: (payload) => api.post('/payments/simulate', payload).then((r) => r.data),
  getMyPayments: () => api.get('/payments/my-payments').then((r) => r.data),
  getPayment: (id) => api.get(`/payments/${id}`).then((r) => r.data),
  getMyOrders: () => api.get('/orders/my-orders').then((r) => r.data),
  getOrder: (id) => api.get(`/orders/${id}`).then((r) => r.data),
  cancelOrder: (id) => api.patch(`/orders/${id}/cancel`).then((r) => r.data),
};

export const customDesignAPI = {
  createRequest: (formData) =>
    api
      .post('/custom-designs', formData, {
        headers: formData instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {},
      })
      .then((r) => r.data),
  uploadReference: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return api
      .post('/custom-designs/upload-reference', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  getMyRequests: () => api.get('/custom-designs/my-requests').then((r) => r.data),
  getRequest: (id) => api.get(`/custom-designs/${id}`).then((r) => r.data),
  respondToQuotation: (id, payload) =>
    api.patch(`/custom-designs/${id}/respond`, payload).then((r) => r.data),
  addMessage: (id, message) =>
    api.post(`/custom-designs/${id}/messages`, { message }).then((r) => r.data),
};

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data),
  getAnalytics: () => api.get('/admin/analytics').then((r) => r.data),
  getCustomers: () => api.get('/admin/customers').then((r) => r.data),
  getInventory: () => api.get('/admin/inventory').then((r) => r.data),
  updateInventory: (id, payload) => api.patch(`/admin/inventory/${id}`, payload).then((r) => r.data),

  uploadProductImages: (files) => {
    const fd = new FormData();
    for (const f of files) fd.append('images', f);
    return api
      .post('/admin/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  createProduct: (payload) => api.post('/admin/products', payload).then((r) => r.data),
  updateProduct: (id, payload) => api.put(`/admin/products/${id}`, payload).then((r) => r.data),
  deleteProduct: (id) => api.delete(`/admin/products/${id}`).then((r) => r.data),

  createCategory: (payload) => api.post('/admin/categories', payload).then((r) => r.data),
  updateCategory: (id, payload) => api.put(`/admin/categories/${id}`, payload).then((r) => r.data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`).then((r) => r.data),

  getOrders: (params) => api.get('/admin/orders', { params }).then((r) => r.data),
  updateOrderStatus: (id, payload) => api.patch(`/admin/orders/${id}/status`, payload).then((r) => r.data),
  getPayments: () => api.get('/admin/payments').then((r) => r.data),

  getCustomRequests: (params) => api.get('/admin/custom-designs', { params }).then((r) => r.data),
  updateCustomRequest: (id, payload) => api.patch(`/admin/custom-designs/${id}`, payload).then((r) => r.data),
  addProductionNote: (id, payload) => api.post(`/admin/custom-designs/${id}/notes`, payload).then((r) => r.data),
  convertCustomToOrder: (id) => api.post(`/admin/custom-designs/${id}/convert-to-order`).then((r) => r.data),

  getShippingZones: () => api.get('/admin/shipping/zones').then((r) => r.data),
  createShippingZone: (payload) => api.post('/admin/shipping/zones', payload).then((r) => r.data),
  updateShippingZone: (id, payload) => api.put(`/admin/shipping/zones/${id}`, payload).then((r) => r.data),
  createPincode: (payload) => api.post('/admin/shipping/pincodes', payload).then((r) => r.data),
  bulkImportPincodes: (payload) => api.post('/admin/shipping/pincodes/bulk-import', payload).then((r) => r.data),
  updatePincode: (id, payload) => api.put(`/admin/shipping/pincodes/${id}`, payload).then((r) => r.data),
  togglePincode: (id, isServiceable) =>
    api.patch(`/admin/shipping/pincodes/${id}/toggle`, { isServiceable }).then((r) => r.data),
  deletePincode: (id) => api.delete(`/admin/shipping/pincodes/${id}`).then((r) => r.data),
  getPincodeAudit: () => api.get('/admin/shipping/audit').then((r) => r.data),

  getReviews: () => api.get('/admin/reviews').then((r) => r.data),
  toggleReview: (id, isApproved) => api.patch(`/admin/reviews/${id}`, { isApproved }).then((r) => r.data),
  deleteReview: (id) => api.delete(`/admin/reviews/${id}`).then((r) => r.data),

  getCoupons: () => api.get('/admin/coupons').then((r) => r.data),
  createCoupon: (payload) => api.post('/admin/coupons', payload).then((r) => r.data),
  deleteCoupon: (id) => api.delete(`/admin/coupons/${id}`).then((r) => r.data),

  getSettings: () => api.get('/admin/settings').then((r) => r.data),
  updateSettings: (payload) => api.put('/admin/settings', payload).then((r) => r.data),
};

export default api;
