export function formatINR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateStr));
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateStr));
}

export function getDiscountPercent(price, discountPrice) {
  if (!discountPrice || discountPrice >= price) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}

export function resolveImageUrl(url) {
  if (!url) return '/images/categories/traditional.jpg';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/images/')) {
    return url;
  }
  if (url.startsWith('/uploads/')) {
    const apiBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');
    return `${apiBase}${url}`;
  }
  return url;
}

export const PRODUCT_TYPE_LABELS = {
  READY_MADE: 'Ready Made',
  MADE_TO_ORDER: 'Made to Order',
  CUSTOMISED: 'Custom Design',
};

export const ORDER_STATUS_LABELS = {
  PENDING: 'Pending',
  ORDER_PLACED: 'Order Placed',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Processing',
  IN_PRODUCTION: 'In Production',
  QUALITY_CHECK: 'Quality Check',
  PACKED: 'Packed',
  SHIPPED: 'Shipped',
  DISPATCHED: 'Shipped',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RETURN_REQUESTED: 'Return Requested',
  RETURNED: 'Returned',
  REFUNDED: 'Refunded',
};

export const ORDER_STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  ORDER_PLACED: 'bg-[#F8F3EA] text-[#332C38] border-[#E7D8C5]',
  CONFIRMED: 'bg-[#EFEAF7] text-[#6B4E94] border-[#B9A3D6]',
  PROCESSING: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  IN_PRODUCTION: 'bg-purple-50 text-purple-800 border-purple-200',
  QUALITY_CHECK: 'bg-sky-50 text-sky-800 border-sky-200',
  PACKED: 'bg-violet-50 text-violet-800 border-violet-200',
  SHIPPED: 'bg-teal-50 text-teal-800 border-teal-200',
  DISPATCHED: 'bg-teal-50 text-teal-800 border-teal-200',
  OUT_FOR_DELIVERY: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  DELIVERED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CANCELLED: 'bg-rose-50 text-rose-800 border-rose-200',
  RETURN_REQUESTED: 'bg-orange-50 text-orange-800 border-orange-200',
  RETURNED: 'bg-stone-100 text-stone-700 border-stone-300',
  REFUNDED: 'bg-slate-100 text-slate-700 border-slate-300',
};

export const CUSTOM_STATUS_STYLES = {
  SUBMITTED: 'bg-[#F8F3EA] text-[#332C38] border-[#E7D8C5]',
  UNDER_REVIEW: 'bg-amber-50 text-amber-800 border-amber-200',
  QUOTATION_PREPARED: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  QUOTATION_SENT: 'bg-[#EFEAF7] text-[#6B4E94] border-[#B9A3D6]',
  CUSTOMER_APPROVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CUSTOMER_REJECTED: 'bg-rose-50 text-rose-800 border-rose-200',
  PAYMENT_PENDING: 'bg-amber-50 text-amber-900 border-amber-300',
  IN_PRODUCTION: 'bg-purple-50 text-purple-800 border-purple-200',
  QUALITY_CHECK: 'bg-sky-50 text-sky-800 border-sky-200',
  COMPLETED: 'bg-teal-50 text-teal-800 border-teal-200',
  DISPATCHED: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  DELIVERED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CANCELLED: 'bg-rose-50 text-rose-800 border-rose-200',
};

export const THREAD_COLOR_PALETTE = [
  { name: 'Primary Lavender', hex: '#B9A3D6' },
  { name: 'Deep Lavender', hex: '#9277B7' },
  { name: 'Royal Crimson', hex: '#8E1F32' },
  { name: 'Maroon', hex: '#6E1423' },
  { name: 'Emerald Green', hex: '#1B5E42' },
  { name: 'Antique Gold', hex: '#B89A65' },
  { name: 'Warm Cream', hex: '#F4ECDD' },
  { name: 'Soft Sand', hex: '#E7D8C5' },
  { name: 'Rani Pink', hex: '#C23874' },
  { name: 'Blush Rose', hex: '#DCA8B2' },
  { name: 'Peacock Teal', hex: '#146B72' },
  { name: 'Turmeric Gold', hex: '#D49B35' },
  { name: 'Royal Blue', hex: '#254488' },
  { name: 'Wine Plum', hex: '#5D2A4A' },
  { name: 'Coral Orange', hex: '#D96B43' },
  { name: 'Sage Green', hex: '#8FA998' },
];
