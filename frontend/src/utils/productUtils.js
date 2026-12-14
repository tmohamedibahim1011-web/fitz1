import regularnatural from '../assets/products/regularnatural.webp';
import regularblack from '../assets/products/regularblack.webp';
import mininatural from '../assets/products/mininatural.webp';
import miniblack from '../assets/products/miniblack.webp';
import regularDim from '../assets/dimension/regualr.jpeg';
import miniDim from '../assets/dimension/min.jpeg';

const LOCAL_ASSET_MAP = {
  '/products/regularnatural.jpeg': regularnatural,
  '/products/regularblack.jpeg': regularblack,
  '/products/mininatural.jpeg': mininatural,
  '/products/miniblack.PNG': miniblack,
};

export const SHENA_BOARD_FALLBACK_IMAGES = [
  'https://i.ibb.co/jkhsvxQw/Whats-App-Image-2026-12-14-at-10-19-27.jpg',
  'https://i.ibb.co/ns05d75B/Whats-App-Image-2026-12-14-at-10-19-45.jpg',
  'https://i.ibb.co/bj7JMbLB/Whats-App-Image-2026-12-14-at-07-58-57-2.jpg',
];

export const DEFAULT_COLORS = [
  { id: 'natural', name: 'Natural Finish', hex: '#D7CCC8', priceOffset: 0, image: '', hoverImage: '' },
  { id: 'black', name: 'Shadow Black', hex: '#1C1C1C', priceOffset: 100, image: '', hoverImage: '' },
];

export const isParalletteProduct = (product) => {
  const name = product?.name?.toLowerCase() || '';
  return name.includes('parallette');
};

export const isMiniProduct = (product) => {
  const name = product?.name?.toLowerCase() || '';
  return product?.size === 'mini' || name.includes('mini');
};

export const mapAssetUrl = (url) => {
  if (!url) return '';
  return LOCAL_ASSET_MAP[url] || url;
};

export const resolveProductImage = (product, selectedColor = null) => {
  const colors = product?.colors?.length > 0 ? product.colors : [];
  const activeColor = selectedColor || colors[0] || null;
  const candidate = activeColor?.image || product?.image || product?.images?.[0] || '';

  if (candidate && candidate.startsWith('http')) {
    return candidate;
  }

  if (candidate && LOCAL_ASSET_MAP[candidate]) {
    return LOCAL_ASSET_MAP[candidate];
  }

  if (isParalletteProduct(product)) {
    const mini = isMiniProduct(product);
    const black = activeColor?.id === 'black';
    if (mini && black) return miniblack;
    if (mini && !black) return mininatural;
    if (!mini && black) return regularblack;
    return regularnatural;
  }

  return candidate;
};

export const resolveHoverImage = (product, selectedColor = null) => {
  const colors = product?.colors?.length > 0 ? product.colors : [];
  const activeColor = selectedColor || colors[0] || null;
  const mainImg = resolveProductImage(product, activeColor);
  const candidate = activeColor?.hoverImage || product?.hoverImage || product?.images?.[1] || '';
  const mapped = mapAssetUrl(candidate);

  if (!mapped || mapped === mainImg) return '';
  return mapped;
};

export const getDimensionImage = (product) => {
  if (!isParalletteProduct(product)) return null;
  return isMiniProduct(product) ? miniDim : regularDim;
};

export const getProductGalleryImages = (product, selectedColor = null) => {
  const mainImg = resolveProductImage(product, selectedColor);
  const dimImg = getDimensionImage(product);

  if (isParalletteProduct(product)) {
    return [mainImg, dimImg].filter(Boolean);
  }

  const extraImages = Array.isArray(product?.images) && product.images.length > 0
    ? product.images.map(mapAssetUrl)
    : (product?.name?.toLowerCase().includes('shena')
        ? SHENA_BOARD_FALLBACK_IMAGES
        : [product?.hoverImage, selectedColor?.hoverImage].map(mapAssetUrl).filter(Boolean));

  return [...new Set([mainImg, ...extraImages].filter(Boolean))];
};
