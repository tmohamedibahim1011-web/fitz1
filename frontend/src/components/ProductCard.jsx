import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, X, Check, AlertTriangle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import toast from 'react-hot-toast';
import {
  DEFAULT_COLORS,
  isMiniProduct,
  isParalletteProduct,
  resolveProductImage,
  resolveHoverImage,
} from '../utils/productUtils';

const ProductCard = ({ product, index }) => {
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [selectedColor, setSelectedColor] = useState(null);
  const { addToCart } = useCart();

  const productId = product._id || product.id;
  const isOutOfStock = product.stock !== undefined && product.stock < 1;
  const showLowStock = product.stock !== undefined && product.stock > 0 && product.stock <= 10;
  const colors = product.colors && product.colors.length > 0 ? product.colors : DEFAULT_COLORS;
  const isSingleColor = colors.length === 1;
  const basePrice = product.basePrice || 0;
  const isParallette = isParalletteProduct(product);

  const handleColorSelect = (color) => {
    setSelectedColor(color);
  };

  const addSingleOrSelected = (colorToAdd) => {
    const isSelectedColorOutOfStock = colorToAdd.stock !== undefined && colorToAdd.stock < 1;
    if (isOutOfStock || isSelectedColorOutOfStock) {
      toast.error('This option is out of stock.');
      return;
    }

    const imageToUse = resolveProductImage(product, colorToAdd);
    addToCart(
      {
        id: productId,
        name: product.name,
        price: basePrice,
        image: imageToUse
      },
      1,
      { id: colorToAdd.id, name: colorToAdd.name, priceOffset: colorToAdd.priceOffset || 0 }
    );

    toast.success(`${product.name} (${colorToAdd.name}) added to cart!`);
    setShowQuickAdd(false);
    setSelectedColor(null);
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!selectedColor) {
      toast.error('Please select a finish first.');
      return;
    }

    addSingleOrSelected(selectedColor);
  };

  const openQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSingleColor) {
      addSingleOrSelected(colors[0]);
      return;
    }
    setShowQuickAdd(true);
    // Set first in-stock color as default
    if (!selectedColor && colors.length > 0) {
      const firstInStockColor = colors.find(c => c.stock === undefined || c.stock > 0);
      setSelectedColor(firstInStockColor || colors[0]);
    }
  };

  const closeQuickAdd = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setShowQuickAdd(false);
    setSelectedColor(null);
  };

  const isSelectedColorOutOfStock = selectedColor && selectedColor.stock !== undefined && selectedColor.stock < 1;
  const isSelectedColorLowStock = selectedColor && selectedColor.stock !== undefined && selectedColor.stock > 0 && selectedColor.stock <= 10;

  const currentPrice = basePrice + (selectedColor?.priceOffset || 0);
  const currentImage = resolveProductImage(product, selectedColor);
  const hoverImage = resolveHoverImage(product, selectedColor);
  const objectPos = isParallette ? (isMiniProduct(product) ? 'center' : 'center 48%') : 'center';
  const imgScaleClass = isParallette ? 'scale-110 group-hover:scale-115' : 'scale-100 group-hover:scale-105';

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: index * 0.1 }}
      className="group flex flex-col h-full bg-white border border-black/5 hover:border-luxury-gold/30 transition-colors duration-300 relative"
    >
      {(product.badge || showLowStock || isOutOfStock) && (
        <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
          {product.badge && !isOutOfStock && (
            <span className="bg-primary-text text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1">
              {product.badge}
            </span>
          )}
          {showLowStock && !isOutOfStock && (
            <span className="bg-luxury-gold text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 flex items-center gap-1">
              <AlertTriangle size={10} />
              Only {product.stock} left
            </span>
          )}
          {isOutOfStock && (
            <span className="bg-red-500 text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1">
              OUT OF STOCK
            </span>
          )}
        </div>
      )}
      
      <div className="relative aspect-[4/5] overflow-hidden bg-secondary-white block">
        <Link to={`/product/${productId}`} className="absolute inset-0 z-10 block">
          <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors duration-500" />
          
          <img
            src={currentImage}
            alt={product.name}
            loading="lazy"
            className={`absolute inset-0 w-full h-full object-cover transform transition-transform duration-700 ease-out ${imgScaleClass}`}
            style={{ objectPosition: objectPos }}
          />
          
          {hoverImage && (
            <img
              src={hoverImage}
              alt={`${product.name} alternate`}
              loading="lazy"
              className={`absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transform transition-all duration-700 ease-out ${imgScaleClass}`}
              style={{ objectPosition: objectPos }}
            />
          )}
        </Link>

        {/* Quick Add Overlay */}
        <AnimatePresence>
          {showQuickAdd && (
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className="absolute inset-0 bg-white/95 backdrop-blur-sm z-30 flex flex-col p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs font-bold uppercase tracking-widest text-primary-text">Select Finish</span>
                <button onClick={closeQuickAdd} className="text-secondary-text hover:text-luxury-gold">
                  <X size={20} />
                </button>
              </div>

              {/* Color Preview Image */}
              <div className="relative aspect-[4/5] mb-4 rounded-lg overflow-hidden bg-secondary-white">
                <img
                  src={currentImage}
                  alt={product.name}
                  loading="lazy"
                  className="w-full h-full object-cover transform scale-110"
                  style={{ objectPosition: objectPos }}
                />
                {selectedColor && (
                  <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 text-xs font-bold z-10">
                    {selectedColor.name}
                  </div>
                )}
                {/* Out of Stock and Low Stock Badges inside Quick Add */}
                <div className="absolute top-2 left-2 z-20 flex flex-col gap-2">
                  {(isOutOfStock || isSelectedColorOutOfStock) && (
                    <span className="bg-red-500 text-white text-[9px] font-bold uppercase tracking-widest px-2 py-1 shadow">
                      OUT OF STOCK
                    </span>
                  )}
                  {!isOutOfStock && !isSelectedColorOutOfStock && isSelectedColorLowStock && (
                    <span className="bg-luxury-gold text-white text-[9px] font-bold uppercase tracking-widest px-2 py-1 flex items-center gap-1 shadow">
                      <AlertTriangle size={10} /> Left {selectedColor.stock} pieces only
                    </span>
                  )}
                </div>
              </div>

              {/* Color Selection */}
              <div className="mb-4">
                <div className="flex gap-3 justify-center">
                  {colors.map((color, idx) => {
                    const isColorOutOfStock = color.stock !== undefined && color.stock < 1;
                    return (
                      <button
                        key={color.id || idx}
                        onClick={() => handleColorSelect(color, idx)}
                        disabled={isColorOutOfStock}
                        className={`relative w-12 h-12 rounded-full border-2 transition-all ${
                          selectedColor?.id === color.id ? 'border-luxury-gold scale-110' : 'border-gray-200 hover:scale-105'
                        } ${isColorOutOfStock ? 'opacity-40 cursor-not-allowed' : ''}`}
                        style={{ backgroundColor: color.hex }}
                        title={`${color.name} ${isColorOutOfStock ? '(Out of Stock)' : ''}`}
                      >
                        {selectedColor?.id === color.id && !isColorOutOfStock && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Check size={16} className="text-white drop-shadow" />
                          </div>
                        )}
                        {isColorOutOfStock && (
                          <div className="absolute inset-0 flex items-center justify-center text-white mix-blend-difference font-bold text-lg select-none">
                            ×
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price */}
              <div className="mt-auto">
                <div className="flex justify-between items-center mb-3 text-xs">
                  <span className="text-secondary-text">Base: Rs. {basePrice}</span>
                  {selectedColor?.priceOffset > 0 && (
                    <span className="text-luxury-gold">+Rs. {selectedColor.priceOffset}</span>
                  )}
                </div>
                <button 
                  onClick={handleQuickAdd}
                  disabled={!selectedColor || isOutOfStock || isSelectedColorOutOfStock}
                  className={`w-full text-white py-3 text-sm font-bold uppercase flex items-center justify-center gap-2 transition-colors duration-200
                    ${isOutOfStock || isSelectedColorOutOfStock ? 'bg-gray-400 cursor-not-allowed' : 'bg-primary-text hover:bg-luxury-gold'}`}
                >
                  <ShoppingBag size={16} />
                  {isOutOfStock || isSelectedColorOutOfStock ? 'Sold Out' : `Add - Rs. ${currentPrice.toLocaleString()}`}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick Add Button (when not showing overlay) */}
        {!showQuickAdd && (
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-white/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-20">
            <button 
              onClick={isOutOfStock ? (e) => { e.preventDefault(); e.stopPropagation(); toast.error('Out of stock'); } : openQuickAdd}
              disabled={isOutOfStock}
              className="w-full bg-primary-text text-white py-2 text-xs font-bold uppercase flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingBag size={14} /> {isOutOfStock ? 'Sold Out' : 'Quick Add'}
            </button>
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-2 gap-4">
          <Link to={`/product/${productId}`} className="block flex-grow">
            <h3 className="font-bold text-lg text-primary-text group-hover:text-luxury-gold line-clamp-2">
              {product.name}
            </h3>
          </Link>
          <span className="font-medium text-primary-text flex-shrink-0 text-right">Rs. {basePrice.toLocaleString()}</span>
        </div>
        
        <p className="text-secondary-text text-sm mb-3">{product.material}</p>
        
        <div className="mt-auto flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {colors.map((color, idx) => {
              const isColorOutOfStock = color.stock !== undefined && color.stock < 1;
              return (
                <button
                  key={color.id || idx}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isColorOutOfStock) {
                      toast.error(`${color.name} is out of stock.`);
                      return;
                    }
                    if (!isSingleColor) {
                      openQuickAdd(e);
                      handleColorSelect(color);
                    }
                  }}
                  className={`relative w-5 h-5 rounded-full border ${isSingleColor || selectedColor?.id === color.id ? 'border-luxury-gold ring-1 ring-luxury-gold' : 'border-gray-300'} ${isColorOutOfStock ? 'opacity-40 cursor-not-allowed' : ''}`}
                  style={{ backgroundColor: color.hex }}
                  title={`${color.name} ${isColorOutOfStock ? '(Out of Stock)' : ''}`}
                >
                  {isColorOutOfStock && (
                    <div className="absolute inset-0 flex items-center justify-center text-white mix-blend-difference font-bold text-[10px] leading-none select-none">
                      ×
                    </div>
                  )}
                </button>
              );
            })}
            {isSingleColor && (
              <span className="text-xs text-secondary-text">{colors[0].name}</span>
            )}
          </div>
        </div>

        <button 
          onClick={isOutOfStock ? (e) => { e.preventDefault(); e.stopPropagation(); toast.error('Out of stock'); } : openQuickAdd}
          disabled={isOutOfStock}
          className="w-full bg-primary-text text-white py-2 text-xs font-bold uppercase flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isOutOfStock ? 'Sold Out' : 'Add to Cart'}
        </button>
      </div>
    </motion.div>
  );
};

export default ProductCard;