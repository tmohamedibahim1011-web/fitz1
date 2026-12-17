import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus, ChevronDown, Check, Shield, Truck, Loader2, AlertTriangle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import toast from 'react-hot-toast';
import axios from 'axios';
import {
  DEFAULT_COLORS,
  isMiniProduct,
  isParalletteProduct,
  isShenaProduct,
  resolveProductImage,
  getDimensionImages,
  getProductGalleryImages,
} from '../utils/productUtils';

const ProductDetail = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(null);
  const [activeAccordion, setActiveAccordion] = useState(0);
  const [isAdding, setIsAdding] = useState(false);
  const { addToCart } = useCart();

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setIsLoading(true);
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/products/${id}`);
        if (res.data.success) {
          const fetched = res.data.product;
          setProduct(fetched);
          setActiveImage(0);
          const fetchedColors = fetched?.colors?.length > 0 ? fetched.colors : DEFAULT_COLORS;
          setSelectedColor(fetchedColors.length === 1 ? fetchedColors[0] : null);
        }
      } catch (error) {
        console.error('Failed to fetch product:', error);
      } finally {
        setIsLoading(false);
      }
    };
    if (id) fetchProduct();
  }, [id]);

  const colors = product?.colors && product.colors.length > 0 ? product.colors : DEFAULT_COLORS;
  const isSingleColor = colors.length === 1;
  const showLowStock = product?.stock !== undefined && product.stock > 0 && product.stock <= 10;
  const isOutOfStock = product?.stock !== undefined && product.stock < 1;
  const isParallette = isParalletteProduct(product);
  const isMini = isMiniProduct(product);
  const isColoured = product?.name?.toLowerCase().includes('coloured') || product?.name?.toLowerCase().includes('colored');

  const isSelectedColorOutOfStock = selectedColor && selectedColor.stock !== undefined && selectedColor.stock < 1;
  const isSelectedColorLowStock = selectedColor && selectedColor.stock !== undefined && selectedColor.stock > 0 && selectedColor.stock <= 10;

  const currentImage = resolveProductImage(product, selectedColor);

  const handleAddToCart = () => {
    const colorToUse = selectedColor || (isSingleColor ? colors[0] : null);
    if (!colorToUse) {
      toast.error('Please select a finish before adding to cart.');
      return;
    }

    if (isOutOfStock || isSelectedColorOutOfStock) {
      toast.error('This option is out of stock.');
      return;
    }

    setIsAdding(true);
    addToCart(
      {
        id: product._id,
        name: product.name,
        price: product.basePrice,
        image: resolveProductImage(product, colorToUse)
      },
      quantity,
      { id: colorToUse.id, name: colorToUse.name, priceOffset: colorToUse.priceOffset || 0 }
    );
    setTimeout(() => {
      setIsAdding(false);
      toast.success('Added to your cart');
    }, 800);
  };

  if (isLoading) {
    return (
      <div className="bg-primary-white min-h-screen pt-24 pb-32 flex items-center justify-center">
        <Loader2 className="animate-spin text-luxury-gold" size={48} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-primary-white min-h-screen pt-24 pb-32 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-primary-text mb-4">Product Not Found</h2>
          <p className="text-secondary-text">The product you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  const isShena = isShenaProduct(product);
  const dimensionImages = getDimensionImages(product);
  const images = getProductGalleryImages(product, selectedColor);
  const isDimensionImgActive = Boolean(dimensionImages.includes(images[activeImage]));
  const currentPrice = (product.basePrice || 0) + (selectedColor?.priceOffset || 0);

  const objectPosition = isDimensionImgActive || !isParallette
    ? 'center'
    : (isMini ? 'center' : 'center 48%');

  const baseScale = isParallette ? 1.10 : 1.0;

  const initialScale = isDimensionImgActive
    ? 1.0
    : baseScale + 0.05;

  const animateScale = isDimensionImgActive
    ? 1.0
    : baseScale;

  return (
    <div className="bg-primary-white min-h-screen pt-24 pb-32">
      <div className="container mx-auto px-6">
        {showLowStock && !isOutOfStock && (
          <div className="mb-6 bg-red-50 border border-red-200 px-4 py-3 flex items-center gap-2 text-red-700 text-sm font-medium">
            <AlertTriangle size={16} />
            Only {product.stock} items left in stock!
          </div>
        )}
        <div className="flex flex-col lg:flex-row gap-16 items-start">
          
          {/* IMAGE GALLERY */}
          <div className="w-full lg:w-3/5 lg:sticky lg:top-24">
            <div className="flex flex-col-reverse md:flex-row gap-4">
              <div className="flex md:flex-col gap-4 md:w-24 overflow-x-auto md:overflow-visible no-scrollbar">
                {images.map((img, idx) => (
                  <button 
                    key={idx}
                    onClick={() => setActiveImage(idx)}
                    className={`relative aspect-square flex-shrink-0 w-20 md:w-full overflow-hidden transition-all duration-300 ${activeImage === idx ? 'ring-2 ring-luxury-gold ring-offset-2' : 'opacity-60 hover:opacity-100'}`}
                  >
                    <img 
                      src={img} 
                      alt={`Thumbnail ${idx}`} 
                      className={`w-full h-full object-cover ${idx === 0 && isParallette ? 'scale-110' : ''}`}
                      style={{ objectPosition: idx === 0 ? objectPosition : 'center' }}
                    />
                  </button>
                ))}
              </div>

              <div className="relative aspect-square md:aspect-[4/5] flex-grow bg-secondary-white overflow-hidden cursor-zoom-in group">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeImage}
                    initial={{ opacity: 0, scale: initialScale }}
                    animate={{ opacity: 1, scale: animateScale }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    style={{ objectPosition }}
                    src={images[activeImage] || currentImage}
                    alt={product.name}
                    className={`w-full h-full transition-transform duration-700 ease-out origin-center ${isDimensionImgActive ? `object-contain ${isShena ? 'bg-black p-4 md:p-6' : 'bg-white p-6 md:p-8'}` : 'object-cover group-hover:scale-125'}`}
                  />
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* PRODUCT INFO */}
          <div className="w-full lg:w-2/5">
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              {(product.badge || showLowStock || isOutOfStock || isSelectedColorLowStock || isSelectedColorOutOfStock) && (
                  <div className="flex gap-2 mb-4">
                    {product.badge && !isOutOfStock && !isSelectedColorOutOfStock && (
                      <span className="bg-primary-text text-white px-3 py-1 text-xs font-bold uppercase tracking-widest">
                        {product.badge}
                      </span>
                    )}
                    {isOutOfStock || isSelectedColorOutOfStock ? (
                      <span className="bg-red-500 text-white px-3 py-1 text-xs font-bold uppercase tracking-widest flex items-center gap-1 shadow">
                        <AlertTriangle size={12} /> OUT OF STOCK
                      </span>
                    ) : isSelectedColorLowStock ? (
                      <span className="bg-luxury-gold text-white px-3 py-1 text-xs font-bold uppercase tracking-widest flex items-center gap-1 shadow">
                        <AlertTriangle size={12} /> Left {selectedColor.stock} pieces only
                      </span>
                    ) : (
                      showLowStock && (
                        <span className="bg-luxury-gold text-white px-3 py-1 text-xs font-bold uppercase tracking-widest flex items-center gap-1">
                          <AlertTriangle size={12} /> Only {product.stock} left
                        </span>
                      )
                    )}
                  </div>
                )}
                <div className="mb-8 border-b border-black/10 pb-8">
                 <h1 className="text-3xl md:text-5xl font-bold text-primary-text uppercase tracking-tighter mb-4" style={{ fontFamily: "'Outfit', sans-serif" }}>
                   {product.name}
                 </h1>
                <div className="text-2xl font-medium text-primary-text flex items-center gap-4">
                  <span>Rs. {currentPrice.toLocaleString()}</span>
                </div>
              </div>

              <p className="text-secondary-text mb-10 leading-relaxed font-light">
                {product.description}
              </p>

              {/* COLORS */}
              <div className="mb-10">
                <div className="flex justify-between items-end mb-4">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-primary-text">
                    {isSingleColor ? 'Finish' : <>Select Finish <span className="text-red-500">*</span></>}
                  </h3>
                  <span className="text-xs font-medium text-secondary-text">
                    {selectedColor 
                      ? `${selectedColor.name} ${
                          selectedColor.stock !== undefined && selectedColor.stock < 1 
                            ? '(Out of Stock)' 
                            : (selectedColor.stock !== undefined && selectedColor.stock > 0 && selectedColor.stock <= 10 
                               ? `- Left ${selectedColor.stock} pieces only` 
                               : '')
                        }` 
                      : 'None selected'}
                  </span>
                </div>
                <div className="flex gap-4 items-center">
                  {colors.map((color) => {
                    const isColorOutOfStock = color.stock !== undefined && color.stock < 1;
                    return (
                      <button
                        key={color.id}
                        onClick={() => setSelectedColor(color)}
                        disabled={isOutOfStock || isColorOutOfStock}
                        className={`relative w-12 h-12 rounded-full border-2 transition-all duration-300 flex items-center justify-center
                          ${selectedColor?.id === color.id ? 'border-luxury-gold scale-110' : 'border-transparent hover:scale-105'}
                          ${isOutOfStock || isColorOutOfStock ? 'opacity-40 cursor-not-allowed' : ''}`}
                        style={{ padding: '2px' }}
                        title={`${color.name} ${isColorOutOfStock ? '(Out of Stock)' : ''}`}
                      >
                        <div className="w-full h-full rounded-full shadow-inner" style={{ backgroundColor: color.hex }}></div>
                        {selectedColor?.id === color.id && !isColorOutOfStock && (
                          <motion.div layoutId="color-check" className="absolute inset-0 flex items-center justify-center text-white mix-blend-difference">
                            <Check size={16} />
                          </motion.div>
                        )}
                        {isColorOutOfStock && (
                          <div className="absolute inset-0 flex items-center justify-center text-white mix-blend-difference font-bold text-lg select-none">
                            ×
                          </div>
                        )}
                      </button>
                    );
                  })}
                  {isSingleColor && (
                    <span className="text-xs text-secondary-text">Signature {colors[0]?.name || 'Natural Finish'}</span>
                  )}
                </div>
              </div>

              {/* ACTIONS */}
              <div className="flex flex-col sm:flex-row gap-4 mb-12">
                <div className="flex items-center justify-between border border-black/10 sm:w-1/3 py-4 px-4 bg-white">
                  <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="text-secondary-text hover:text-primary-text transition-colors"><Minus size={18} /></button>
                  <span className="font-bold text-primary-text">{quantity}</span>
                  <button onClick={() => setQuantity(q => q + 1)} className="text-secondary-text hover:text-primary-text transition-colors"><Plus size={18} /></button>
                </div>

                <button 
                  onClick={handleAddToCart}
                  disabled={isAdding || isOutOfStock || isSelectedColorOutOfStock}
                  className={`flex-grow text-white py-4 font-bold uppercase tracking-widest text-sm transition-colors relative overflow-hidden
                    ${isOutOfStock || isSelectedColorOutOfStock ? 'bg-gray-400 cursor-not-allowed' : 'bg-primary-text hover:bg-luxury-gold'}`}
                >
                  <AnimatePresence mode="wait">
                    {isAdding ? (
                      <motion.div key="adding" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} className="flex items-center justify-center gap-2">
                        <Check size={18} /> Added
                      </motion.div>
                    ) : isOutOfStock || isSelectedColorOutOfStock ? (
                      <motion.div key="outofstock" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}>
                        Out of Stock
                      </motion.div>
                    ) : (
                      <motion.div key="add" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}>
                        Add to Cart - Rs. {(currentPrice * quantity).toLocaleString()}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </button>
              </div>

              {/* FEATURES ICONS */}
              <div className="grid grid-cols-2 gap-4 mb-12 py-6 border-y border-black/10">
                <div className="flex flex-col items-center text-center gap-2">
                  <Truck size={24} className="text-luxury-gold" strokeWidth={1.5} />
                  <span className="text-[10px] uppercase tracking-widest text-secondary-text font-bold">Pan India<br/>Delivery</span>
                </div>
                <div className="flex flex-col items-center text-center gap-2">
                  <Shield size={24} className="text-luxury-gold" strokeWidth={1.5} />
                  <span className="text-[10px] uppercase tracking-widest text-secondary-text font-bold">Damaged Parcel<br/>Full Replacement</span>
                </div>
              </div>

              {/* ACCORDION */}
              <div className="space-y-1">
                {[
                  { 
                    title: (isParallette || dimensionImages.length > 0) ? 'Dimensions & Specs' : 'Specifications & Highlights', 
                    content: (
                      <div className="space-y-4">
                        {product.features && product.features.length > 0 ? (
                          <ul className="list-disc pl-5 space-y-2 mb-4">
                            {product.features.map((f, i) => <li key={i}>{f}</li>)}
                          </ul>
                        ) : (
                          <p className="mb-4 text-xs font-light text-secondary-text">{product.description}</p>
                        )}
                        {dimensionImages.length > 0 && (
                          <div className="mt-4 space-y-3 max-w-sm mx-auto">
                            {dimensionImages.map((dimSrc, dimIdx) => (
                              <div key={dimIdx} className="border border-black/5 rounded-2xl overflow-hidden bg-secondary-white shadow-sm">
                                <div className="bg-white px-4 py-2 border-b border-black/5 flex justify-between items-center">
                                  <span className="text-[9px] uppercase tracking-widest text-secondary-text font-bold">
                                    {dimensionImages.length > 1 ? `Dimension Guide ${dimIdx + 1}` : 'Dimension Guide'}
                                  </span>
                                  <span className="text-[9px] uppercase tracking-widest text-luxury-gold font-bold">
                                    {isShena ? 'Shena Board' : (isMini ? 'Mini Parallettes' : 'Pro Series')}
                                  </span>
                                </div>
                                <img 
                                  src={dimSrc} 
                                  alt={`${product.name} Dimensions ${dimIdx + 1}`} 
                                  className={`w-full h-auto object-contain hover:scale-105 transition-transform duration-500 ${isShena ? 'bg-black' : 'bg-white'}`}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  },
                  { 
                    title: 'Shipping Policy', 
                    content: (
                      <div className="space-y-4">
                        <p><strong>Processing / Crafting Time:</strong> Orders are handmade after you place them. It takes about {isColoured ? '7' : '4-5'} working days to make and pack. It may take a little longer during festivals or holidays.</p>
                        <p><strong>Delivery Time (After Dispatch):</strong></p>
                        <ul className="list-disc pl-5">
                          <li>Tamil Nadu: 2-3 working days (may take longer in remote areas).</li>
                          <li>Other States: 4-5 working days (may take longer in remote areas).</li>
                        </ul>
                        <p><strong>Shipping Charges:</strong> {isParallette ? (isMini ? 'Tamil Nadu: Rs. 50 • Other States: Rs. 80' : 'Tamil Nadu: Rs. 80 • Other States: Rs. 100') : 'Free shipping within Tamil Nadu. Other states: Rs. 100 shipping charge applies.'}</p>
                      </div>
                    )
                  },
                  { title: 'Wood Care', content: isParallette
                    ? 'Wipe with a slightly damp cloth after use. Store in a dry place away from direct sunlight and rain to prevent cracks. We recommend lightly oiling with natural mineral oil every 6 months to keep the wood supple and prevent drying. The Regular parallettes have a 45mm grip thickness; the Mini parallettes also have a 45mm grip thickness.'
                    : 'Wipe with a slightly damp cloth after use. Store in a dry place away from direct sunlight and rain to prevent cracks. We recommend lightly oiling with natural mineral oil every 6 months to keep the hardwood supple and prevent drying.'
                  }
                ].map((item, idx) => (
                  <div key={idx} className="border-b border-black/10 overflow-hidden">
                    <button 
                      onClick={() => setActiveAccordion(activeAccordion === idx ? null : idx)}
                      className="w-full py-5 flex justify-between items-center text-left"
                    >
                      <span className="text-sm font-bold uppercase tracking-widest text-primary-text">{item.title}</span>
                      <motion.div animate={{ rotate: activeAccordion === idx ? 180 : 0 }} transition={{ duration: 0.3 }}>
                        <ChevronDown size={18} />
                      </motion.div>
                    </button>
                    <AnimatePresence>
                      {activeAccordion === idx && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
                          <div className="pb-5 text-sm text-secondary-text font-light leading-relaxed">
                            {item.content}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>

            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
