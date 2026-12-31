// 2027 New Year Combo: every Regular Parallettes + Shena Board pair in the cart
// makes one Mini Parallettes free, in any finish.
// Keep `enabled` and `endsAt` in step with backend/utils/pricing.js, which decides the real price.
export const NEW_YEAR_COMBO = {
  enabled: true,
  // Last moment the offer is valid, e.g. '2027-01-15T23:59:59+05:30'. null = runs until disabled.
  endsAt: null,
  title: '2027 New Year Combo Offer',
};

export const isComboActive = (now = Date.now()) =>
  NEW_YEAR_COMBO.enabled &&
  (!NEW_YEAR_COMBO.endsAt || now <= new Date(NEW_YEAR_COMBO.endsAt).getTime());

// Matched by name because cart items don't carry the product's size.
export const getComboRole = (item) => {
  const name = (item?.name || '').toLowerCase();
  if (name.includes('shena') || name.includes('pushup board')) return 'shena';
  if (!name.includes('parallette')) return null;
  if (name.includes('mini')) return 'mini';
  return name.includes('regular') ? 'regular' : null;
};

export const getUnitPrice = (item) => (item.price || 0) + (item.variant?.priceOffset || 0);

const countRole = (items, role) =>
  items.reduce((n, item) => n + (getComboRole(item) === role ? item.quantity : 0), 0);

/**
 * Returns the cart as order lines, with the free Minis split into their own Rs. 0 lines,
 * plus the total discount and how many earned Minis are not in the cart yet.
 */
export const applyCombo = (cartItems, now = Date.now()) => {
  const pairs = isComboActive(now)
    ? Math.min(countRole(cartItems, 'regular'), countRole(cartItems, 'shena'))
    : 0;

  // With mixed finishes, the dearest Mini is the free one.
  const freeByItem = new Map();
  let remaining = pairs;
  let discount = 0;
  cartItems
    .filter((item) => getComboRole(item) === 'mini')
    .sort((a, b) => getUnitPrice(b) - getUnitPrice(a))
    .forEach((item) => {
      const free = Math.min(item.quantity, remaining);
      remaining -= free;
      discount += free * getUnitPrice(item);
      freeByItem.set(item, free);
    });

  const lines = cartItems.flatMap((item) => {
    const free = freeByItem.get(item) || 0;
    const paid = item.quantity - free;
    return [
      ...(paid > 0 ? [{ item, quantity: paid, unitPrice: getUnitPrice(item) }] : []),
      ...(free > 0 ? [{ item, quantity: free, unitPrice: 0 }] : []),
    ];
  });

  return { lines, discount, unclaimedMinis: remaining };
};
