import { useState } from 'react';
import { Gift, Plus, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../context/CartContext';
import { NEW_YEAR_COMBO, getComboRole, isComboActive } from '../utils/comboOffer';
import { DEFAULT_COLORS, resolveProductImage } from '../utils/productUtils';
import comboMiniNatural from '../assets/products/combo-mini-natural.webp';

const ROLES = ['regular', 'shena', 'mini'];
const inStock = (entry) => entry.stock === undefined || entry.stock > 0;
const getImage = (role, product, color) =>
  role === 'mini' && color.id === 'natural' ? comboMiniNatural : resolveProductImage(product, color);
const getColors = (product) => (product.colors?.length > 0 ? product.colors : DEFAULT_COLORS);

const ComboOffer = ({ products }) => {
  const { addToCart } = useCart();
  const [chosen, setChosen] = useState({});

  if (!isComboActive()) return null;

  const parts = ROLES.map((role) => {
    const product = products.find((p) => getComboRole(p) === role && inStock(p));
    const colors = product ? getColors(product) : [];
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
    <section aria-labelledby="combo-title" className="bg-white border border-luxury-gold/50 p-5 sm:p-8 mb-16">
      <div className="text-center mb-8">
        <h2 id="combo-title" className="text-2xl md:text-4xl font-bold uppercase text-primary-text">
          {NEW_YEAR_COMBO.title}
        </h2>
        <p className="text-secondary-text text-sm md:text-base mt-3">
          Buy one Regular Parallettes and one Shena Board, and get a Mini Parallettes free.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch gap-3 sm:gap-4">
        {parts.map(({ role, product, colors, color, price }, index) => (
          <div key={role} className="contents">
            {index > 0 && (
              <Plus size={20} aria-hidden="true" className="self-center flex-shrink-0 text-luxury-gold" />
            )}
            <div className="flex sm:flex-col gap-4 flex-1 min-w-0 bg-secondary-white p-3">
              <div className="relative w-28 sm:w-full aspect-square flex-shrink-0 overflow-hidden bg-white">
                <img
                  src={getImage(role, product, color)}
                  alt={`${product.name}, ${color.name}`}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                {role === 'mini' && (
                  <span className="absolute top-2 left-2 bg-primary-text text-white text-xs font-bold px-2 py-1 flex items-center gap-1">
                    <Gift size={12} /> FREE
                  </span>
                )}
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <h3 className="font-bold text-sm text-primary-text">{product.name}</h3>
                <p className="text-xs text-secondary-text mt-1">{color.name}</p>
                {colors.length > 1 && (
                  <div className="flex gap-2 mt-2">
                    {colors.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setChosen((prev) => ({ ...prev, [role]: c.id }))}
                        disabled={!inStock(c)}
                        aria-pressed={c.id === color.id}
                        aria-label={`${product.name}: ${c.name}${inStock(c) ? '' : ' (out of stock)'}`}
                        className={`w-8 h-8 rounded-full border disabled:opacity-40 disabled:cursor-not-allowed ${
                          c.id === color.id ? 'border-luxury-gold ring-2 ring-luxury-gold' : 'border-gray-300'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                )}
                <p className="mt-auto pt-2 text-sm font-bold text-primary-text">
                  {role === 'mini' ? (
                    <><s className="font-normal text-secondary-text">Rs. {price.toLocaleString()}</s> Free</>
                  ) : (
                    <>Rs. {price.toLocaleString()}</>
                  )}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
        <p className="text-center sm:text-left">
          <span className="text-2xl font-bold text-primary-text">Rs. {comboPrice.toLocaleString()}</span>{' '}
          <s className="text-secondary-text">Rs. {fullPrice.toLocaleString()}</s>
          <span className="block text-xs text-secondary-text mt-1">
            You save Rs. {savings.toLocaleString()}. Shipping is added at checkout.
          </span>
        </p>
        <button
          type="button"
          onClick={addCombo}
          className="w-full sm:w-auto bg-primary-text text-white px-8 py-4 text-sm font-bold uppercase flex items-center justify-center gap-2 hover:bg-luxury-gold transition-colors"
        >
          <ShoppingBag size={16} /> Add Combo to Cart
        </button>
      </div>
    </section>
  );
};

export default ComboOffer;
