const Order = require('../models/Order');
const Product = require('../models/Product');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const { generateOrderId, calculateExpectedDeliveryDate, calculateOrderDates } = require('../utils/helpers');
const { priceOrder, OrderError } = require('../utils/pricing');
const mongoose = require('mongoose');

// Helper to decrement stock color-wise and globally
const decrementProductStock = async (productId, itemColor, quantity) => {
  if (!productId || !mongoose.Types.ObjectId.isValid(productId)) return;
  const product = await Product.findById(productId);
  if (!product) return;

  const qty = quantity || 1;
  let updated = false;

  product.colors = product.colors.map(color => {
    const isMatch = itemColor && (
      color.name.toLowerCase() === itemColor.toLowerCase() ||
      color.id.toLowerCase() === itemColor.toLowerCase()
    );
    if (isMatch) {
      color.stock = Math.max(0, (color.stock || 0) - qty);
      updated = true;
    }
    return color;
  });

  product.stock = Math.max(0, product.stock - qty);
  product.updatedAt = Date.now();
  await product.save();
};

const findProduct = (id) =>
  typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) ? Product.findById(id) : null;

const sendOrderError = (res, error) => {
  if (error instanceof OrderError) {
    return res.status(error.status).json({ success: false, code: error.code, message: error.message });
  }
  console.error('Create Order Error:', error);
  return res.status(500).json({ success: false, message: error.message });
};

// Reduces stock and saves one order per unit. Only the listed fields come from the customer,
// so a request can't set its own price, payment status or payment ID.
const saveOrders = async ({ units, isTN }, { customerInfo, shippingAddress }, paymentId) => {
  for (const unit of units) {
    await decrementProductStock(unit.productId, unit.color, 1);
  }

  const baseOrderId = await generateOrderId(Order);
  const { dispatchDate, expectedDeliveryDate } = calculateOrderDates(Date.now(), shippingAddress?.state || '', units);
  const isSingle = units.length === 1;
  const savedOrders = [];

  for (const [i, { shipping, ...unit }] of units.entries()) {
    const isMini = unit.name.toLowerCase().includes('mini');
    const splitMethod = shipping === 0
      ? 'Free Shipping'
      : `${isMini ? 'Mini' : 'Standard'} Shipping (${isTN ? 'TN ' : ''}Rs.${shipping})`;

    const newOrder = new Order({
      customerInfo,
      shippingAddress: isSingle ? shippingAddress : { ...shippingAddress, method: splitMethod },
      items: [{ ...unit, quantity: 1 }],
      totalAmount: unit.price + shipping,
      orderId: isSingle ? baseOrderId : `${baseOrderId}-${i + 1}`,
      paymentId,
      paymentStatus: 'pending',
      dispatchDate,
      expectedDeliveryDate
    });
    await newOrder.save();
    savedOrders.push(newOrder);
  }

  return savedOrders;
};

// Create new order
const createOrder = async (req, res) => {
  try {
    const { items, totalAmount, shippingAddress } = req.body;
    const priced = await priceOrder({ items, totalAmount, state: shippingAddress?.state }, findProduct);
    const savedOrders = await saveOrders(priced, req.body);

    res.status(201).json({ 
      success: true, 
      order: savedOrders[0], 
      orders: savedOrders,
      orderIds: savedOrders.map(o => o.orderId)
    });
  } catch (error) {
    sendOrderError(res, error);
  }
};

// Create order and Razorpay intent in one go
const createOrderWithPayment = async (req, res) => {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    
    const { totalAmount, items, shippingAddress } = req.body;
    const priced = await priceOrder({ items, totalAmount, state: shippingAddress?.state }, findProduct);
    
    let razorpayOrderId = null;
    let isTestMode = false;
    
    if (!keyId || !keySecret || keyId === 'rzp_test_demo_key') {
      isTestMode = true;
      razorpayOrderId = 'order_mock_' + Date.now();
    } else {
      const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const rzOrder = await razorpay.orders.create({
        amount: Math.round(priced.total * 100),
        currency: 'INR',
        receipt: 'rcpt_' + Date.now()
      });
      razorpayOrderId = rzOrder.id;
    }
    
    const savedOrders = await saveOrders(priced, req.body, razorpayOrderId);
    
    res.status(201).json({ 
      success: true, 
      order: savedOrders[0], 
      orders: savedOrders,
      orderIds: savedOrders.map(o => o.orderId),
      razorpayOrderId, 
      testMode: isTestMode,
      keyId: isTestMode ? 'rzp_test_demo_key' : keyId
    });
  } catch (error) {
    sendOrderError(res, error);
  }
};

// Track orders by phone (returns matching orders)
const trackOrder = async (req, res) => {
  try {
    const { identifier } = req.params;
    
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Tracking identifier is required' });
    }

    const trimmed = identifier.trim();
    
    // Find all orders by phone number match
    const orders = await Order.find({
      'customerInfo.phone': trimmed
    }).sort({ createdAt: -1 });

    if (orders.length === 0) {
      return res.status(404).json({ success: false, message: 'No orders found' });
    }
    
    res.status(200).json({ success: true, orders, count: orders.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get single order by ID
const getOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);
    
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    
    res.status(200).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get all orders (admin)
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update order status (admin)
const updateOrderStatus = async (req, res) => {
  try {
    const { status, trackingId, courierName, trackingLink } = req.body;
    const updateData = { status };
    if (trackingId !== undefined) updateData.trackingId = trackingId;
    if (courierName !== undefined) updateData.courierName = courierName;
    if (trackingLink !== undefined) updateData.trackingLink = trackingLink;
    
    const order = await Order.findByIdAndUpdate(req.params.id, updateData, { new: true });
    
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    
    res.status(200).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update order details full (admin)
const updateOrderDetailsFull = async (req, res) => {
  try {
    const { customerInfo, shippingAddress, items, totalAmount, paymentStatus, dispatchDate, expectedDeliveryDate } = req.body;
    const updateData = {};
    if (customerInfo) updateData.customerInfo = customerInfo;
    if (shippingAddress) updateData.shippingAddress = shippingAddress;
    if (items) updateData.items = items;
    if (totalAmount !== undefined) updateData.totalAmount = totalAmount;
    if (paymentStatus !== undefined) updateData.paymentStatus = paymentStatus;
    if (dispatchDate !== undefined) updateData.dispatchDate = dispatchDate;
    if (expectedDeliveryDate !== undefined) updateData.expectedDeliveryDate = expectedDeliveryDate;
    
    const order = await Order.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    
    res.status(200).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete order (admin)
const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    res.status(200).json({ success: true, message: 'Order deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Create manual / WhatsApp order (admin)
const createManualOrder = async (req, res) => {
  try {
    const {
      customerInfo,
      shippingAddress,
      items,
      totalAmount,
      paymentStatus = 'paid',
      paymentId,
      dispatchDate,
      expectedDeliveryDate,
      status = 'processing',
      courierName = '',
      trackingId = '',
      trackingLink = '',
      orderSource = 'WhatsApp'
    } = req.body;

    if (!customerInfo || !customerInfo.firstName || !customerInfo.phone) {
      return res.status(400).json({ success: false, message: 'Customer name and phone number are required' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one item is required' });
    }

    // Do not decrease stock for manual / WhatsApp orders

    // Generate base order ID
    const baseOrderId = await generateOrderId(Order);

    const shippingState = shippingAddress ? shippingAddress.state : '';
    const dates = calculateOrderDates(Date.now(), shippingState, items);

    const finalDispatchDate = dispatchDate ? new Date(dispatchDate) : dates.dispatchDate;
    const finalExpectedDeliveryDate = expectedDeliveryDate ? new Date(expectedDeliveryDate) : dates.expectedDeliveryDate;

    // Calculate total amount if not specified
    const calculatedTotal = (totalAmount !== undefined && totalAmount !== null && totalAmount !== '')
      ? Number(totalAmount)
      : items.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0);

    const newOrder = new Order({
      orderId: baseOrderId,
      customerInfo: {
        firstName: customerInfo.firstName,
        lastName: customerInfo.lastName || '',
        email: customerInfo.email || '',
        phone: customerInfo.phone
      },
      shippingAddress: {
        address: shippingAddress?.address || '',
        city: shippingAddress?.city || '',
        state: shippingAddress?.state || '',
        zip: shippingAddress?.zip || '',
        method: shippingAddress?.method || `${orderSource} Shipping`
      },
      items: items.map(item => ({
        productId: item.productId || '',
        name: item.name,
        color: item.color || 'Natural Finish',
        price: Number(item.price || 0),
        quantity: Number(item.quantity || 1)
      })),
      totalAmount: calculatedTotal,
      status,
      trackingId,
      courierName,
      trackingLink,
      paymentId: paymentId || `MANUAL_${(orderSource || 'WHATSAPP').toUpperCase()}_${Date.now()}`,
      paymentStatus,
      dispatchDate: finalDispatchDate,
      expectedDeliveryDate: finalExpectedDeliveryDate
    });

    await newOrder.save();

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order: newOrder
    });
  } catch (error) {
    console.error('Create Manual Order Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createOrder,
  createOrderWithPayment,
  trackOrder,
  getOrder,
  getAllOrders,
  updateOrderStatus,
  updateOrderDetailsFull,
  deleteOrder,
  createManualOrder
};