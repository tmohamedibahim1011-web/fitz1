// Works out what an order really costs. Prices sent by the browser are only compared, never used.

// Keep in step with frontend/src/utils/comboOffer.js
const NEW_YEAR_COMBO = {
  enabled: true,
  endsAt: null, // e.g. '2027-01-15T23:59:59+05:30'
};

const MAX_UNITS = 100;

// Finishes the shop shows for a product that has none of its own (DEFAULT_COLORS in the frontend)
const DEFAULT_COLORS = [
  { id: 'natural', name: 'Natural Finish', priceOffset: 0 },
  { id: 'black', name: 'Shadow Black', priceOffset: 100 },
];

class OrderError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const lower = (value) => String(value ?? '').toLowerCase().trim();

const isTamilNadu = (state) => ['tamil nadu', 'tn'].includes(lower(state));

const isComboActive = (now) =>
  NEW_YEAR_COMBO.enabled && (!NEW_YEAR_COMBO.endsAt || now <= new Date(NEW_YEAR_COMBO.endsAt).getTime());

const getComboRole = (productName) => {
  const name = lower(productName);
  if (name.includes('shena') || name.includes('pushup board')) return 'shena';
  if (!name.includes('parallette')) return null;
  if (name.includes('mini')) return 'mini';
  return name.includes('regular') ? 'regular' : null;
};

// Per-unit shipping. Must match getItemShippingRate in frontend Checkout.jsx.
const getItemShipping = (productName, isTN) => {
  const name = lower(productName);
  if (name.includes('shena') || name.includes('pushup board')) return isTN ? 0 : 100;
  const isMini = name.includes('mini');
  return isTN ? (isMini ? 50 : 80) : (isMini ? 80 : 100);
};

const priceChanged = () =>
  new OrderError(409, 'PRICE_CHANGED', 'Prices or offers have changed. Please check the new total and try again.');

const findColor = (product, color) => {
  const colors = product.colors?.length > 0 ? product.colors : DEFAULT_COLORS;
  const match = colors.find((c) => lower(c.name) === lower(color) || lower(c.id) === lower(color));
  if (match) return match;
  // Checkout sends 'Standard' when no finish was chosen
  if (lower(color) === 'standard') return { name: 'Standard', priceOffset: 0 };
  throw new OrderError(409, 'PRODUCT_UNAVAILABLE', `The finish chosen for ${product.name} has changed. Please check your cart and try again.`);
};

/**
 * Prices an order from the database. `findProduct(id)` resolves to a product or null.
 * Returns one entry per unit (price + shipping) and the total, or throws an OrderError
 * when the request is invalid or its total isn't what the order costs.
 */
const priceOrder = async ({ items, totalAmount, state }, findProduct, now = Date.now()) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new OrderError(400, 'INVALID_ORDER', 'Your cart is empty.');
  }

  const isTN = isTamilNadu(state);
  const units = [];

  for (const item of items) {
    const quantity = item?.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || units.length + quantity > MAX_UNITS) {
      throw new OrderError(400, 'INVALID_ORDER', 'Invalid item quantity.');
    }
    const product = await findProduct(item.productId);
    if (!product) {
      throw new OrderError(409, 'PRODUCT_UNAVAILABLE', 'An item in your cart is no longer available. Please remove it and try again.');
    }
    const color = findColor(product, item.color);
    for (let i = 0; i < quantity; i++) {
      units.push({
        productId: String(product._id),
        name: product.name,
        color: color.name,
        price: product.basePrice + (color.priceOffset || 0),
        shipping: getItemShipping(product.name, isTN),
        claimedFree: item.price === 0,
      });
    }
  }

  const count = (role) => units.filter((unit) => getComboRole(unit.name) === role).length;
  let freeMinis = isComboActive(now) ? Math.min(count('regular'), count('shena')) : 0;

  const pricedUnits = units.map(({ claimedFree, ...unit }) => {
    if (claimedFree && freeMinis > 0 && getComboRole(unit.name) === 'mini') {
      freeMinis -= 1;
      return { ...unit, price: 0 };
    }
    return unit;
  });

  const total = pricedUnits.reduce((sum, unit) => sum + unit.price + unit.shipping, 0);
  if (typeof totalAmount !== 'number' || !(Math.abs(totalAmount - total) < 0.01)) throw priceChanged();

  return { units: pricedUnits, total, isTN };
};

module.exports = { priceOrder, OrderError, NEW_YEAR_COMBO };
