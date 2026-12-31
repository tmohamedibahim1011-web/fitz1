import { useState } from 'react';
import { motion } from 'framer-motion';
import { Gift, Plus, ShoppingBag, Sparkles, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../context/CartContext';
import { NEW_YEAR_COMBO, getComboRole, isComboActive } from '../utils/comboOffer';
import { DEFAULT_COLORS, resolveProductImage } from '../utils/productUtils';
import comboMiniNatural from '../assets/products/combo-mini-natural.webp';

const ROLES = ['regular', 'shena', 'mini'];
const inStock = (entry) => entry.stock === undefined || entry.stock > 0;
const getImage = (role, product, color) =>
  role === 'mini' && color.id === 'natural' ? comboMiniNatural : resolveProductImage(product, color);
const getColors = (product, role) => {
  const allColors = product.colors?.length > 0 ? product.colors : DEFAULT_COLORS;
  if (role === 'mini') {
    const naturalOnly = allColors.filter(
      (c) => c.id === 'natural' || (c.name || '').toLowerCase().includes('natural')
    );
    return naturalOnly.length > 0 ? [naturalOnly[0]] : [allColors[0]];
  }
  return allColors;
};

const ComboOffer = ({ products }) => {
  const { addToCart } = useCart();
  const [chosen, setChosen] = useState({});

  if (!isComboActive()) return null;

  const parts = ROLES.map((role) => {
    const product = products.find((p) => getComboRole(p) === role && inStock(p));
    const colors = product ? getColors(product, role) : [];
    const color = colors.find((c) => c.id === chosen[role] && inStock(c)) || colors.find(inStock);
    if (!color) return null;
    return { role, product, colors, color, price: (product.basePrice || 0) + (color.priceOffset || 0) };
  });
  // The combo can only be sold while all three products are available.
  if (parts.some((part) => !part)) return null;

  const fullPrice = parts.reduce((sum, part) => sum + part.price, 0);
  const savings = parts.find((part) => part.role === 'mini').price;
  const comboPrice = fullPrice - savings;

  const addCombo = () => {
    parts.forEach(({ role, product, color }) => {
      addToCart(
        {
          id: product._id,
          name: product.name,
          price: product.basePrice,
          image: getImage(role, product, color),
        },
        1,
        { id: color.id, name: color.name, priceOffset: color.priceOffset || 0 }
      );
    });
    toast.success('New Year Combo added to cart!');
  };

  return (
    <motion.section
      aria-labelledby="combo-title"
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden bg-gradient-to-b from-white via-white to-secondary-white/50 border border-luxury-gold/60 shadow-[0_20px_60px_-25px_rgba(201,168,76,0.28)] p-5 sm:p-8 lg:p-10 mb-16"
    >
      {/* Subtle corner glow accents */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-luxury-gold/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-luxury-gold/10 blur-3xl" />

      <div className="relative text-center mb-8 sm:mb-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="inline-flex items-center gap-2 bg-primary-text text-luxury-gold px-4 py-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] mb-4"
        >
          <Sparkles size={13} className="animate-pulse" />
          <span>2027 New Year Exclusive</span>
        </motion.div>

        <h2
          id="combo-title"
          className="text-2xl md:text-4xl font-bold uppercase tracking-tight text-primary-text"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          {NEW_YEAR_COMBO.title}
        </h2>
        <p className="text-secondary-text text-sm md:text-base mt-3 max-w-2xl mx-auto">
          Buy one <span className="text-primary-text font-medium">Regular Parallettes</span> and one{' '}
          <span className="text-primary-text font-medium">Shena Board</span>, and get a{' '}
          <span className="text-luxury-gold font-semibold">Mini Parallettes (Natural Finish) Free</span>.
        </p>
      </div>

      <div className="relative flex flex-col sm:flex-row items-stretch gap-3 sm:gap-4">
        {parts.map(({ role, product, colors, color, price }, index) => {
          const isFreeMini = role === 'mini';
          return (
            <div key={role} className="contents">
              {index > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.6 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: index * 0.12 }}
                  className="self-center flex-shrink-0 w-9 h-9 rounded-full bg-white border border-luxury-gold/40 shadow-sm flex items-center justify-center text-luxury-gold"
                  aria-hidden="true"
                >
                  <Plus size={18} />
                </motion.div>
              )}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.12, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -4 }}
                className={`group flex sm:flex-col gap-4 flex-1 min-w-0 p-3.5 transition-shadow duration-300 ${
                  isFreeMini
                    ? 'bg-gradient-to-br from-luxury-gold/10 via-secondary-white to-white border border-luxury-gold/70 shadow-sm hover:shadow-md'
                    : 'bg-secondary-white border border-black/5 hover:border-luxury-gold/40 hover:shadow-md'
                }`}
              >
                <div className="relative w-28 sm:w-full aspect-square flex-shrink-0 overflow-hidden bg-white">
                  <img
                    src={getImage(role, product, color)}
                    alt={`${product.name}, ${color.name}`}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  {isFreeMini && (
                    <motion.span
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute top-2 left-2 bg-primary-text text-luxury-gold border border-luxury-gold/60 text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2.5 py-1 flex items-center gap-1.5 shadow-md"
                    >
                      <Gift size={12} /> FREE GIFT
                    </motion.span>
                  )}
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-primary-text">{product.name}</h3>
                    {isFreeMini && (
                      <span className="hidden lg:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-luxury-gold bg-luxury-gold/10 px-2 py-0.5 flex-shrink-0">
                        <Check size={10} /> Included
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-secondary-text mt-1">{color.name}</p>
                  {colors.length > 1 && (
                    <div className="flex gap-2 mt-2.5">
                      {colors.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setChosen((prev) => ({ ...prev, [role]: c.id }))}
                          disabled={!inStock(c)}
                          aria-pressed={c.id === color.id}
                          aria-label={`${product.name}: ${c.name}${inStock(c) ? '' : ' (out of stock)'}`}
                          className={`w-8 h-8 rounded-full border transition-transform duration-200 hover:scale-110 disabled:opacity-40 disabled:cursor-not-allowed ${
                            c.id === color.id ? 'border-luxury-gold ring-2 ring-luxury-gold scale-105' : 'border-gray-300'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  )}
                  <p className="mt-auto pt-3 text-sm font-bold text-primary-text flex items-center gap-2">
                    {isFreeMini ? (
                      <>
                        <s className="font-normal text-secondary-text">Rs. {price.toLocaleString()}</s>
                        <span className="text-luxury-gold uppercase tracking-wider">Free</span>
                      </>
                    ) : (
                      <>Rs. {price.toLocaleString()}</>
                    )}
                  </p>
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.45, delay: 0.3 }}
        className="relative flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-black/10"
      >
        <div className="text-center sm:text-left">
          <div className="flex flex-wrap items-baseline justify-center sm:justify-start gap-2.5">
            <span className="text-2xl sm:text-3xl font-bold text-primary-text">Rs. {comboPrice.toLocaleString()}</span>
            <s className="text-sm text-secondary-text">Rs. {fullPrice.toLocaleString()}</s>
            <span className="bg-luxury-gold/15 text-primary-text border border-luxury-gold/40 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1">
              Save Rs. {savings.toLocaleString()}
            </span>
          </div>
          <span className="block text-xs text-secondary-text mt-1.5">
            Includes free Mini Parallettes (Natural Finish). Shipping is added at checkout.
          </span>
        </div>
        <motion.button
          type="button"
          onClick={addCombo}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="relative overflow-hidden group w-full sm:w-auto bg-primary-text text-white px-8 py-4 text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-luxury-gold transition-colors duration-300 shadow-lg cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent"
          />
          <ShoppingBag size={16} /> Add Combo to Cart
        </motion.button>
      </motion.div>
    </motion.section>
  );
};

export default ComboOffer;
