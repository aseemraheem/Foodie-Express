// Server-side authoritative pricing calculator (never trust client totals)
const SERVICE_FEE_RATE = 0.05; // 5% platform fee
const MAX_SERVICE_FEE = 120;
const FREE_DELIVERY_THRESHOLD = 2500;

const PROMO_CODES = {
  FOODIE10: { type: 'percent', value: 10, maxDiscount: 500, minSubtotal: 500, label: '10% off up to Rs. 500' },
  WELCOME200: { type: 'flat', value: 200, maxDiscount: 200, minSubtotal: 800, label: 'Rs. 200 off orders Rs. 800+' },
  EXPRESS50: { type: 'flat', value: 150, maxDiscount: 150, minSubtotal: 600, label: 'Rs. 150 delivery saver' },
};

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function calculateTotals({ items, baseDeliveryFee = 150, promoCode = '' }) {
  const subtotal = round2(
    items.reduce((sum, item) => sum + Number(item.unit_price || item.price) * Number(item.quantity), 0)
  );

  if (items.length === 0) {
    return {
      subtotal: 0,
      delivery_fee: 0,
      service_fee: 0,
      discount_amount: 0,
      total_amount: 0,
      promo_applied: null,
      free_delivery_threshold: FREE_DELIVERY_THRESHOLD,
      promo_error: null,
    };
  }

  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : round2(baseDeliveryFee);
  const serviceFee = round2(Math.min(subtotal * SERVICE_FEE_RATE, MAX_SERVICE_FEE));

  let discountAmount = 0;
  let promoApplied = null;
  let promoError = null;
  const code = String(promoCode || '').trim().toUpperCase();

  if (code) {
    const promo = PROMO_CODES[code];
    if (!promo) {
      promoError = `Promo code "${code}" is invalid.`;
    } else if (subtotal < promo.minSubtotal) {
      promoError = `Add Rs. ${round2(promo.minSubtotal - subtotal)} more to use ${code}.`;
    } else {
      discountAmount = promo.type === 'percent'
        ? round2(Math.min((subtotal * promo.value) / 100, promo.maxDiscount))
        : round2(Math.min(promo.value, subtotal));
      promoApplied = { code, label: promo.label, discount: discountAmount };
    }
  }

  const totalAmount = round2(Math.max(0, subtotal + deliveryFee + serviceFee - discountAmount));

  return {
    subtotal,
    delivery_fee: deliveryFee,
    service_fee: serviceFee,
    discount_amount: discountAmount,
    total_amount: totalAmount,
    promo_applied: promoApplied,
    promo_error: promoError,
    free_delivery_threshold: FREE_DELIVERY_THRESHOLD,
  };
}

function generateOrderNumber() {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `FE-${y}${m}${d}-${rand}`;
}

module.exports = { calculateTotals, generateOrderNumber, PROMO_CODES, round2 };
