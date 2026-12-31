import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingCart, Settings,
  LogOut, Filter, FileSpreadsheet, FileText, ArrowUpRight, CheckSquare, Package, Plus, Pencil, Trash2, X,
  MessageSquare, Calendar
} from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import fitzLogo from '../../assets/fitz1.webp';
import { resolveProductImage } from '../../utils/productUtils';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // New Manual / WhatsApp Order State
  const [showCreateOrderModal, setShowCreateOrderModal] = useState(false);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [createOrderForm, setCreateOrderForm] = useState({
    orderSource: 'WhatsApp',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    doorNo: '',
    streetName: '',
    area: '',
    landmark: '',
    city: '',
    state: 'Tamil Nadu',
    zip: '',
    shippingMethod: 'Free Shipping',
    shippingCost: '0',
    totalAmount: '',
    paymentStatus: 'paid',
    paymentMethod: 'WhatsApp UPI',
    status: 'processing',
    dispatchDate: '',
    expectedDeliveryDate: '',
    courierName: 'Indian Post',
    trackingId: '',
    items: [
      {
        productId: '',
        name: 'Pro Series Regular Parallettes',
        color: 'Natural Finish',
        price: '2499',
        quantity: 1
      }
    ]
  });

  // New Order Edit State
  const [showOrderEditModal, setShowOrderEditModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [orderEditForm, setOrderEditForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    doorNo: '',
    streetName: '',
    area: '',
    landmark: '',
    city: '',
    state: '',
    zip: '',
    paymentStatus: 'pending',
    items: [],
    dispatchDate: '',
    expectedDeliveryDate: ''
  });

  // Filters
  const [filterProduct, setFilterProduct] = useState('All');
  const [filterVariant, setFilterVariant] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [exactDate, setExactDate] = useState('');
  const [filterDispatchDate, setFilterDispatchDate] = useState('');

  // Bulk Selection
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('');

  // Tracking Modal State
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [trackingInputId, setTrackingInputId] = useState('');
  const [downloadFormat, setDownloadFormat] = useState('indian');
  const [courierNameInput, setCourierNameInput] = useState('Indian Post');

  // Product Form State
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    size: 'regular',
    material: '',
    image: '',
    hoverImage: '',
    imagesText: '',
    badge: '',
    stock: '50',
    colors: [
      { id: 'natural', name: 'Natural Finish', hex: '#D7CCC8', priceOffset: 0, image: '', hoverImage: '' }
    ]
  });

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      navigate('/admin');
      return;
    }
    fetchOrders();
    fetchProducts();
  }, [navigate]);

  const fetchOrders = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem('adminToken');
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/admin/orders`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        withCredentials: true
      });
      if (res.data.success) {
        setOrders(res.data.orders);
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
      if (error.response?.status === 401) {
        localStorage.removeItem('adminToken');
        navigate('/admin');
      } else {
        toast.error('Failed to fetch orders. Ensure backend is running.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/products`);
      if (res.data.success) {
        setProducts(res.data.products);
      }
    } catch (error) {
      console.error('Failed to fetch products:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    navigate('/admin');
  };

  // Product CRUD
  const openProductModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setProductForm({
        name: product.name || '',
        description: product.description || '',
        price: product.basePrice?.toString() || '',
        size: product.size || 'regular',
        material: product.material || '',
        image: product.image || product.colors?.[0]?.image || '',
        hoverImage: product.hoverImage || product.colors?.[0]?.hoverImage || '',
        imagesText: Array.isArray(product.images) ? product.images.join('\n') : '',
        badge: product.badge || '',
        stock: product.stock?.toString() || '50',
        colors: product.colors && product.colors.length > 0
          ? product.colors.map(c => ({
              id: c.id || '',
              name: c.name || '',
              hex: c.hex || '#C68642',
              priceOffset: c.priceOffset ?? 0,
              stock: c.stock !== undefined ? c.stock : Math.round((Number(product.stock) || 0) / product.colors.length),
              image: c.image || '',
              hoverImage: c.hoverImage || ''
            }))
          : [{ id: 'natural', name: 'Natural Finish', hex: '#D7CCC8', priceOffset: 0, stock: Number(product.stock) || 50, image: '', hoverImage: '' }]
      });
    } else {
      setEditingProduct(null);
      setProductForm({
        name: '',
        description: '',
        price: '',
        size: 'regular',
        material: '',
        image: '',
        hoverImage: '',
        imagesText: '',
        badge: '',
        stock: '50',
        colors: [
          { id: 'natural', name: 'Natural Finish', hex: '#D7CCC8', priceOffset: 0, stock: 50, image: '', hoverImage: '' }
        ]
      });
    }
    setShowProductModal(true);
  };

  const handleColorChange = (index, field, value) => {
    const updatedColors = productForm.colors.map((c, idx) => {
      if (idx !== index) return c;
      const next = { ...c, [field]: field === 'priceOffset' ? (parseFloat(value) || 0) : value };
      if (field === 'name' && !editingProduct) {
        next.id = value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-') || `color-${idx + 1}`;
      }
      return next;
    });
    setProductForm({ ...productForm, colors: updatedColors });
  };

  const addColorOption = () => {
    setProductForm({
      ...productForm,
      colors: [
        ...productForm.colors,
        { id: `finish-${productForm.colors.length + 1}`, name: 'New Finish', hex: '#1C1C1C', priceOffset: 0, stock: 25, image: '', hoverImage: '' }
      ]
    });
  };

  const removeColorOption = (index) => {
    if (productForm.colors.length <= 1) return;
    setProductForm({
      ...productForm,
      colors: productForm.colors.filter((_, idx) => idx !== index)
    });
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('adminToken');
      const parsedImages = productForm.imagesText
        .split(/[\n,]+/)
        .map(s => s.trim())
        .filter(Boolean);

      const primaryImage = productForm.image.trim() || parsedImages[0] || productForm.colors[0]?.image || '';
      const primaryHover = productForm.hoverImage.trim() || parsedImages[1] || productForm.colors[0]?.hoverImage || primaryImage;
      const finalImages = parsedImages.length > 0 ? parsedImages : [primaryImage, primaryHover].filter(Boolean);

      const sanitizedColors = productForm.colors.map((c, idx) => ({
        id: c.id?.trim() || c.name?.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-') || `finish-${idx + 1}`,
        name: c.name?.trim() || 'Standard',
        hex: c.hex || '#C68642',
        priceOffset: Number(c.priceOffset) || 0,
        stock: c.stock !== undefined ? Math.max(0, parseInt(c.stock, 10) || 0) : Math.round((parseInt(productForm.stock, 10) || 0) / (productForm.colors.length || 1)),
        image: c.image?.trim() || primaryImage,
        hoverImage: c.hoverImage?.trim() || primaryHover
      }));

      const computedTotalStock = sanitizedColors.reduce((sum, c) => sum + (c.stock || 0), 0);

      const productData = {
        name: productForm.name,
        description: productForm.description,
        size: productForm.size,
        material: productForm.material,
        badge: productForm.badge,
        image: primaryImage,
        hoverImage: primaryHover,
        images: [...new Set(finalImages)],
        colors: sanitizedColors,
        basePrice: parseFloat(productForm.price),
        stock: computedTotalStock
      };

      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      if (editingProduct) {
        await axios.put(`${import.meta.env.VITE_API_URL}/products/${editingProduct._id}`, productData, { headers, withCredentials: true });
        toast.success('Product updated successfully');
      } else {
        await axios.post(`${import.meta.env.VITE_API_URL}/products`, productData, { headers, withCredentials: true });
        toast.success('Product created successfully');
      }

      setShowProductModal(false);
      fetchProducts();
    } catch (error) {
      toast.error('Failed to save product');
    }
  };

  const deleteProduct = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      const token = localStorage.getItem('adminToken');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.delete(`${import.meta.env.VITE_API_URL}/products/${id}`, { headers, withCredentials: true });
      toast.success('Product deleted successfully');
      fetchProducts();
    } catch (error) {
      toast.error('Failed to delete product');
    }
  };

  const updateOrderDetails = async (id, details) => {
    try {
      const token = localStorage.getItem('adminToken');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.put(`${import.meta.env.VITE_API_URL}/admin/orders/${id}/status`, details, { headers, withCredentials: true });
      setOrders(orders.map(o => o._id === id ? res.data.order : o));
      toast.success(`Order updated successfully`);
    } catch (error) {
      toast.error('Failed to update order details');
    }
  };

  const handleDeleteOrder = async (id) => {
    if (!window.confirm('Are you sure you want to delete this order? This action cannot be undone.')) return;
    try {
      const token = localStorage.getItem('adminToken');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.delete(`${import.meta.env.VITE_API_URL}/admin/orders/${id}`, { headers, withCredentials: true });
      setOrders(orders.filter(o => o._id !== id));
      setSelectedOrders(selectedOrders.filter(orderId => orderId !== id));
      toast.success('Order deleted successfully');
    } catch (error) {
      toast.error('Failed to delete order');
    }
  };

  const sumItems = (items) => (items || []).reduce((sum, item) => sum + (item.price * item.quantity), 0);
  // Shipping is only stored inside totalAmount, so carry it over when items are edited
  const editedOrderShipping = editingOrder ? Math.max(0, (editingOrder.totalAmount || 0) - sumItems(editingOrder.items)) : 0;

  const saveOrderEdit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('adminToken');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      const door = orderEditForm.doorNo ? orderEditForm.doorNo.trim() : '';
      const street = orderEditForm.streetName ? orderEditForm.streetName.trim() : '';
      const area = orderEditForm.area ? orderEditForm.area.trim() : '';
      const landmark = orderEditForm.landmark ? orderEditForm.landmark.trim() : '';
      
      let fullAddress = `${door}, ${street}, ${area}`;
      if (landmark) {
        fullAddress += `, ${landmark}`;
      }

      const updatedPayload = {
        customerInfo: {
          firstName: orderEditForm.firstName,
          lastName: orderEditForm.lastName,
          email: orderEditForm.email,
          phone: orderEditForm.phone
        },
        shippingAddress: {
          address: fullAddress,
          city: orderEditForm.city,
          state: orderEditForm.state,
          zip: orderEditForm.zip,
          method: editingOrder.shippingAddress?.method || 'Free Shipping'
        },
        items: orderEditForm.items,
        totalAmount: sumItems(orderEditForm.items) + editedOrderShipping,
        paymentStatus: orderEditForm.paymentStatus,
        dispatchDate: orderEditForm.dispatchDate ? new Date(orderEditForm.dispatchDate) : undefined,
        expectedDeliveryDate: orderEditForm.expectedDeliveryDate ? new Date(orderEditForm.expectedDeliveryDate) : undefined
      };

      const res = await axios.put(`${import.meta.env.VITE_API_URL}/admin/orders/${editingOrder._id}`, updatedPayload, { headers, withCredentials: true });
      if (res.data.success) {
        toast.success('Order details updated successfully');
        setOrders(orders.map(o => o._id === editingOrder._id ? res.data.order : o));
        setShowOrderEditModal(false);
      }
    } catch (error) {
      toast.error('Failed to update order details');
      console.error(error);
    }
  };

  // Helper to calculate dispatch and delivery dates
  const calculateDefaultDates = (stateName, currentItems = []) => {
    const today = new Date();
    const hasColoured = currentItems.some(item => {
      const name = (item.name || '').toLowerCase();
      return name.includes('coloured') || name.includes('colored');
    });
    const dispatchDays = hasColoured ? 7 : 4;
    const dispD = new Date(today.getTime() + dispatchDays * 24 * 60 * 60 * 1000);

    const normalizedState = (stateName || '').toLowerCase().trim();
    const isTN = normalizedState === 'tamil nadu' || normalizedState === 'tamilnadu' || normalizedState === 'tn';
    const deliveryDays = (isTN ? 8 : 10) + (dispatchDays - 4);
    const delvD = new Date(today.getTime() + deliveryDays * 24 * 60 * 60 * 1000);

    const toInputFormat = (d) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    return {
      dispatchDate: toInputFormat(dispD),
      expectedDeliveryDate: toInputFormat(delvD)
    };
  };

  const openCreateOrderModal = () => {
    const defaultProduct = products[0] || null;
    const firstColor = defaultProduct?.colors?.[0];
    const initialItems = [
      {
        productId: defaultProduct?._id || '',
        name: defaultProduct?.name || 'Pro Series Regular Parallettes',
        color: firstColor?.name || 'Natural Finish',
        price: defaultProduct ? String((defaultProduct.basePrice || 2499) + (firstColor?.priceOffset || 0)) : '2499',
        quantity: 1
      }
    ];
    const dates = calculateDefaultDates('Tamil Nadu', initialItems);

    setCreateOrderForm({
      orderSource: 'WhatsApp',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      doorNo: '',
      streetName: '',
      area: '',
      landmark: '',
      city: '',
      state: 'Tamil Nadu',
      zip: '',
      shippingMethod: 'Free Shipping',
      shippingCost: '0',
      totalAmount: initialItems[0].price,
      paymentStatus: 'paid',
      paymentMethod: 'WhatsApp UPI',
      status: 'processing',
      dispatchDate: dates.dispatchDate,
      expectedDeliveryDate: dates.expectedDeliveryDate,
      courierName: 'Indian Post',
      trackingId: '',
      items: initialItems
    });
    setShowCreateOrderModal(true);
  };

  const handleCreateOrderStateChange = (newState) => {
    const dates = calculateDefaultDates(newState, createOrderForm.items);
    setCreateOrderForm({
      ...createOrderForm,
      state: newState,
      dispatchDate: dates.dispatchDate,
      expectedDeliveryDate: dates.expectedDeliveryDate
    });
  };

  const handleProductSelectionChange = (index, prodId) => {
    const updatedItems = [...createOrderForm.items];
    if (prodId === 'custom') {
      updatedItems[index] = {
        productId: '',
        name: 'Custom Product',
        color: 'Natural Finish',
        price: '2499',
        quantity: updatedItems[index].quantity || 1
      };
    } else {
      const prod = products.find(p => p._id === prodId);
      if (prod) {
        const firstColor = prod.colors?.[0];
        updatedItems[index] = {
          productId: prod._id,
          name: prod.name,
          color: firstColor?.name || 'Natural Finish',
          price: String((prod.basePrice || 2499) + (firstColor?.priceOffset || 0)),
          quantity: updatedItems[index].quantity || 1
        };
      }
    }
    const subtotal = updatedItems.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0);
    const total = subtotal + Number(createOrderForm.shippingCost || 0);

    const dates = calculateDefaultDates(createOrderForm.state, updatedItems);
    setCreateOrderForm({
      ...createOrderForm,
      items: updatedItems,
      totalAmount: String(total),
      dispatchDate: dates.dispatchDate,
      expectedDeliveryDate: dates.expectedDeliveryDate
    });
  };

  const handleCreateOrderItemChange = (index, field, value) => {
    const updatedItems = [...createOrderForm.items];
    updatedItems[index][field] = value;
    if (field === 'color' && updatedItems[index].productId) {
      const prod = products.find(p => p._id === updatedItems[index].productId);
      const colorObj = prod?.colors?.find(c => c.name === value);
      if (prod && colorObj) {
        updatedItems[index].price = String((prod.basePrice || 0) + (colorObj.priceOffset || 0));
      }
    }
    const subtotal = updatedItems.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0);
    const total = subtotal + Number(createOrderForm.shippingCost || 0);

    const dates = field === 'name' ? calculateDefaultDates(createOrderForm.state, updatedItems) : null;

    setCreateOrderForm({
      ...createOrderForm,
      items: updatedItems,
      totalAmount: String(total),
      ...(dates ? { dispatchDate: dates.dispatchDate, expectedDeliveryDate: dates.expectedDeliveryDate } : {})
    });
  };

  const addCreateOrderItem = () => {
    const defaultProduct = products[0] || null;
    const firstColor = defaultProduct?.colors?.[0];
    const newItem = {
      productId: defaultProduct?._id || '',
      name: defaultProduct?.name || 'Pro Series Regular Parallettes',
      color: firstColor?.name || 'Natural Finish',
      price: defaultProduct ? String((defaultProduct.basePrice || 2499) + (firstColor?.priceOffset || 0)) : '2499',
      quantity: 1
    };
    const updatedItems = [...createOrderForm.items, newItem];
    const subtotal = updatedItems.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0);
    const total = subtotal + Number(createOrderForm.shippingCost || 0);

    setCreateOrderForm({
      ...createOrderForm,
      items: updatedItems,
      totalAmount: String(total)
    });
  };

  const removeCreateOrderItem = (index) => {
    if (createOrderForm.items.length <= 1) return toast.error('Order must have at least one item');
    const updatedItems = createOrderForm.items.filter((_, i) => i !== index);
    const subtotal = updatedItems.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0);
    const total = subtotal + Number(createOrderForm.shippingCost || 0);

    setCreateOrderForm({
      ...createOrderForm,
      items: updatedItems,
      totalAmount: String(total)
    });
  };

  const handleCreateOrderSubmit = async (e) => {
    e.preventDefault();
    if (!createOrderForm.firstName || !createOrderForm.phone) {
      return toast.error('Please enter customer first name and phone number');
    }
    if (!createOrderForm.items || createOrderForm.items.length === 0) {
      return toast.error('Please add at least one product item');
    }

    try {
      setIsCreatingOrder(true);
      const token = localStorage.getItem('adminToken');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const door = createOrderForm.doorNo ? createOrderForm.doorNo.trim() : '';
      const street = createOrderForm.streetName ? createOrderForm.streetName.trim() : '';
      const area = createOrderForm.area ? createOrderForm.area.trim() : '';
      const landmark = createOrderForm.landmark ? createOrderForm.landmark.trim() : '';

      let fullAddress = [door, street, area].filter(Boolean).join(', ');
      if (landmark) fullAddress += `, Near ${landmark}`;

      const subtotal = createOrderForm.items.reduce((sum, item) => sum + (Number(item.price) * Number(item.quantity)), 0);
      const totalAmount = createOrderForm.totalAmount ? Number(createOrderForm.totalAmount) : subtotal + Number(createOrderForm.shippingCost || 0);

      const payload = {
        orderSource: createOrderForm.orderSource,
        customerInfo: {
          firstName: createOrderForm.firstName.trim(),
          lastName: createOrderForm.lastName?.trim() || '',
          email: createOrderForm.email?.trim() || '',
          phone: createOrderForm.phone.trim()
        },
        shippingAddress: {
          address: fullAddress,
          city: createOrderForm.city?.trim() || '',
          state: createOrderForm.state?.trim() || '',
          zip: createOrderForm.zip?.trim() || '',
          method: `${createOrderForm.orderSource} (${createOrderForm.shippingMethod || 'Free Shipping'})`
        },
        items: createOrderForm.items.map(i => ({
          productId: i.productId || undefined,
          name: i.name,
          color: i.color,
          price: Number(i.price),
          quantity: Number(i.quantity)
        })),
        totalAmount,
        status: createOrderForm.status,
        paymentStatus: createOrderForm.paymentStatus,
        paymentId: `MANUAL_${createOrderForm.orderSource.toUpperCase()}_${createOrderForm.paymentMethod.replace(/\s+/g, '_')}`,
        dispatchDate: createOrderForm.dispatchDate ? new Date(createOrderForm.dispatchDate) : undefined,
        expectedDeliveryDate: createOrderForm.expectedDeliveryDate ? new Date(createOrderForm.expectedDeliveryDate) : undefined,
        courierName: createOrderForm.courierName,
        trackingId: createOrderForm.trackingId
      };

      const res = await axios.post(`${import.meta.env.VITE_API_URL}/admin/orders`, payload, {
        headers,
        withCredentials: true
      });

      if (res.data.success) {
        toast.success(`Order ${res.data.order.orderId} created successfully!`);
        setOrders([res.data.order, ...orders]);
        setShowCreateOrderModal(false);
      }
    } catch (error) {
      console.error('Failed to create manual order:', error);
      toast.error(error.response?.data?.message || 'Failed to create order');
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const handleBulkDelete = async () => {
    const ordersToDelete = orders.filter(o => selectedOrders.includes(o._id) && filteredOrders.some(f => f._id === o._id));
    if (ordersToDelete.length === 0) return toast.error('No filtered orders selected');
    if (!window.confirm(`Are you sure you want to delete ${ordersToDelete.length} selected orders? This action cannot be undone.`)) return;

    try {
      const token = localStorage.getItem('adminToken');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      await Promise.all(ordersToDelete.map(o =>
        axios.delete(`${import.meta.env.VITE_API_URL}/admin/orders/${o._id}`, { headers, withCredentials: true })
      ));

      const deletedIds = ordersToDelete.map(o => o._id);
      setOrders(orders.filter(o => !deletedIds.includes(o._id)));
      setSelectedOrders([]);
      toast.success(`Successfully deleted ${ordersToDelete.length} orders`);
    } catch (error) {
      toast.error('Bulk deletion failed');
    }
  };

  const handleBulkUpdate = async () => {
    if (selectedOrders.length === 0) return toast.error('No orders selected');
    if (!bulkStatus) return toast.error('Select a status for bulk update');

    try {
      const token = localStorage.getItem('adminToken');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      // Update only selected orders that match the filter
      const ordersToUpdate = orders.filter(o => selectedOrders.includes(o._id) && filteredOrders.some(f => f._id === o._id));

      if (ordersToUpdate.length === 0) {
        toast.error('No filtered orders selected');
        return;
      }

      await Promise.all(ordersToUpdate.map(o =>
        axios.put(`${import.meta.env.VITE_API_URL}/admin/orders/${o._id}/status`, { status: bulkStatus }, { headers, withCredentials: true })
      ));

      setOrders(orders.map(o => selectedOrders.includes(o._id) ? { ...o, status: bulkStatus } : o));
      setSelectedOrders([]);
      setBulkStatus('');
      toast.success(`Successfully updated ${ordersToUpdate.length} orders`);
    } catch (error) {
      toast.error('Bulk update failed');
    }
  };

  const toggleSelectOrder = (id) => {
    if (selectedOrders.includes(id)) {
      setSelectedOrders(selectedOrders.filter(orderId => orderId !== id));
    } else {
      setSelectedOrders([...selectedOrders, id]);
    }
  };

  const handleDownloadExcel = () => {
    // Filter to include only paid/completed orders
    const paidFilteredOrders = filteredOrders.filter(
      order => order.paymentStatus === 'paid' || order.paymentStatus === 'completed'
    );

    if (paidFilteredOrders.length === 0) {
      toast.error('No paid orders to export');
      return;
    }

    // Create CSV content
    const headers = ['Order ID', 'Date', 'Customer Name', 'Phone', 'Items', 'Total', 'Status'];
    const rows = paidFilteredOrders.map(order => [
      order.orderId,
      new Date(order.createdAt).toLocaleDateString(),
      `${order.customerInfo?.firstName || ''} ${order.customerInfo?.lastName || ''}`,
      order.customerInfo?.phone || '',
      order.items.map(i => `${i.name} (${i.color}) x${i.quantity}`).join('; '),
      order.totalAmount,
      order.status
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${paidFilteredOrders.length} paid orders`);
  };

  // ── Load logo as base64 for jsPDF ──────────────────────────────────────────
  const loadLogoBase64 = (src) =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        resolve(c.toDataURL('image/png'));
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });

  const drawShippingLabel = (doc, order, logoBase64, isFirstPage) => {
    if (!isFirstPage) doc.addPage();

    // Set standard font - The entire label uses bold text
    doc.setFont('Helvetica', 'bold');

    // --- TOP LEFT ---
    doc.setFontSize(11);
    doc.text('BOOKED UNDER BNPL ADVANCE FACILITY', 10, 15);
    let textWidth = doc.getTextWidth('BOOKED UNDER BNPL ADVANCE FACILITY');
    doc.setLineWidth(0.5);
    doc.line(10, 16, 10 + textWidth, 16);

    doc.text('TTN-628001/BNPL-ADV/TTN/TTN0050', 10, 21);
    textWidth = doc.getTextWidth('TTN-628001/BNPL-ADV/TTN/TTN0050');
    doc.line(10, 22, 10 + textWidth, 22);

    // --- MIDDLE LEFT ---
    doc.setFontSize(12);
    doc.text('BILLER ID: 1988872960', 11, 40);

    // --- BOTTOM LEFT ---
    doc.setFontSize(12);
    doc.text('FROM:', 10, 80);
    doc.text('Fitz1 Tuticorin', 23, 86);
    doc.text('Tamilnadu-628002,', 23, 92);
    doc.text('Mob : 8072210156', 23, 98);

    // --- RIGHT SIDE ---
    doc.setFontSize(12);
    doc.text('BUSINESS PARCEL', 100, 35);

    // TO Section
    doc.text('TO:', 65, 47);

    // Customer Info Block
    let currentY = 47;
    const rightX = 73;
    doc.setFontSize(12);

    const customerName = `${order.customerInfo?.firstName || ''} ${order.customerInfo?.lastName || ''}`.trim();
    doc.text(customerName, rightX, currentY);
    currentY += 5;

    const addr = order.shippingAddress?.address || '';
    if (addr) {
      const addrLines = doc.splitTextToSize(`Door no - ${addr}`, 50);
      doc.text(addrLines, rightX, currentY);
      currentY += addrLines.length * 5;
    }

    const city = order.shippingAddress?.city || '';
    const zip = order.shippingAddress?.zip || '';
    if (city || zip) {
      doc.text(`${city} - ${zip}`, rightX, currentY);
      currentY += 5;
    }

    const phone = order.customerInfo?.phone || '';
    if (phone) {
      doc.text(`Ph number- ${phone}`, rightX, currentY);
      currentY += 5;
    }

    // Items ordered
    const orderStr = order.items.map(i => `${i.name} (${i.color || 'Standard'})`).join(', ');
    const orderLines = doc.splitTextToSize(`Order - ${orderStr}`, 50);
    doc.text(orderLines, rightX, currentY);
    currentY += orderLines.length * 5;

    // --- BOTTOM RIGHT (LOGO) ---
    if (logoBase64) {
      try {
        // Place logo at the bottom right, with even more padding from text
        doc.addImage(logoBase64, 'PNG', 130, 88, 14, 8.5);
      } catch (e) {
        console.error('Logo error', e);
      }
    }
  };

  const drawSTCourierLabel = (doc, order, logoBase64, isFirstPage) => {
    if (!isFirstPage) doc.addPage();

    // Border around the whole page margin
    doc.setDrawColor(0);
    doc.setLineWidth(0.8);
    doc.rect(5, 5, 138, 95);

    // Split lines
    // Vertical line down the middle of upper section
    doc.line(74, 5, 74, 60);
    // Horizontal line for return address split
    doc.line(5, 38, 74, 38);
    // Horizontal line separating upper section and product details
    doc.line(5, 60, 143, 60);
    // Horizontal line separating product details and note
    doc.line(5, 87, 143, 87);

    // --- Delivery Address Section ---
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Delivery Address:', 8, 10);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    let deliveryY = 14.5;
    const customerName = `${order.customerInfo?.firstName || ''} ${order.customerInfo?.lastName || ''}`.trim();
    doc.text(customerName, 8, deliveryY);
    deliveryY += 3.8;

    const addr = order.shippingAddress?.address || '';
    if (addr) {
      const addrLines = doc.splitTextToSize(addr, 62);
      const linesToPrint = addrLines.slice(0, 3);
      linesToPrint.forEach(line => {
        doc.text(line, 8, deliveryY);
        deliveryY += 3.8;
      });
    }

    const city = order.shippingAddress?.city || '';
    const state = order.shippingAddress?.state || '';
    const zip = order.shippingAddress?.zip || '';
    let locStr = '';
    if (city) locStr += city;
    if (state) locStr += (locStr ? `, ${state}` : state);
    if (zip) locStr += (locStr ? ` - ${zip}` : zip);
    
    if (locStr) {
      const locLines = doc.splitTextToSize(locStr, 62);
      locLines.slice(0, 1).forEach(line => {
        doc.text(line, 8, deliveryY);
        deliveryY += 3.8;
      });
    }

    const phone = order.customerInfo?.phone || '';
    if (phone) {
      doc.text(`Ph No- ${phone}`, 8, 36);
    }

    // --- Return Address Section ---
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('If undelivered, return to:', 8, 41.5);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Fitz1,', 8, 45);
    doc.text('5/1293 Thai nagar,', 8, 48.5);
    doc.text('Mapillaiyurani, Tuticorin.', 8, 52);
    doc.text('628002.', 8, 55.5);
    doc.text('Ph No:. 8072210156', 8, 59);

    // --- Logo Area (Right Side) ---
    if (logoBase64) {
      try {
        // Centered inside x=74..143 (width 69) and y=5..60 (height 55)
        doc.addImage(logoBase64, 'PNG', 83.5, 17.5, 50, 30);
      } catch (e) {
        console.error('Logo error', e);
      }
    }

    // --- Product Details Section ---
    const firstItem = order.items?.[0] || { name: 'Parallettes', color: 'Natural', quantity: 1 };
    const isShena = (firstItem.name || '').toLowerCase().includes('shena') || (firstItem.name || '').toLowerCase().includes('pushup board');
    const prodName = isShena ? 'Shena Board' : 'Parallettes';
    const prodSize = isShena ? '-' : (firstItem.name.toLowerCase().includes('mini') ? 'Mini' : 'Regular');
    const prodQty = firstItem.quantity || 1;
    const prodColor = firstItem.color || 'Natural';
    const priceStr = `Rs. ${order.totalAmount}/-`;

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Product Details: -', 8, 65);

    // Table Headers
    doc.text('Product', 28, 71, { align: 'center' });
    doc.text('Size', 55, 71, { align: 'center' });
    doc.text('Qty', 78, 71, { align: 'center' });
    doc.text('Color', 100, 71, { align: 'center' });
    doc.text('Prepaid', 125, 71, { align: 'center' });

    // Table Values
    doc.setFont('Helvetica', 'normal');
    doc.text(prodName, 28, 79, { align: 'center' });
    doc.text(prodSize, 55, 79, { align: 'center' });
    doc.text(String(prodQty), 78, 79, { align: 'center' });
    doc.text(prodColor, 100, 79, { align: 'center' });
    doc.text(priceStr, 125, 79, { align: 'center' });

    // --- Bottom Note Section ---
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('Note: Please handle with care.', 8, 93);
  };

  const handleDownloadPDF = async (orderId) => {
    const order = orders.find(o => o.orderId === orderId);
    if (!order) {
      toast.error('Order not found');
      return;
    }

    if (order.paymentStatus !== 'paid' && order.paymentStatus !== 'completed') {
      toast.error('Invoices can only be downloaded for paid orders');
      return;
    }

    const toastId = toast.loading('Generating PDF...');
    try {
      const logoBase64 = await loadLogoBase64(fitzLogo);
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a6' });
      if (downloadFormat === 'st') {
        drawSTCourierLabel(doc, order, logoBase64, true);
      } else {
        drawShippingLabel(doc, order, logoBase64, true);
      }
      doc.save(`Invoice_${order.orderId}.pdf`);
      toast.success(`Downloaded invoice for ${orderId}`, { id: toastId });
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate PDF', { id: toastId });
    }
  };

  const handleBulkDownload = async () => {
    let targetOrders = [];
    if (selectedOrders.length > 0) {
      targetOrders = orders.filter(o => selectedOrders.includes(o._id));
    } else if (filteredOrders.length > 0) {
      targetOrders = filteredOrders;
    } else {
      toast.error('No orders to download');
      return;
    }

    // Filter targetOrders to only include paid/completed orders
    const paidTargetOrders = targetOrders.filter(
      o => o.paymentStatus === 'paid' || o.paymentStatus === 'completed'
    );

    if (paidTargetOrders.length === 0) {
      toast.error('No paid orders found to download');
      return;
    }

    const toastId = toast.loading(`Generating ${paidTargetOrders.length} PDFs...`);
    try {
      const logoBase64 = await loadLogoBase64(fitzLogo);
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a6' });
      for (let i = 0; i < paidTargetOrders.length; i++) {
        if (downloadFormat === 'st') {
          drawSTCourierLabel(doc, paidTargetOrders[i], logoBase64, i === 0);
        } else {
          drawShippingLabel(doc, paidTargetOrders[i], logoBase64, i === 0);
        }
      }
      doc.save(`Bulk_Invoices_${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success(`Downloaded ${paidTargetOrders.length} invoices`, { id: toastId });
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate bulk PDFs', { id: toastId });
    }
  };




  // Build dynamic product + color combinations from fetched products
  const variantFilterOptions = products.length > 0
    ? products.flatMap((p) => {
        const cols = Array.isArray(p.colors) && p.colors.length > 0 ? p.colors : [{ id: '', name: '' }];
        return cols.map((c) => ({
          value: `${p._id}::${c.name || c.id || ''}`,
          label: c.name ? `${p.name} - ${c.name}` : p.name,
          productId: p._id,
          productName: p.name || '',
          colorName: c.name || '',
          colorId: c.id || '',
        }));
      })
    : [
        { value: 'mini-black', label: 'Mini Black', productName: 'Mini', colorName: 'Shadow Black', colorId: 'black' },
        { value: 'mini-natural', label: 'Mini Natural', productName: 'Mini', colorName: 'Natural Finish', colorId: 'natural' },
        { value: 'regular-black', label: 'Regular Black', productName: 'Regular', colorName: 'Shadow Black', colorId: 'black' },
        { value: 'regular-natural', label: 'Regular Natural', productName: 'Regular', colorName: 'Natural Finish', colorId: 'natural' },
      ];

  const matchesProductItem = (item, productId, productName) => {
    if (productId && item.productId && item.productId === productId) return true;
    const itemName = (item.name || '').trim().toLowerCase();
    const targetName = (productName || '').trim().toLowerCase();
    if (!itemName || !targetName) return false;
    return itemName.includes(targetName) || targetName.includes(itemName);
  };

  // Filter Logic
  const filteredOrders = orders.filter(o => {
    const selectedProdObj = filterProduct === 'All'
      ? null
      : products.find(p => (p.name || '').toLowerCase() === filterProduct.toLowerCase());

    const productMatch = filterProduct === 'All' || o.items.some(i =>
      matchesProductItem(i, selectedProdObj?._id, filterProduct)
    );

    // Variant / Color match
    let variantMatch = true;
    if (filterVariant !== 'All') {
      const selectedOpt = variantFilterOptions.find(opt => opt.value === filterVariant);
      variantMatch = o.items.some(item => {
        const name = (item.name || '').toLowerCase();
        const color = (item.color || '').toLowerCase();

        if (selectedOpt) {
          const prodOk = matchesProductItem(item, selectedOpt.productId, selectedOpt.productName);
          if (!prodOk) return false;
          if (!selectedOpt.colorName) return true;
          const targetColor = selectedOpt.colorName.toLowerCase();
          const targetColorId = (selectedOpt.colorId || '').toLowerCase();
          if (color === targetColor || (targetColorId && color === targetColorId)) return true;
          if (targetColor.includes('natural') && color.includes('natural')) return true;
          if (targetColor.includes('black') && color.includes('black')) return true;
          return color.includes(targetColor);
        }

        if (filterVariant === 'mini-black') {
          return name.includes('mini') && (color.includes('black') || color.includes('shadow black'));
        }
        if (filterVariant === 'mini-natural') {
          return name.includes('mini') && (color.includes('natural') || color.includes('natural finish'));
        }
        if (filterVariant === 'regular-black') {
          return name.includes('regular') && (color.includes('black') || color.includes('shadow black'));
        }
        if (filterVariant === 'regular-natural') {
          return name.includes('regular') && (color.includes('natural') || color.includes('natural finish'));
        }
        return false;
      });
    }

    const orderDate = new Date(o.createdAt).setHours(0, 0, 0, 0);

    if (exactDate) {
      const exactD = new Date(exactDate).setHours(0, 0, 0, 0);
      if (orderDate !== exactD) return false;
    } else {
      const fromD = fromDate ? new Date(fromDate).setHours(0, 0, 0, 0) : null;
      const toD = toDate ? new Date(toDate).setHours(0, 0, 0, 0) : null;
      if (fromD && orderDate < fromD) return false;
      if (toD && orderDate > toD) return false;
    }

    // Dispatch date filter
    if (filterDispatchDate) {
      if (!o.dispatchDate) return false;
      const d = new Date(o.dispatchDate);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dStr = `${y}-${m}-${day}`;
      if (dStr !== filterDispatchDate) return false;
    }

    return productMatch && variantMatch;
  });

  const selectAllFiltered = () => {
    if (selectedOrders.length === filteredOrders.length && filteredOrders.length > 0) {
      setSelectedOrders([]);
    } else {
      setSelectedOrders(filteredOrders.map(o => o._id));
    }
  };

  // Group orders by base order ID to avoid duplicate calculations in stats cards
  const getBaseOrderId = (orderId) => {
    if (!orderId) return '';
    const parts = orderId.split('-');
    return parts.length > 3 ? parts.slice(0, 3).join('-') : orderId;
  };

  const orderGroups = orders.reduce((groups, order) => {
    const baseId = getBaseOrderId(order.orderId);
    if (!groups[baseId]) {
      groups[baseId] = [];
    }
    groups[baseId].push(order);
    return groups;
  }, {});

  const totalOrdersCount = Object.keys(orderGroups).length;

  const totalRevenue = Object.values(orderGroups).reduce((sum, group) => {
    const isPaid = group.some(o => o.paymentStatus === 'paid' || o.paymentStatus === 'completed');
    if (isPaid) {
      return sum + group.reduce((acc, curr) => acc + curr.totalAmount, 0);
    }
    return sum;
  }, 0);

  const pendingOrdersCount = Object.values(orderGroups).filter(group => {
    return group.some(o => o.status === 'processing' || o.status === 'packing');
  }).length;

  const getStatusColor = (status) => {
    switch (status) {
      case 'processing': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'packing': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'shipping': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'delivered': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="bg-secondary-white min-h-screen flex flex-col lg:flex-row pt-20">

      {/* MOBILE TAB BAR */}
      <div className="lg:hidden w-full bg-white border-b border-black/5 px-4 py-3 flex overflow-x-auto gap-2 sticky top-20 z-20 shadow-sm">
        {[
          { name: 'Dashboard', icon: LayoutDashboard, tab: 'dashboard' },
          { name: 'Orders', icon: ShoppingCart, tab: 'orders' },
          { name: 'Products', icon: Package, tab: 'products' },
          { name: 'Settings', icon: Settings, tab: 'settings' },
        ].map((item, i) => (
          <button
            key={i}
            onClick={() => setActiveTab(item.tab)}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-widest whitespace-nowrap transition-colors rounded
              ${activeTab === item.tab ? 'bg-primary-text text-white' : 'bg-secondary-white text-secondary-text hover:bg-black/5 hover:text-primary-text'}`}
          >
            <item.icon size={16} /> {item.name}
          </button>
        ))}
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-widest whitespace-nowrap bg-red-50 text-red-600 rounded hover:bg-red-500 hover:text-white transition-colors ml-auto"
        >
          <LogOut size={16} /> Logout
        </button>
      </div>

      {/* SIDEBAR */}
      <aside className="w-64 bg-white border-r border-black/5 fixed h-[calc(100vh-80px)] hidden lg:flex flex-col z-10">
        <div className="p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary-text mb-8">Management</p>
          <nav className="space-y-2">
            {[
              { name: 'Dashboard', icon: LayoutDashboard, tab: 'dashboard' },
              { name: 'Orders', icon: ShoppingCart, tab: 'orders' },
              { name: 'Products', icon: Package, tab: 'products' },
              { name: 'Settings', icon: Settings, tab: 'settings' },
            ].map((item, i) => (
              <button
                key={i}
                onClick={() => setActiveTab(item.tab)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-bold uppercase tracking-widest transition-colors rounded-sm
                  ${activeTab === item.tab ? 'bg-primary-text text-white' : 'text-secondary-text hover:bg-black/5 hover:text-primary-text'}`}
              >
                <item.icon size={18} /> {item.name}
              </button>
            ))}
          </nav>
        </div>
        <div className="mt-auto p-8 border-t border-black/5">
          <button onClick={handleLogout} className="flex items-center gap-3 text-sm font-bold uppercase tracking-widest text-red-500 hover:text-red-700 transition-colors">
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-grow lg:ml-64 p-8 overflow-y-auto">

        {activeTab === 'dashboard' && (
          <>
            <header className="mb-10">
              <h1 className="text-3xl font-bold uppercase tracking-widest text-primary-text mb-1" style={{ fontFamily: "'Outfit', sans-serif" }}>Dashboard</h1>
              <p className="text-secondary-text text-sm">Overview of your store performance.</p>
            </header>

            {/* STATS GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
              <div className="bg-white p-6 border border-black/5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-widest text-secondary-text mb-2">Total Revenue</p>
                <h3 className="text-3xl font-bold text-primary-text">₹{totalRevenue.toLocaleString()}</h3>
              </div>
              <div className="bg-white p-6 border border-black/5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-widest text-secondary-text mb-2">Total Orders</p>
                <h3 className="text-3xl font-bold text-primary-text">{totalOrdersCount}</h3>
              </div>
              <div className="bg-white p-6 border border-black/5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-widest text-secondary-text mb-2">Total Products</p>
                <h3 className="text-3xl font-bold text-primary-text">{products.length}</h3>
              </div>
              <div className="bg-white p-6 border border-black/5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-widest text-secondary-text mb-2">Pending Orders</p>
                <h3 className="text-3xl font-bold text-primary-text">{pendingOrdersCount}</h3>
              </div>
            </div>

            {/* RECENT ORDERS */}
            <div className="bg-white border border-black/5 shadow-sm">
              <div className="p-6 border-b border-black/5">
                <h2 className="text-lg font-bold uppercase tracking-widest text-primary-text">Recent Orders</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-secondary-white/50 text-xs font-bold uppercase tracking-widest text-secondary-text border-b border-black/5">
                      <th className="p-4">Order ID</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Total</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 5).map((order) => (
                      <tr key={order._id} className="border-b border-black/5 hover:bg-secondary-white/20 transition-colors text-sm">
                        <td className="p-4 font-mono font-bold text-xs">{order.orderId}</td>
                        <td className="p-4">{order.customerInfo?.firstName} {order.customerInfo?.lastName}</td>
                        <td className="p-4 font-bold">₹{order.totalAmount.toLocaleString()}</td>
                        <td className="p-4">
                          <span className={`px-3 py-1 text-[10px] font-bold uppercase tracking-widest border rounded-full ${getStatusColor(order.status)}`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="p-4 text-secondary-text text-xs">
                          <div>{new Date(order.createdAt).toLocaleDateString()}</div>
                          {order.dispatchDate && (
                            <div className="text-[10px] text-gray-500 mt-1">
                              Disp: {new Date(order.dispatchDate).toLocaleDateString()}
                            </div>
                          )}
                          {order.expectedDeliveryDate && (
                            <div className="text-[10px] text-luxury-gold font-bold mt-0.5">
                              Delv: {new Date(order.expectedDeliveryDate).toLocaleDateString()}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr><td colSpan="5" className="p-8 text-center text-secondary-text">No orders yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* LOW STOCK PRODUCTS */}
            <div className="bg-white border border-black/5 shadow-sm mt-6">
              <div className="p-6 border-b border-black/5">
                <h2 className="text-lg font-bold uppercase tracking-widest text-primary-text">Low Stock Products</h2>
              </div>
              <div className="p-6">
                {products.filter(p => p.stock < 10).length > 0 ? (
                  <div className="space-y-3">
                    {products.filter(p => p.stock < 10).map(p => (
                      <div key={p._id} className="flex justify-between items-center py-2 border-b border-black/5">
                        <span className="font-bold text-primary-text">{p.name}</span>
                        <span className="text-red-500 font-bold">{p.stock} units</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-secondary-text">All products are well stocked.</p>
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === 'orders' && (
          <>
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
              <div>
                <h1 className="text-3xl font-bold uppercase tracking-widest text-primary-text mb-1" style={{ fontFamily: "'Outfit', sans-serif" }}>Orders</h1>
                <p className="text-secondary-text text-sm">Manage and track customer orders.</p>
              </div>
              <div className="flex gap-3">
                <div className="flex items-center gap-2 bg-white border border-black/10 px-3 py-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-widest shadow-sm">
                  <span className="text-secondary-text">Format:</span>
                  <select 
                    value={downloadFormat} 
                    onChange={(e) => setDownloadFormat(e.target.value)} 
                    className="bg-transparent text-primary-text outline-none cursor-pointer"
                  >
                    <option value="indian">Indian Post</option>
                    <option value="st">ST Courier</option>
                  </select>
                </div>
                <button
                  onClick={openCreateOrderModal}
                  className="flex items-center gap-2 bg-luxury-gold text-white px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-black transition-colors shadow-sm"
                >
                  <Plus size={16} /> + New Order (WhatsApp / Manual)
                </button>
                <button onClick={handleDownloadExcel} className="flex items-center gap-2 bg-white border border-black/10 px-4 py-2 text-xs font-bold uppercase tracking-widest hover:border-luxury-gold hover:text-luxury-gold transition-colors shadow-sm">
                  <FileSpreadsheet size={16} /> Export Excel
                </button>
                <button
                  onClick={handleBulkDownload}
                  disabled={filteredOrders.filter(o => o.paymentStatus === 'paid' || o.paymentStatus === 'completed').length === 0}
                  className="flex items-center gap-2 bg-white border border-black/10 px-4 py-2 text-xs font-bold uppercase tracking-widest hover:border-luxury-gold hover:text-luxury-gold transition-colors shadow-sm disabled:opacity-50"
                >
                  <FileText size={16} /> Download Filtered Invoices ({filteredOrders.filter(o => o.paymentStatus === 'paid' || o.paymentStatus === 'completed').length})
                </button>
              </div>

            </header>

            {/* ANALYTICS CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              <div className="bg-white p-6 border border-black/5 shadow-sm relative overflow-hidden group hover:border-luxury-gold/50 transition-colors">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><ArrowUpRight size={48} /></div>
                <p className="text-xs font-bold uppercase tracking-widest text-secondary-text mb-2">Total Revenue</p>
                <h3 className="text-3xl font-bold text-primary-text mb-1">₹{totalRevenue.toFixed(2)}</h3>
              </div>
              <div className="bg-white p-6 border border-black/5 shadow-sm relative overflow-hidden group hover:border-luxury-gold/50 transition-colors">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><ShoppingCart size={48} /></div>
                <p className="text-xs font-bold uppercase tracking-widest text-secondary-text mb-2">Total Orders</p>
                <h3 className="text-3xl font-bold text-primary-text mb-1">{totalOrdersCount}</h3>
              </div>
              <div className="bg-white p-6 border border-black/5 shadow-sm relative overflow-hidden group hover:border-luxury-gold/50 transition-colors">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><LayoutDashboard size={48} /></div>
                <p className="text-xs font-bold uppercase tracking-widest text-secondary-text mb-2">Pending Fulfillment</p>
                <h3 className="text-3xl font-bold text-primary-text mb-1">{pendingOrdersCount}</h3>
              </div>
            </div>

            {/* FILTERS & BULK ACTIONS */}
            <div className="bg-white border border-black/5 shadow-sm mb-6 p-6">
              <div className="flex flex-col lg:flex-row justify-between gap-6">
                <div className="flex flex-wrap items-end gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">From Date</label>
                    <input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setExactDate(''); }} className="border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">To Date</label>
                    <input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setExactDate(''); }} className="border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text outline-none" />
                  </div>
                  <div className="mx-2 flex items-center h-10 text-xs font-bold text-secondary-text uppercase">OR</div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Specific Date</label>
                    <input type="date" value={exactDate} onChange={(e) => { setExactDate(e.target.value); setFromDate(''); setToDate(''); }} className="border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text outline-none" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text">🚚 Dispatch Date</label>
                      {filterDispatchDate && (
                        <button
                          type="button"
                          onClick={() => setFilterDispatchDate('')}
                          className="text-[9px] font-bold uppercase text-red-500 hover:underline tracking-wider"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <input
                      type="date"
                      value={filterDispatchDate}
                      onChange={(e) => setFilterDispatchDate(e.target.value)}
                      className="border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Product Filter</label>
                    <div className="flex items-center gap-2 border border-black/10 px-3 py-2">
                      <Filter size={16} className="text-secondary-text" />
                      <select value={filterProduct} onChange={(e) => setFilterProduct(e.target.value)} className="bg-transparent text-xs font-bold uppercase tracking-widest text-primary-text outline-none cursor-pointer">
                        <option value="All">All Products</option>
                        {products.length > 0 ? (
                          products.map((p) => (
                            <option key={p._id} value={p.name}>{p.name}</option>
                          ))
                        ) : (
                          <>
                            <option value="Regular">Pro Series Regular</option>
                            <option value="Mini">Mini Parallettes</option>
                            <option value="SHENA PUSHUP BOARD">SHENA PUSHUP BOARD</option>
                          </>
                        )}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Color/Variant Filter</label>
                    <div className="flex items-center gap-2 border border-black/10 px-3 py-2">
                      <Filter size={16} className="text-secondary-text" />
                      <select value={filterVariant} onChange={(e) => setFilterVariant(e.target.value)} className="bg-transparent text-xs font-bold uppercase tracking-widest text-primary-text outline-none cursor-pointer">
                        <option value="All">All Combinations</option>
                        {variantFilterOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {selectedOrders.length > 0 && (
                  <div className="flex items-end gap-3 p-4 bg-secondary-white border border-black/10">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-luxury-gold block mb-1">Bulk Action ({selectedOrders.length} selected)</span>
                      <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)} className="border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text outline-none cursor-pointer bg-white">
                        <option value="">Select Status...</option>
                        <option value="processing">Processing</option>
                        <option value="packing">Packing</option>
                        <option value="shipping">Shipping</option>
                        <option value="delivered">Delivered</option>
                      </select>
                    </div>
                    <button onClick={handleBulkUpdate} className="bg-primary-text text-white px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-luxury-gold transition-colors">
                      Apply
                    </button>
                    <button onClick={handleBulkDelete} className="bg-red-600 text-white px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-red-700 transition-colors flex items-center gap-1.5">
                      <Trash2 size={14} /> Delete Selected
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* ORDERS TABLE */}
            <div className="bg-white border border-black/5 shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-secondary-white/50 text-xs font-bold uppercase tracking-widest text-secondary-text border-b border-black/5">
                      <th className="p-4 pl-6 w-10">
                        <input type="checkbox" className="accent-luxury-gold w-4 h-4 cursor-pointer"
                          checked={selectedOrders.length === filteredOrders.length && filteredOrders.length > 0}
                          onChange={selectAllFiltered}
                        />
                      </th>
                      <th className="p-4">Order ID</th>
                      <th className="p-4">Order Date</th>
                      <th className="p-4">🚚 Dispatch Date</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Items</th>
                      <th className="p-4">Total</th>
                      <th className="p-4">Payment</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr><td colSpan="10" className="p-8 text-center">Loading orders...</td></tr>
                    ) : filteredOrders.length > 0 ? filteredOrders.map((order) => (
                      <tr key={order._id} className={`border-b border-black/5 hover:bg-secondary-white/20 transition-colors text-sm ${selectedOrders.includes(order._id) ? 'bg-luxury-gold/5' : ''}`}>
                        <td className="p-4 pl-6">
                          <input type="checkbox" className="accent-luxury-gold w-4 h-4 cursor-pointer"
                            checked={selectedOrders.includes(order._id)}
                            onChange={() => toggleSelectOrder(order._id)}
                          />
                        </td>
                        <td className="p-4 font-mono font-bold text-xs">
                          <div>{order.orderId}</div>
                          {order.paymentId && order.paymentId.includes('MANUAL') && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-green-100 text-green-800 border border-green-200 rounded">
                              WhatsApp / Manual
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-secondary-text text-xs whitespace-nowrap">
                          {new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          {order.dispatchDate ? (
                            <div>
                              <div className="font-bold text-xs text-primary-text flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                                {new Date(order.dispatchDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </div>
                              {order.expectedDeliveryDate && (
                                <div className="text-[10px] text-luxury-gold font-medium mt-0.5">
                                  Delivery: {new Date(order.expectedDeliveryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400 italic">Not set</span>
                          )}
                        </td>
                        <td className="p-4">
                          <p className="font-medium">{order.customerInfo?.firstName} {order.customerInfo?.lastName}</p>
                          <p className="text-[10px] text-secondary-text">{order.customerInfo?.phone}</p>
                        </td>
                        <td className="p-4 text-xs text-secondary-text">
                          {order.items.map(i => (
                            <div key={i._id}>
                              {i.quantity}x {i.name} ({i.color})
                              {i.price === 0 && <span className="ml-1 font-bold text-green-700">FREE</span>}
                            </div>
                          ))}
                        </td>
                        <td className="p-4 font-bold">₹{order.totalAmount.toFixed(2)}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className={`px-3 py-1 text-[10px] font-bold uppercase tracking-widest border rounded-full ${order.paymentStatus === 'completed' || order.paymentStatus === 'paid' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
                              {order.paymentStatus || 'unpaid'}
                            </span>
                            <a
                              href={`https://wa.me/${
                                order.customerInfo?.phone 
                                  ? (order.customerInfo.phone.replace(/\D/g, '').length === 10 
                                      ? '91' + order.customerInfo.phone.replace(/\D/g, '') 
                                      : order.customerInfo.phone.replace(/\D/g, '')) 
                                  : ''
                              }`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 bg-green-50 text-green-600 hover:bg-green-500 hover:text-white rounded border border-green-200 transition-all flex items-center justify-center shadow-sm"
                              title="Contact via WhatsApp"
                            >
                              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" style={{ width: '14px', height: '14px' }}>
                                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.713-1.457L0 24zm6.59-11.585c.124-.075.914-.54 1.129-.665.215-.125.378-.025.539.125.161.15.616.755.756.905.14.15.28.175.495.05.215-.125.909-.34 1.732-1.073.64-.57 1.073-1.275 1.199-1.488.125-.213.013-.327-.093-.433-.096-.095-.215-.25-.323-.375-.108-.125-.144-.213-.215-.363-.072-.15-.036-.282.018-.387.054-.105.536-1.288.732-1.762.193-.462.383-.393.539-.393l.462-.011c.16 0 .42.06.64.3.22.24.84.82.84 2.012 0 1.192-.87 2.343-.99 2.506-.12.162-1.713 2.616-4.148 3.66-.58.248-1.031.396-1.385.508-.583.186-1.113.16-1.533.097-.47-.07-1.447-.592-1.653-1.164-.206-.572-.206-1.063-.144-1.164.062-.101.23-.15.424-.25z"/>
                              </svg>
                            </a>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col gap-2">
                            <span className={`px-3 py-1 text-[10px] font-bold uppercase tracking-widest border rounded-full w-fit ${getStatusColor(order.status)}`}>
                              {order.status}
                            </span>
                            <button 
                              onClick={() => {
                                setTrackingOrder(order);
                                setTrackingInputId(order.trackingId || '');
                                setCourierNameInput(order.courierName || 'Indian Post');
                                setShowTrackingModal(true);
                              }}
                              className="mt-2 text-[10px] font-bold uppercase tracking-widest border border-luxury-gold text-luxury-gold hover:bg-luxury-gold hover:text-white transition-colors px-3 py-1.5 w-fit flex items-center gap-1.5"
                            >
                              <Package size={12} /> {order.trackingId ? 'Edit Tracking' : 'Add Tracking'}
                            </button>
                            {order.trackingId && (
                              <span className="text-[10px] font-mono text-secondary-text mt-1">
                                {order.courierName || 'Indian Post'}: {order.trackingId}
                              </span>
                            )}

                          </div>
                        </td>
                        <td className="p-4 pr-6">
                          <div className="flex justify-end items-center gap-2">
                            <select
                              className="bg-transparent border border-black/10 text-[10px] font-bold uppercase tracking-widest px-2 py-1 outline-none cursor-pointer"
                              value={order.status}
                              onChange={(e) => updateOrderDetails(order._id, { status: e.target.value, trackingId: order.trackingId, courierName: order.courierName, trackingLink: order.trackingLink })}
                            >
                              <option value="processing">Processing</option>
                              <option value="packing">Packing</option>
                              <option value="shipping">Shipping</option>
                              <option value="delivered">Delivered</option>
                            </select>
                            <button 
                              onClick={() => {
                                setEditingOrder(order);
                                const addrParts = order.shippingAddress?.address ? order.shippingAddress.address.split(',') : [];
                                setOrderEditForm({
                                  firstName: order.customerInfo?.firstName || '',
                                  lastName: order.customerInfo?.lastName || '',
                                  email: order.customerInfo?.email || '',
                                  phone: order.customerInfo?.phone || '',
                                  doorNo: addrParts[0] || '',
                                  streetName: addrParts[1]?.trim() || '',
                                  area: addrParts[2]?.trim() || '',
                                  landmark: addrParts[3]?.trim() || '',
                                  city: order.shippingAddress?.city || '',
                                  state: order.shippingAddress?.state || '',
                                  zip: order.shippingAddress?.zip || '',
                                  paymentStatus: order.paymentStatus || 'pending',
                                  items: order.items ? order.items.map(item => ({ ...item })) : [],
                                  dispatchDate: order.dispatchDate ? new Date(order.dispatchDate).toISOString().split('T')[0] : '',
                                  expectedDeliveryDate: order.expectedDeliveryDate ? new Date(order.expectedDeliveryDate).toISOString().split('T')[0] : ''
                                });
                                setShowOrderEditModal(true);
                              }} 
                              className="p-1 text-secondary-text hover:text-luxury-gold transition-colors" 
                              title="Edit Order Details"
                            >
                              <Pencil size={18} />
                            </button>
                            {(order.paymentStatus === 'paid' || order.paymentStatus === 'completed') && (
                              <button onClick={() => handleDownloadPDF(order.orderId)} className="p-1 text-secondary-text hover:text-luxury-gold transition-colors" title="Download Invoice">
                                <FileText size={18} />
                              </button>
                            )}
                            <button onClick={() => handleDeleteOrder(order._id)} className="p-1 text-secondary-text hover:text-red-500 transition-colors" title="Delete Order">
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan="10" className="p-8 text-center text-secondary-text text-sm">No orders found matching the criteria.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeTab === 'products' && (
          <>
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
              <div>
                <h1 className="text-3xl font-bold uppercase tracking-widest text-primary-text mb-1" style={{ fontFamily: "'Outfit', sans-serif" }}>Products</h1>
                <p className="text-secondary-text text-sm">Manage your product inventory.</p>
              </div>
              <button onClick={() => openProductModal()} className="flex items-center gap-2 bg-primary-text text-white px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-luxury-gold transition-colors shadow-sm">
                <Plus size={16} /> Add Product
              </button>
            </header>

            {/* PRODUCTS TABLE */}
            <div className="bg-white border border-black/5 shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-secondary-white/50 text-xs font-bold uppercase tracking-widest text-secondary-text border-b border-black/5">
                      <th className="p-4">Product</th>
                      <th className="p-4">Price</th>
                      <th className="p-4">Stock</th>
                      <th className="p-4">Badge</th>
                      <th className="p-4 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.length > 0 ? products.map((product) => (
                      <tr key={product._id} className="border-b border-black/5 hover:bg-secondary-white/20 transition-colors text-sm">
                        <td className="p-4">
                          <div className="flex items-center gap-4">
                            <img src={resolveProductImage(product, product.colors?.[0])} alt={product.name} className="w-12 h-12 object-cover rounded bg-secondary-white" />
                            <div>
                              <p className="font-bold text-primary-text">{product.name}</p>
                              <p className="text-[10px] text-secondary-text">
                                {product.material}
                                {product.colors?.length === 1
                                  ? ` • Single Color (${product.colors[0].name})`
                                  : product.colors?.length > 1
                                    ? ` • ${product.colors.length} Colors`
                                    : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 font-bold">₹{product.basePrice?.toLocaleString()}</td>
                        <td className="p-4">
                          <div className="flex flex-col gap-1.5">
                            <span className={`px-3 py-1 text-[10px] font-bold uppercase tracking-widest border rounded-full w-fit 
                              ${product.stock < 10 ? 'bg-red-100 text-red-800 border-red-200' : 'bg-green-100 text-green-800 border-green-200'}`}>
                              Total: {product.stock} units
                            </span>
                            {product.colors && product.colors.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-0.5">
                                {product.colors.map(c => (
                                  <span key={c.id || c._id} className="text-[9px] font-medium text-secondary-text bg-secondary-white px-2 py-0.5 border border-black/5 rounded-sm flex items-center gap-1" title={`${c.name} Stock`}>
                                    <span className="w-1.5 h-1.5 rounded-full border border-black/10" style={{ backgroundColor: c.hex }}></span>
                                    {c.stock !== undefined ? c.stock : Math.round(product.stock / product.colors.length)} units
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          {product.badge && (
                            <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest bg-primary-text text-white">
                              {product.badge}
                            </span>
                          )}
                        </td>
                        <td className="p-4 pr-6">
                          <div className="flex justify-end items-center gap-2">
                            <button onClick={() => openProductModal(product)} className="p-2 text-secondary-text hover:text-luxury-gold hover:bg-luxury-gold/10 transition-colors" title="Edit Product">
                              <Pencil size={16} />
                            </button>
                            <button onClick={() => deleteProduct(product._id)} className="p-2 text-secondary-text hover:text-red-500 hover:bg-red-50 transition-colors" title="Delete Product">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan="5" className="p-8 text-center text-secondary-text text-sm">No products found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <div className="max-w-4xl">
            <header className="mb-10">
              <h1 className="text-3xl font-bold uppercase tracking-widest text-primary-text mb-1" style={{ fontFamily: "'Outfit', sans-serif" }}>Settings</h1>
              <p className="text-secondary-text text-sm">Configure admin account and notification preferences.</p>
            </header>

            <div className="bg-white p-6 border border-black/5 shadow-sm space-y-6 mb-8">
              <h2 className="text-lg font-bold uppercase tracking-widest text-primary-text pb-4 border-b border-black/5">System Preferences</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-2">Admin Notification Email</label>
                  <input type="email" disabled value="kavinath50@gmail.com" className="w-full bg-secondary-white border border-black/10 px-4 py-3 text-xs font-mono text-secondary-text cursor-not-allowed" />
                  <p className="text-[10px] text-secondary-text mt-1">Configured via environment variables (SMTP_USER / ADMIN_EMAIL).</p>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-2">SMTP Relay Host</label>
                  <input type="text" disabled value="smtp-relay.brevo.com (Port 587)" className="w-full bg-secondary-white border border-black/10 px-4 py-3 text-xs font-mono text-secondary-text cursor-not-allowed" />
                  <p className="text-[10px] text-secondary-text mt-1">Brevo transactional email service connected.</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 border border-black/5 shadow-sm space-y-6">
              <h2 className="text-lg font-bold uppercase tracking-widest text-primary-text pb-4 border-b border-black/5">Security & Session</h2>
              <div>
                <p className="text-xs font-bold text-primary-text mb-1">Active JWT Admin Session</p>
                <p className="text-xs text-secondary-text mb-4">You are currently authenticated as super administrator. Your token is valid for 24 hours.</p>
                <button onClick={handleLogout} className="bg-red-50 text-red-600 border border-red-200 px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-red-500 hover:text-white transition-colors">
                  Revoke Session & Logout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ORDER EDIT MODAL */}
        {showOrderEditModal && editingOrder && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-black/10 flex justify-between items-center">
                <h2 className="text-xl font-bold uppercase tracking-widest text-primary-text">
                  Edit Order #{editingOrder.orderId}
                </h2>
                <button onClick={() => setShowOrderEditModal(false)} className="text-secondary-text hover:text-primary-text">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={saveOrderEdit} className="p-6 space-y-6">
                {/* Customer Details */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-gold pb-2 border-b border-black/5">Customer Details</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">First Name</label>
                      <input type="text" value={orderEditForm.firstName} onChange={(e) => setOrderEditForm({ ...orderEditForm, firstName: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Last Name</label>
                      <input type="text" value={orderEditForm.lastName} onChange={(e) => setOrderEditForm({ ...orderEditForm, lastName: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Email</label>
                      <input type="email" value={orderEditForm.email} onChange={(e) => setOrderEditForm({ ...orderEditForm, email: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Phone</label>
                      <input type="text" value={orderEditForm.phone} onChange={(e) => setOrderEditForm({ ...orderEditForm, phone: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white" />
                    </div>
                  </div>
                </div>

                {/* Shipping Address */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-gold pb-2 border-b border-black/5">Shipping Address</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Door No</label>
                      <input type="text" value={orderEditForm.doorNo} onChange={(e) => setOrderEditForm({ ...orderEditForm, doorNo: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Street Name</label>
                      <input type="text" value={orderEditForm.streetName} onChange={(e) => setOrderEditForm({ ...orderEditForm, streetName: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Area</label>
                      <input type="text" value={orderEditForm.area} onChange={(e) => setOrderEditForm({ ...orderEditForm, area: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Landmark</label>
                      <input type="text" value={orderEditForm.landmark} onChange={(e) => setOrderEditForm({ ...orderEditForm, landmark: e.target.value })} className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">City</label>
                      <input type="text" value={orderEditForm.city} onChange={(e) => setOrderEditForm({ ...orderEditForm, city: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">State</label>
                      <input type="text" value={orderEditForm.state} onChange={(e) => setOrderEditForm({ ...orderEditForm, state: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Zip Code</label>
                      <input type="text" value={orderEditForm.zip} onChange={(e) => setOrderEditForm({ ...orderEditForm, zip: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white" />
                    </div>
                  </div>
                </div>

                {/* Ordered Items */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-black/5">
                    <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-gold">Ordered Items</h3>
                    <button
                      type="button"
                      onClick={() => {
                        const defaultProduct = products.length > 0 ? products[0] : { name: 'Pro Series Regular', basePrice: 2499 };
                        const newItem = {
                          productId: defaultProduct._id || '',
                          name: defaultProduct.name || 'Pro Series Regular',
                          color: 'Natural Finish',
                          price: defaultProduct.basePrice || 2499,
                          quantity: 1
                        };
                        setOrderEditForm({ ...orderEditForm, items: [...orderEditForm.items, newItem] });
                      }}
                      className="text-[10px] font-bold uppercase tracking-widest text-luxury-gold hover:text-luxury-gold/80 flex items-center gap-1 transition-colors border border-luxury-gold/20 px-2.5 py-1 rounded"
                    >
                      <Plus size={12} /> Add Item
                    </button>
                  </div>

                  <div className="max-h-[30vh] overflow-y-auto pr-1">
                    {orderEditForm.items.map((item, index) => {
                      const matchedProd = products.find(p => p._id === item.productId || p.name === item.name);
                      const editColors = matchedProd?.colors?.length > 0
                        ? matchedProd.colors
                        : [
                            { id: 'standard', name: 'Standard', priceOffset: 0 },
                            { id: 'natural', name: 'Natural Finish', priceOffset: 0 },
                            { id: 'black', name: 'Shadow Black', priceOffset: 100 }
                          ];
                      return (
                      <div key={index} className="flex flex-col md:flex-row gap-3 items-end bg-secondary-white p-3 border border-black/5 rounded-sm mb-3">
                        <div className="flex-grow">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-secondary-text block mb-1">Product</span>
                          <select 
                            value={matchedProd ? matchedProd._id : ''}
                            onChange={(e) => {
                              const selectedProd = products.find(p => p._id === e.target.value);
                              if (selectedProd) {
                                const firstColor = selectedProd.colors?.[0];
                                const updatedItems = [...orderEditForm.items];
                                updatedItems[index] = { 
                                  ...item, 
                                  productId: selectedProd._id,
                                  name: selectedProd.name,
                                  color: firstColor?.name || item.color || 'Natural Finish',
                                  price: (selectedProd.basePrice || 0) + (firstColor?.priceOffset || 0)
                                };
                                setOrderEditForm({ ...orderEditForm, items: updatedItems });
                              }
                            }}
                            className="w-full border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text bg-white outline-none cursor-pointer"
                          >
                            <option value="" disabled>Select Product...</option>
                            {products.map(p => (
                              <option key={p._id} value={p._id}>{p.name}</option>
                            ))}
                          </select>
                        </div>
                        <div className="w-40">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-secondary-text block mb-1">Color</span>
                          <select 
                            value={item.color} 
                            onChange={(e) => {
                              const selectedColorObj = matchedProd?.colors?.find(c => c.name === e.target.value);
                              const updatedItems = [...orderEditForm.items];
                              updatedItems[index] = {
                                ...item,
                                color: e.target.value,
                                ...(matchedProd && selectedColorObj && item.price !== 0 ? { price: (matchedProd.basePrice || 0) + (selectedColorObj.priceOffset || 0) } : {})
                              };
                              setOrderEditForm({ ...orderEditForm, items: updatedItems });
                            }}
                            className="w-full border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text bg-white outline-none cursor-pointer"
                          >
                            {editColors.map((c, cIdx) => (
                              <option key={c.id || c.name || cIdx} value={c.name}>{c.name}</option>
                            ))}
                            {item.color && !editColors.some(c => c.name === item.color) && (
                              <option value={item.color}>{item.color}</option>
                            )}
                          </select>
                        </div>
                        <div className="w-20">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-secondary-text block mb-1">Qty</span>
                          <input 
                            type="number" 
                            value={item.quantity} 
                            min="1" 
                            onChange={(e) => {
                              const val = parseInt(e.target.value) || 1;
                              const updatedItems = [...orderEditForm.items];
                              updatedItems[index] = { ...item, quantity: val };
                              setOrderEditForm({ ...orderEditForm, items: updatedItems });
                            }}
                            className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text bg-white outline-none" 
                          />
                        </div>
                        <div className="w-24">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-secondary-text block mb-1">Price (₹)</span>
                          <input 
                            type="number" 
                            value={item.price} 
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              const updatedItems = [...orderEditForm.items];
                              updatedItems[index] = { ...item, price: val };
                              setOrderEditForm({ ...orderEditForm, items: updatedItems });
                            }}
                            className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text bg-white outline-none" 
                          />
                        </div>
                        <button 
                          type="button"
                          onClick={() => {
                            const updatedItems = orderEditForm.items.filter((_, i) => i !== index);
                            setOrderEditForm({ ...orderEditForm, items: updatedItems });
                          }}
                          className="p-2 text-red-500 hover:bg-red-50 rounded transition-colors flex items-center justify-center border border-red-100 h-[38px] w-[38px]"
                          title="Remove Item"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      );
                    })}
                    {orderEditForm.items.length === 0 && (
                      <p className="text-xs text-secondary-text text-center italic py-4">No items inside this order. Click "Add Item" to add products.</p>
                    )}
                  </div>
                </div>

                {/* Total, Dates and Payment Status */}
                <div className="grid grid-cols-2 gap-6 bg-secondary-white p-4 border border-black/5">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-secondary-text block mb-1">Payment Status</span>
                    <select 
                      value={orderEditForm.paymentStatus} 
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, paymentStatus: e.target.value })}
                      className="border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text outline-none cursor-pointer bg-white w-full"
                    >
                      <option value="pending">Pending / Unpaid</option>
                      <option value="completed">Completed / Paid</option>
                      <option value="paid">Paid</option>
                    </select>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-secondary-text block mb-1">Total Amount</span>
                    <span className="text-xl font-bold text-primary-text">₹{(sumItems(orderEditForm.items) + editedOrderShipping).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    {editedOrderShipping > 0 && (
                      <span className="block text-[10px] text-secondary-text">Includes ₹{editedOrderShipping.toLocaleString()} shipping</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 bg-secondary-white p-4 border border-black/5 -mt-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-secondary-text block mb-1">Dispatch Date</span>
                    <input 
                      type="date"
                      value={orderEditForm.dispatchDate}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, dispatchDate: e.target.value })}
                      className="border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white w-full"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-secondary-text block mb-1">Expected Delivery Date</span>
                    <input 
                      type="date"
                      value={orderEditForm.expectedDeliveryDate}
                      onChange={(e) => setOrderEditForm({ ...orderEditForm, expectedDeliveryDate: e.target.value })}
                      className="border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white w-full"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-black/10">
                  <button type="button" onClick={() => setShowOrderEditModal(false)} className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-secondary-text hover:text-primary-text">Cancel</button>
                  <button type="submit" disabled={orderEditForm.items.length === 0} className="px-6 py-2 text-xs font-bold uppercase tracking-widest bg-primary-text text-white hover:bg-luxury-gold transition-colors disabled:opacity-50">
                    Save Order Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* NEW MANUAL / WHATSAPP ORDER MODAL */}
        {showCreateOrderModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className="bg-white max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
              <div className="p-6 border-b border-black/10 flex justify-between items-center bg-secondary-white/30 sticky top-0 z-10 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-100 text-green-700 flex items-center justify-center font-bold">
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold uppercase tracking-widest text-primary-text">
                      New Manual / WhatsApp Order
                    </h2>
                    <p className="text-xs text-secondary-text">Fill order details to add directly to dashboard</p>
                  </div>
                </div>
                <button onClick={() => setShowCreateOrderModal(false)} className="text-secondary-text hover:text-primary-text p-1">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleCreateOrderSubmit} className="p-6 space-y-6">
                {/* Channel / Order Source */}
                <div className="bg-secondary-white/40 p-4 border border-black/5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1.5">Order Source / Channel</label>
                    <div className="flex gap-2">
                      {['WhatsApp', 'Instagram', 'Call / Manual', 'Website'].map(src => (
                        <button
                          type="button"
                          key={src}
                          onClick={() => setCreateOrderForm({ ...createOrderForm, orderSource: src })}
                          className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                            createOrderForm.orderSource === src
                              ? 'bg-luxury-gold text-white border-luxury-gold'
                              : 'bg-white text-primary-text border-black/10 hover:border-black/30'
                          }`}
                        >
                          {src}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1.5">Initial Order Status</label>
                    <select
                      value={createOrderForm.status}
                      onChange={(e) => setCreateOrderForm({ ...createOrderForm, status: e.target.value })}
                      className="border border-black/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-primary-text outline-none bg-white cursor-pointer"
                    >
                      <option value="processing">Processing</option>
                      <option value="packing">Packing</option>
                      <option value="shipping">Shipping</option>
                      <option value="delivered">Delivered</option>
                    </select>
                  </div>
                </div>

                {/* Customer Details */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-gold pb-2 border-b border-black/5 flex items-center gap-2">
                    Customer Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">
                        First Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={createOrderForm.firstName}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, firstName: e.target.value })}
                        required
                        placeholder="e.g. Rahul"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Last Name</label>
                      <input
                        type="text"
                        value={createOrderForm.lastName}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, lastName: e.target.value })}
                        placeholder="e.g. Kumar"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">
                        Phone Number (WhatsApp) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={createOrderForm.phone}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, phone: e.target.value })}
                        required
                        placeholder="10-digit mobile number"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Email (Optional)</label>
                      <input
                        type="email"
                        value={createOrderForm.email}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, email: e.target.value })}
                        placeholder="customer@email.com"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Shipping Address */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-gold pb-2 border-b border-black/5">Shipping Address</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Door / Flat / House No</label>
                      <input
                        type="text"
                        value={createOrderForm.doorNo}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, doorNo: e.target.value })}
                        placeholder="e.g. Flat 402, Royal Enclave"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Street / Road Name</label>
                      <input
                        type="text"
                        value={createOrderForm.streetName}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, streetName: e.target.value })}
                        placeholder="e.g. 1st Cross Street"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Area / Locality</label>
                      <input
                        type="text"
                        value={createOrderForm.area}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, area: e.target.value })}
                        placeholder="e.g. Anna Nagar"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Landmark</label>
                      <input
                        type="text"
                        value={createOrderForm.landmark}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, landmark: e.target.value })}
                        placeholder="e.g. Near Apollo Hospital"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">City <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={createOrderForm.city}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, city: e.target.value })}
                        required
                        placeholder="e.g. Chennai"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">State <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={createOrderForm.state}
                        onChange={(e) => handleCreateOrderStateChange(e.target.value)}
                        required
                        placeholder="e.g. Tamil Nadu"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">PIN Code <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={createOrderForm.zip}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, zip: e.target.value })}
                        required
                        placeholder="e.g. 600040"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Shipping Method</label>
                      <input
                        type="text"
                        value={createOrderForm.shippingMethod}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, shippingMethod: e.target.value })}
                        placeholder="e.g. Free Shipping / ST Courier"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Items & Products */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-black/5">
                    <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-gold">Order Items ({createOrderForm.items.length})</h3>
                    <button
                      type="button"
                      onClick={addCreateOrderItem}
                      className="text-xs font-bold uppercase tracking-wider text-luxury-gold hover:text-black flex items-center gap-1"
                    >
                      <Plus size={14} /> Add Another Item
                    </button>
                  </div>

                  {createOrderForm.items.map((item, idx) => {
                    const selectedProduct = item.productId === '' ? null : products.find(p => p._id === item.productId || p.name === item.name);
                    const availableColors = selectedProduct?.colors || [];
                    return (
                    <div key={idx} className="p-4 border border-black/10 bg-secondary-white/20 relative space-y-3">
                      {createOrderForm.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCreateOrderItem(idx)}
                          className="absolute top-2 right-2 text-secondary-text hover:text-red-500"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Product</label>
                          <select
                            value={item.productId || 'custom'}
                            onChange={(e) => handleProductSelectionChange(idx, e.target.value)}
                            className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white cursor-pointer"
                          >
                            {products.map(p => (
                              <option key={p._id} value={p._id}>{p.name} (₹{p.basePrice})</option>
                            ))}
                            <option value="custom">Custom / Other Product</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Variant / Color</label>
                          {availableColors.length > 0 ? (
                            <select
                              value={item.color}
                              onChange={(e) => handleCreateOrderItemChange(idx, 'color', e.target.value)}
                              className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white cursor-pointer"
                            >
                              {availableColors.map((c, cIdx) => (
                                <option key={c.id || c.name || cIdx} value={c.name}>
                                  {c.name}{c.priceOffset ? ` (+₹${c.priceOffset})` : ''}
                                </option>
                              ))}
                              {item.color && !availableColors.some(c => c.name === item.color) && (
                                <option value={item.color}>{item.color}</option>
                              )}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={item.color}
                              onChange={(e) => handleCreateOrderItemChange(idx, 'color', e.target.value)}
                              placeholder="e.g. Natural Finish"
                              className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                            />
                          )}
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Quantity</label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleCreateOrderItemChange(idx, 'quantity', Math.max(1, parseInt(e.target.value) || 1))}
                            className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Item Title / Description</label>
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => handleCreateOrderItemChange(idx, 'name', e.target.value)}
                            placeholder="Product Title"
                            className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Unit Price (₹)</label>
                          <input
                            type="number"
                            value={item.price}
                            onChange={(e) => handleCreateOrderItemChange(idx, 'price', e.target.value)}
                            placeholder="2499"
                            className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                          />
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>

                {/* Dates & Logistics */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-gold pb-2 border-b border-black/5">Dispatch & Delivery Dates</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">
                        🚚 Dispatch Date
                      </label>
                      <input
                        type="date"
                        value={createOrderForm.dispatchDate}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, dispatchDate: e.target.value })}
                        required
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">
                        📦 Expected Delivery Date
                      </label>
                      <input
                        type="date"
                        value={createOrderForm.expectedDeliveryDate}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, expectedDeliveryDate: e.target.value })}
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Payment & Total Amount */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-gold pb-2 border-b border-black/5">Payment & Pricing</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Payment Status</label>
                      <select
                        value={createOrderForm.paymentStatus}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, paymentStatus: e.target.value })}
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white cursor-pointer"
                      >
                        <option value="paid">Paid (Prepaid)</option>
                        <option value="pending">Pending</option>
                        <option value="cod">Cash on Delivery (COD)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Payment Method</label>
                      <input
                        type="text"
                        value={createOrderForm.paymentMethod}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, paymentMethod: e.target.value })}
                        placeholder="e.g. WhatsApp UPI / GPay"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Shipping Fee (₹)</label>
                      <input
                        type="number"
                        value={createOrderForm.shippingCost}
                        onChange={(e) => {
                          const cost = e.target.value;
                          const subtotal = createOrderForm.items.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0);
                          setCreateOrderForm({
                            ...createOrderForm,
                            shippingCost: cost,
                            totalAmount: String(subtotal + Number(cost || 0))
                          });
                        }}
                        placeholder="0"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-between items-center bg-secondary-white/30 p-4 border border-black/5">
                    <div>
                      <p className="text-xs text-secondary-text">Total Calculated Amount</p>
                      <p className="text-[10px] text-gray-500">Items: ₹{createOrderForm.items.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)), 0)} + Shipping: ₹{createOrderForm.shippingCost || 0}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-primary-text">Final Total: ₹</span>
                      <input
                        type="number"
                        value={createOrderForm.totalAmount}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, totalAmount: e.target.value })}
                        className="w-28 border border-black/20 px-3 py-1.5 text-sm font-extrabold text-primary-text outline-none bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Tracking Details (Optional) */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-luxury-gold pb-2 border-b border-black/5">Tracking Details (Optional)</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Courier Partner</label>
                      <select
                        value={createOrderForm.courierName}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, courierName: e.target.value })}
                        className="w-full border border-black/10 px-3 py-2 text-xs font-bold text-primary-text outline-none bg-white cursor-pointer"
                      >
                        <option value="Indian Post">Indian Post</option>
                        <option value="ST Courier">ST Courier</option>
                        <option value="Delhivery">Delhivery</option>
                        <option value="Blue Dart">Blue Dart</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Tracking ID</label>
                      <input
                        type="text"
                        value={createOrderForm.trackingId}
                        onChange={(e) => setCreateOrderForm({ ...createOrderForm, trackingId: e.target.value })}
                        placeholder="e.g. IN123456789"
                        className="w-full border border-black/10 px-3 py-2 text-xs font-mono font-bold text-primary-text outline-none bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t border-black/10">
                  <button
                    type="button"
                    onClick={() => setShowCreateOrderModal(false)}
                    className="px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-secondary-text hover:text-primary-text border border-black/10 bg-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingOrder}
                    className="px-6 py-2.5 text-xs font-bold uppercase tracking-widest bg-luxury-gold text-white hover:bg-black transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm"
                  >
                    {isCreatingOrder ? 'Creating Order...' : 'Create Order Now'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* PRODUCT MODAL */}
        {showProductModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-black/10 flex justify-between items-center">
                <h2 className="text-xl font-bold uppercase tracking-widest text-primary-text">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h2>
                <button onClick={() => setShowProductModal(false)} className="text-secondary-text hover:text-primary-text">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={saveProduct} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Name</label>
                    <input type="text" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Price</label>
                    <input type="number" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} required className="w-full border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Description</label>
                  <textarea value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} rows={3} className="w-full border border-black/10 px-3 py-2 text-xs text-primary-text outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Material</label>
                    <input type="text" value={productForm.material} onChange={(e) => setProductForm({ ...productForm, material: e.target.value })} className="w-full border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Color Stock Levels (Total: {productForm.stock})</label>
                    <div className="grid grid-cols-2 gap-3 mt-1">
                      {productForm.colors?.map((color, index) => {
                        const defaultStock = color.stock !== undefined 
                          ? color.stock 
                          : (editingProduct ? Math.round((parseInt(productForm.stock) || 0) / (productForm.colors.length || 2)) : 25);
                        return (
                          <div key={color.id || index} className="bg-secondary-white p-2.5 border border-black/5 rounded-sm flex flex-col gap-1">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-secondary-text flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ backgroundColor: color.hex }}></span>
                              {color.name}
                            </span>
                            <input 
                              type="number" 
                              value={defaultStock} 
                              onChange={(e) => {
                                const val = parseInt(e.target.value) || 0;
                                const updatedColors = [...productForm.colors];
                                updatedColors[index] = { ...color, stock: val };
                                
                                // Calculate total stock sum
                                const totalStock = updatedColors.reduce((sum, c) => {
                                  const cStock = c.stock !== undefined ? c.stock : (editingProduct ? Math.round((parseInt(productForm.stock) || 0) / (productForm.colors.length || 2)) : 25);
                                  return sum + (parseInt(cStock) || 0);
                                }, 0);
                                
                                setProductForm({ 
                                  ...productForm, 
                                  colors: updatedColors,
                                  stock: totalStock.toString() 
                                });
                              }} 
                              required 
                              min="0"
                              className="w-full border border-black/10 px-2.5 py-1.5 bg-white text-xs font-bold text-primary-text outline-none" 
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Size Type</label>
                    <select value={productForm.size} onChange={(e) => setProductForm({ ...productForm, size: e.target.value })} className="w-full border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text outline-none cursor-pointer bg-white">
                      <option value="regular">Regular</option>
                      <option value="mini">Mini</option>
                      <option value="standard">Standard</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Badge</label>
                    <input type="text" value={productForm.badge} onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })} placeholder="e.g., New Arrival" className="w-full border border-black/10 px-3 py-2 text-xs font-bold uppercase tracking-widest text-primary-text outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Primary Image URL / Path</label>
                    <input type="text" value={productForm.image} onChange={(e) => setProductForm({ ...productForm, image: e.target.value })} placeholder="https://..." className="w-full border border-black/10 px-3 py-2 text-xs text-primary-text outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Hover Image URL / Path</label>
                    <input type="text" value={productForm.hoverImage} onChange={(e) => setProductForm({ ...productForm, hoverImage: e.target.value })} placeholder="https://..." className="w-full border border-black/10 px-3 py-2 text-xs text-primary-text outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text mb-1">Gallery Image URLs (one per line)</label>
                  <textarea value={productForm.imagesText} onChange={(e) => setProductForm({ ...productForm, imagesText: e.target.value })} rows={3} placeholder="https://i.ibb.co/..." className="w-full border border-black/10 px-3 py-2 text-xs text-primary-text outline-none font-mono" />
                </div>
                <div className="border-t border-black/10 pt-4">
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-secondary-text">
                      Colors / Finishes ({productForm.colors.length === 1 ? 'Single Color' : `${productForm.colors.length} Colors`})
                    </label>
                    <button type="button" onClick={addColorOption} className="text-[10px] font-bold uppercase tracking-widest text-luxury-gold hover:underline">
                      + Add Color
                    </button>
                  </div>
                  <div className="space-y-2">
                    <div className="grid grid-cols-12 gap-2 px-2 text-[9px] font-bold uppercase tracking-widest text-secondary-text">
                      <span className="col-span-4">Color Name</span>
                      <span className="col-span-2">Swatch</span>
                      <span className="col-span-2">+₹ Price</span>
                      <span className="col-span-3">Image URL</span>
                      <span className="col-span-1"></span>
                    </div>
                    {productForm.colors.map((color, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-secondary-white/60 p-2 border border-black/5">
                        <input
                          type="text"
                          value={color.name}
                          onChange={(e) => handleColorChange(idx, 'name', e.target.value)}
                          placeholder="Color name"
                          className="col-span-4 border border-black/10 px-2 py-1.5 text-xs bg-white outline-none"
                        />
                        <input
                          type="color"
                          value={color.hex || '#C68642'}
                          onChange={(e) => handleColorChange(idx, 'hex', e.target.value)}
                          className="col-span-2 h-8 w-full border border-black/10 bg-white cursor-pointer"
                          title="Swatch color"
                        />
                        <input
                          type="number"
                          value={color.priceOffset}
                          onChange={(e) => handleColorChange(idx, 'priceOffset', e.target.value)}
                          placeholder="+Rs"
                          className="col-span-2 border border-black/10 px-2 py-1.5 text-xs bg-white outline-none"
                          title="Price offset"
                        />
                        <input
                          type="text"
                          value={color.image || ''}
                          onChange={(e) => handleColorChange(idx, 'image', e.target.value)}
                          placeholder="Image URL (optional)"
                          className="col-span-3 border border-black/10 px-2 py-1.5 text-xs bg-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeColorOption(idx)}
                          disabled={productForm.colors.length <= 1}
                          className="col-span-1 text-red-500 hover:text-red-700 disabled:opacity-30 flex justify-center"
                          title="Remove color"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-black/10">
                  <button type="button" onClick={() => setShowProductModal(false)} className="px-4 py-2 text-xs font-bold uppercase tracking-widest text-secondary-text hover:text-primary-text">Cancel</button>
                  <button type="submit" className="px-6 py-2 text-xs font-bold uppercase tracking-widest bg-primary-text text-white hover:bg-luxury-gold transition-colors">
                    {editingProduct ? 'Update Product' : 'Create Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
      {/* Tracking Modal */}
      {showTrackingModal && trackingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white max-w-md w-full p-8 relative">
            <button onClick={() => setShowTrackingModal(false)} className="absolute top-4 right-4 text-secondary-text hover:text-primary-text">
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold uppercase tracking-tighter text-primary-text mb-6 border-b border-black/10 pb-4">
              Add Tracking Details
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-secondary-text mb-2">Courier Name</label>
                <select 
                  value={courierNameInput} 
                  onChange={(e) => setCourierNameInput(e.target.value)} 
                  className="w-full border border-black/20 p-3 text-sm outline-none focus:border-luxury-gold bg-white font-bold uppercase tracking-widest cursor-pointer"
                >
                  <option value="Indian Post">Indian Post</option>
                  <option value="ST Courier">ST Courier</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-secondary-text mb-2">Tracking ID</label>
                <input 
                  type="text" 
                  value={trackingInputId} 
                  onChange={(e) => setTrackingInputId(e.target.value)} 
                  className="w-full border border-black/20 p-3 text-sm outline-none focus:border-luxury-gold font-mono"
                  placeholder="Enter Tracking ID..."
                />
              </div>
              <button 
                onClick={() => {
                  const link = courierNameInput === 'ST Courier' 
                    ? 'https://stcourier.com/' 
                    : 'https://www.indiapost.gov.in/';
                  updateOrderDetails(trackingOrder._id, { 
                    status: trackingOrder.status,
                    trackingId: trackingInputId, 
                    courierName: courierNameInput, 
                    trackingLink: link 
                  });
                  setShowTrackingModal(false);
                }}
                className="w-full bg-primary-text text-white font-bold uppercase tracking-widest text-xs py-4 hover:bg-luxury-gold transition-colors"
              >
                Save Tracking Details
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
