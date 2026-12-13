const Product = require('../models/Product');

// Get all products (public)
const getAllProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: products.length, products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get single product (public)
const getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.status(200).json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const sanitizeProductData = (data) => {
  const sanitized = { ...data };

  if (Array.isArray(sanitized.images)) {
    sanitized.images = sanitized.images
      .map(img => (typeof img === 'string' ? img.trim() : ''))
      .filter(Boolean);
  }

  if (Array.isArray(sanitized.features)) {
    sanitized.features = sanitized.features
      .map(f => (typeof f === 'string' ? f.trim() : ''))
      .filter(Boolean);
  }

  const fallbackImage = sanitized.image || sanitized.images?.[0] || sanitized.colors?.[0]?.image || '/products/regularnatural.jpeg';
  const fallbackHover = sanitized.hoverImage || sanitized.images?.[1] || sanitized.colors?.[0]?.hoverImage || fallbackImage;

  sanitized.image = fallbackImage;
  sanitized.hoverImage = fallbackHover;

  if (!sanitized.images || sanitized.images.length === 0) {
    sanitized.images = [...new Set([fallbackImage, fallbackHover].filter(Boolean))];
  }

  if (sanitized.colors && Array.isArray(sanitized.colors)) {
    let totalStock = 0;
    sanitized.colors = sanitized.colors.map(c => {
      const colorStock = c.stock !== undefined ? parseInt(c.stock) : (sanitized.stock !== undefined ? parseInt(sanitized.stock) : 25);
      totalStock += colorStock;
      return {
        ...c,
        stock: colorStock,
        image: c.image || fallbackImage,
        hoverImage: c.hoverImage || fallbackHover
      };
    });
    sanitized.stock = totalStock;
  }

  if (!sanitized.size) {
    sanitized.size = 'regular';
  }
  return sanitized;
};

// Create product (admin)
const createProduct = async (req, res) => {
  try {
    const productData = sanitizeProductData(req.body);
    const product = new Product(productData);
    await product.save();
    res.status(201).json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update product (admin)
const updateProduct = async (req, res) => {
  try {
    const productData = sanitizeProductData(req.body);
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { ...productData, updatedAt: Date.now() },
      { new: true }
    );
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.status(200).json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete product (admin)
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.status(200).json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update stock (admin)
const updateStock = async (req, res) => {
  try {
    const { stock } = req.body;
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { stock, updatedAt: Date.now() },
      { new: true }
    );
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.status(200).json({ success: true, product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  updateStock
};