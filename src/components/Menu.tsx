import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, X, Plus, Minus, ChevronRight, 
  MapPin, Phone, User, Send, Info
} from 'lucide-react';
import { storage } from '../services/storage';
import { Category, Product, StoreSettings, Order, OrderItem, Addon } from '../types';
import { Footer } from './Footer';

export default function Menu() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [globalAddons, setGlobalAddons] = useState<Addon[]>([]);
  const [settings, setSettings] = useState<StoreSettings>({
    whatsapp: '',
    slug: '',
    isOpen: true
  });
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  // Checkout Form
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    phone: '',
    email: '',
    birthday: '',
    address: '',
    number: '',
    zip: '',
    city: '',
    notes: ''
  });

  // Modal State
  const [modalQuantity, setModalQuantity] = useState(1);
  const [modalRemoved, setModalRemoved] = useState<string[]>([]);
  const [modalExtras, setModalExtras] = useState<Addon[]>([]);
  const [modalNotes, setModalNotes] = useState('');

  useEffect(() => {
    const loadData = async () => {
      const [cats, prods, sets, globalAds] = await Promise.all([
        storage.getCategories(),
        storage.getProducts(),
        storage.getSettings(),
        storage.getGlobalAddons()
      ]);
      setCategories(cats.sort((a, b) => a.order - b.order));
      setProducts(prods.filter(p => p.available));
      setSettings(sets);
      setGlobalAddons(globalAds);
    };
    loadData();
  }, []);

  const addToCart = () => {
    if (!selectedProduct) return;

    const extraTotal = modalExtras.reduce((sum, e) => sum + e.price, 0);
    const itemTotal = (selectedProduct.price + extraTotal) * modalQuantity;

    const newItem: OrderItem = {
      productId: selectedProduct.id,
      name: selectedProduct.name,
      quantity: modalQuantity,
      price: selectedProduct.price,
      removedIngredients: modalRemoved,
      addedExtras: modalExtras,
      specialNotes: modalNotes,
      total: itemTotal
    };

    setCart([...cart, newItem]);
    setSelectedProduct(null);
    setModalQuantity(1);
    setModalRemoved([]);
    setModalExtras([]);
    setModalNotes('');
  };

  const removeFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const updateCartItemQuantity = (index: number, delta: number) => {
    const newCart = [...cart];
    const item = newCart[index];
    const unitPrice = item.total / item.quantity;
    const newQuantity = item.quantity + delta;
    
    if (newQuantity <= 0) {
      removeFromCart(index);
    } else {
      item.quantity = newQuantity;
      item.total = unitPrice * newQuantity;
      setCart(newCart);
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.total, 0);

  const handleConfirmOrder = async () => {
    if (!customerInfo.name || !customerInfo.phone || !customerInfo.address) {
      alert('Please fill in all required fields.');
      return;
    }

    const order: Order = {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      date: new Date().toISOString(),
      customerName: customerInfo.name,
      customerPhone: customerInfo.phone,
      customerEmail: customerInfo.email,
      customerBirthday: customerInfo.birthday,
      customerAddress: customerInfo.address,
      customerNumber: customerInfo.number,
      customerZip: customerInfo.zip,
      customerCity: customerInfo.city,
      customerNotes: customerInfo.notes,
      items: cart,
      total: cartTotal,
      status: 'pending'
    };

    await storage.saveOrder(order);

    // WhatsApp Message
    let message = `*NEW ORDER*\n\n`;
    message += `*Customer Info:*\n`;
    message += `Name: ${customerInfo.name}\n`;
    message += `Phone: ${customerInfo.phone}\n`;
    message += `Email: ${customerInfo.email}\n`;
    message += `Birthday: ${customerInfo.birthday}\n`;
    message += `Address: ${customerInfo.address}, ${customerInfo.number}\n`;
    message += `City: ${customerInfo.city} - ${customerInfo.zip}\n`;
    if (customerInfo.notes) message += `Notes: ${customerInfo.notes}\n`;
    message += `\n`;
    message += `*Order Details:*\n`;
    
    cart.forEach(item => {
      message += `• [${item.quantity}x] *${item.name}*\n`;
      if (item.removedIngredients.length > 0) message += `   _No: ${item.removedIngredients.join(', ')}_\n`;
      if (item.addedExtras.length > 0) message += `   _Extra: ${item.addedExtras.map(e => e.name).join(', ')}_\n`;
      if (item.specialNotes) message += `   _Notes: ${item.specialNotes}_\n`;
    });

    message += `\n*TOTAL: $${Number(cartTotal || 0).toFixed(2)}*\n\n`;
    message += `_Enviado via Cardápio Digital_`;

    const encoded = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${settings.whatsapp.replace(/\D/g, '')}?text=${encoded}`;
    
    // iOS compatibility: use window.location.href if window.open is blocked or for better reliability
    if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      window.location.href = whatsappUrl;
    } else {
      window.open(whatsappUrl, '_blank');
    }
    
    setCart([]);
    setShowCheckout(false);
    setShowCart(false);
  };

  if (!settings.isOpen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center relative">
        <div className="flex-grow flex items-center justify-center w-full">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass p-12 rounded-3xl relative z-10 max-w-md">
            <img src="https://i.ibb.co/5Wf0nNj1/patitour-2026-03-24-T073233-172.png" alt="Logo" className="w-32 mx-auto mb-8" />
            <h1 className="text-3xl font-serif italic text-accent mb-4">Our menu is being prepared.</h1>
            <p className="text-beige/60">Come back soon!</p>
          </motion.div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen text-beige font-sans relative">
      {/* Hero */}
      <div className="px-6 pt-16 pb-12 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-transparent pointer-events-none" />
        <motion.div 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="relative z-10"
        >
          <img 
            src="https://i.ibb.co/5Wf0nNj1/patitour-2026-03-24-T073233-172.png" 
            alt="Logo" 
            className="h-48 mx-auto mb-6 drop-shadow-2xl" 
          />
          <p className="text-[10px] sm:text-xs uppercase tracking-[0.2em] sm:tracking-[0.3em] opacity-80 max-w-md mx-auto leading-relaxed font-bold">
            WHOLE FOOD | HOMEMADE FLAVOR, 100% NATURAL | SOUTH CALIFORNIA
          </p>
        </motion.div>
      </div>

      {/* Menu Sections */}
      <main className="px-6 pb-32 max-w-2xl mx-auto space-y-12">
        {categories.map(cat => {
          const catProducts = products.filter(p => p.categoryId === cat.id);
          if (catProducts.length === 0) return null;

          return (
            <section key={cat.id}>
              <h2 className="text-3xl font-serif italic text-accent mb-8 border-b border-accent/20 pb-2">{cat.name}</h2>
              <div className="space-y-6">
                {catProducts.map(prod => (
                  <motion.div 
                    key={prod.id} 
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedProduct(prod)}
                    className="glass-card rounded-2xl overflow-hidden flex cursor-pointer group"
                  >
                    <div className="w-32 h-32 flex-shrink-0">
                      {prod.image ? (
                        <img src={prod.image} alt={prod.name} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-500" />
                      ) : (
                        <div className="w-full h-full bg-white/5 flex items-center justify-center opacity-20"><ShoppingBag /></div>
                      )}
                    </div>
                      <div className="p-4 flex-grow flex flex-col justify-between min-w-0">
                        <div className="min-w-0">
                          <h3 className="font-medium text-lg mb-1 truncate">{prod.name}</h3>
                          <p className="text-xs opacity-50 line-clamp-2 h-8">{prod.description}</p>
                        </div>
                        <div className="flex justify-between items-center mt-2">
                          <span className="text-accent font-bold">${Number(prod.price || 0).toFixed(2)}</span>
                          <Plus size={18} className="text-accent" />
                        </div>
                      </div>
                  </motion.div>
                ))}
              </div>
            </section>
          );
        })}
        <Footer />
      </main>

      {/* Floating Cart Bar */}
      <AnimatePresence>
        {cart.length > 0 && !showCart && !showCheckout && !selectedProduct && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-6 left-6 right-6 z-40"
          >
            <button 
              onClick={() => setShowCart(true)}
              className="w-full bg-primary hover:bg-primary/80 py-4 rounded-full font-bold text-lg shadow-2xl flex justify-between px-8 items-center transition-all active:scale-95"
            >
              <div className="flex items-center gap-3">
                <div className="bg-black/20 px-3 py-1 rounded-full text-sm">
                  {cart.length} {cart.length === 1 ? 'item' : 'items'}
                </div>
                <span>Checkout</span>
              </div>
              <span>$ {Number(cartTotal || 0).toFixed(2)}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Product Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelectedProduct(null)} className="absolute inset-0 bg-[#28683e]/60 backdrop-blur-sm" />
            <motion.div 
              initial={{ y: '100%' }} 
              animate={{ y: 0 }} 
              exit={{ y: '100%' }} 
              className="glass-dark w-full max-w-lg rounded-t-[2.5rem] sm:rounded-[2.5rem] relative z-10 overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-8 space-y-8 overflow-y-auto">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-3xl font-serif italic text-accent mb-2">{selectedProduct.name}</h3>
                    <p className="text-beige/80 whitespace-pre-wrap leading-relaxed">{selectedProduct.description}</p>
                  </div>
                  <button onClick={() => setSelectedProduct(null)} className="p-2 glass rounded-full text-white"><X size={20} /></button>
                </div>

                {selectedProduct.ingredients && selectedProduct.ingredients.trim().length > 0 && (
                  <div>
                    <h4 className="text-xs uppercase tracking-widest opacity-50 mb-4">Remove Ingredients</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedProduct.ingredients.split(',').map(s => s.trim()).filter(s => s).map(ing => (
                        <button 
                          key={ing}
                          onClick={() => setModalRemoved(prev => prev.includes(ing) ? prev.filter(i => i !== ing) : [...prev, ing])}
                          className={`px-4 py-2 rounded-full text-sm transition-all border ${modalRemoved.includes(ing) ? 'bg-red-500/20 border-red-500/50 text-red-400 line-through' : 'glass border-white/20'}`}
                        >
                          {ing}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProduct.addons.length > 0 && (
                  <div>
                    <h4 className="text-xs uppercase tracking-widest opacity-50 mb-4">Add Extras</h4>
                    <div className="space-y-3">
                      {selectedProduct.addons.map(productAddon => {
                        // Get latest price from global addons
                        const latestAddon = globalAddons.find(a => a.id === productAddon.id) || productAddon;
                        return (
                          <button 
                            key={latestAddon.id}
                            onClick={() => setModalExtras(prev => prev.find(e => e.id === latestAddon.id) ? prev.filter(e => e.id !== latestAddon.id) : [...prev, latestAddon])}
                            className={`w-full flex justify-between items-center p-4 rounded-2xl transition-all border ${modalExtras.find(e => e.id === latestAddon.id) ? 'glass-gold border-accent/50' : 'glass border-white/10'}`}
                          >
                            <span>{latestAddon.name}</span>
                            <span className="text-accent font-bold">+$ {Number(latestAddon.price || 0).toFixed(2)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="text-xs uppercase tracking-widest opacity-50 mb-4">Special Notes</h4>
                  <textarea 
                    rows={3} 
                    value={modalNotes}
                    onChange={e => setModalNotes(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 focus:outline-none focus:border-accent resize-none"
                  />
                </div>

                <div className="flex items-center gap-4 pt-6 border-t border-white/10">
                  <div className="flex items-center gap-4 glass px-4 py-3 rounded-2xl">
                    <button onClick={() => setModalQuantity(Math.max(1, modalQuantity - 1))} className="text-accent hover:scale-110 transition-all"><Minus size={18} /></button>
                    <span className="font-bold text-lg w-6 text-center">{modalQuantity}</span>
                    <button onClick={() => setModalQuantity(modalQuantity + 1)} className="text-accent hover:scale-110 transition-all"><Plus size={18} /></button>
                  </div>
                  <button 
                    onClick={addToCart}
                    className="flex-grow bg-primary hover:bg-primary/90 py-4 rounded-2xl font-bold text-base transition-all flex justify-between px-6 items-center shadow-lg active:scale-95"
                  >
                    <span>Add to Cart</span>
                    <span className="bg-white/10 px-3 py-1 rounded-lg">$ {Number(((Number(selectedProduct.price || 0) + modalExtras.reduce((s, e) => s + Number(e.price || 0), 0)) * modalQuantity) || 0).toFixed(2)}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cart Drawer */}
      <AnimatePresence>
        {showCart && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowCart(false)} className="absolute inset-0 bg-[#28683e]/60 backdrop-blur-sm" />
            <motion.div 
              initial={{ x: '100%' }} 
              animate={{ x: 0 }} 
              exit={{ x: '100%' }} 
              className="glass-dark w-full max-w-md relative z-10 flex flex-col"
            >
              <div className="p-6 flex flex-col border-b border-white/10">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-2xl font-serif italic text-accent">Your Cart</h3>
                  <button onClick={() => setShowCart(false)} className="p-2 glass rounded-full"><X size={20} /></button>
                </div>
                <p className="text-xs text-accent/60 font-medium">Check your items before placing the order</p>
              </div>

              <div className="flex-grow overflow-y-auto p-6 space-y-4">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center opacity-30">
                    <ShoppingBag size={64} className="mb-4" />
                    <p>Your cart is empty</p>
                  </div>
                ) : (
                  cart.map((item, idx) => (
                    <div key={idx} className="glass p-4 rounded-2xl relative">
                      <div className="flex justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2 bg-white/10 rounded-lg p-1">
                            <button onClick={() => updateCartItemQuantity(idx, -1)} className="p-1 hover:bg-white/10 rounded"><Minus size={12} /></button>
                            <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                            <button onClick={() => updateCartItemQuantity(idx, 1)} className="p-1 hover:bg-white/10 rounded"><Plus size={12} /></button>
                          </div>
                          <span className="font-bold">{item.name}</span>
                        </div>
                        <span className="text-accent">$ {Number(item.total || 0).toFixed(2)}</span>
                      </div>
                      {item.removedIngredients.length > 0 && <p className="text-xs text-red-400">No: {item.removedIngredients.join(', ')}</p>}
                      {item.addedExtras.length > 0 && <p className="text-xs text-green-400">Extra: {item.addedExtras.map(e => e.name).join(', ')}</p>}
                      {item.specialNotes && <p className="text-xs opacity-50 italic mt-1">"{item.specialNotes}"</p>}
                    </div>
                  ))
                )}
              </div>

              {cart.length > 0 && (
                <div className="p-6 glass border-t border-white/10 space-y-4">
                  <div className="flex justify-between text-xl font-bold">
                    <span>Total</span>
                    <span className="text-accent">$ {Number(cartTotal || 0).toFixed(2)}</span>
                  </div>
                  <button 
                    onClick={() => setShowCheckout(true)}
                    className="w-full bg-accent text-primary hover:bg-accent/90 py-5 rounded-2xl font-bold text-lg transition-all shadow-xl active:scale-95"
                  >
                    Checkout
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Checkout Modal */}
      <AnimatePresence>
        {showCheckout && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowCheckout(false)} className="absolute inset-0 bg-[#28683e]/80 backdrop-blur-md" />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.9, opacity: 0 }} 
              className="glass p-8 rounded-[2.5rem] w-full max-w-lg relative z-10 max-h-[90vh] overflow-y-auto"
            >
              <div className="mb-8">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-3xl font-serif italic text-accent">Checkout</h3>
                  <button onClick={() => setShowCheckout(false)} className="p-2 glass rounded-full"><X size={20} /></button>
                </div>
                <div className="glass p-4 rounded-2xl border-accent/20 mb-4">
                  <h4 className="text-lg font-serif italic text-accent mb-1">Check Your Order</h4>
                  <p className="text-xs opacity-70">Please review your items and details before confirming.</p>
                </div>
                <div className="glass p-4 rounded-2xl border-accent/20">
                  <p className="text-sm font-medium text-accent mb-1">Thank you for your order!</p>
                  <p className="text-[10px] opacity-60">Final confirmation and delivery fee will be arranged directly via WhatsApp.</p>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs uppercase tracking-widest opacity-50 font-bold">Your Items</h4>
                  {cart.map((item, index) => (
                    <div key={index} className="bg-white/5 p-4 rounded-2xl border border-white/5">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-grow">
                          <h5 className="font-medium text-sm">{item.name}</h5>
                          {item.removedIngredients.length > 0 && (
                            <p className="text-[10px] text-red-400">No: {item.removedIngredients.join(', ')}</p>
                          )}
                          {item.addedExtras.length > 0 && (
                            <p className="text-[10px] text-green-400">Extras: {item.addedExtras.map(e => e.name).join(', ')}</p>
                          )}
                        </div>
                        <span className="text-accent font-bold text-sm ml-4">${Number(item.total || 0).toFixed(2)}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => updateCartItemQuantity(index, -1)}
                          className="p-1.5 glass rounded-lg hover:bg-white/10 transition-all"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                        <button 
                          onClick={() => updateCartItemQuantity(index, 1)}
                          className="p-1.5 glass rounded-lg hover:bg-white/10 transition-all"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30" size={18} />
                    <input 
                      type="text" 
                      placeholder="Full Name"
                      value={customerInfo.name}
                      onChange={e => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-4 focus:outline-none focus:border-accent text-white placeholder:text-white/30"
                    />
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30" size={18} />
                    <input 
                      type="tel" 
                      placeholder="Phone (WhatsApp)"
                      value={customerInfo.phone}
                      onChange={e => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-4 focus:outline-none focus:border-accent text-white placeholder:text-white/30"
                    />
                  </div>
                  <div className="relative">
                    <Send className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30" size={18} />
                    <input 
                      type="email" 
                      placeholder="Email Address"
                      value={customerInfo.email}
                      onChange={e => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-4 focus:outline-none focus:border-accent text-white placeholder:text-white/30"
                    />
                  </div>
                  <div className="relative">
                    <Info className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30" size={18} />
                    <input 
                      type="text" 
                      placeholder="Birthday (MM/DD)"
                      value={customerInfo.birthday}
                      onChange={e => {
                        let val = e.target.value.replace(/\D/g, '');
                        if (val.length > 4) val = val.slice(0, 4);
                        if (val.length > 2) {
                          val = val.slice(0, 2) + '/' + val.slice(2);
                        }
                        setCustomerInfo({ ...customerInfo, birthday: val });
                      }}
                      maxLength={5}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-4 focus:outline-none focus:border-accent text-white placeholder:text-white/30"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2 relative">
                      <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30" size={18} />
                      <input 
                        type="text" 
                        placeholder="Street/Avenue"
                        value={customerInfo.address}
                        onChange={e => setCustomerInfo({ ...customerInfo, address: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-4 focus:outline-none focus:border-accent text-white placeholder:text-white/30"
                      />
                    </div>
                    <input 
                      type="text" 
                      placeholder="No/Apt"
                      value={customerInfo.number}
                      onChange={e => setCustomerInfo({ ...customerInfo, number: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-4 focus:outline-none focus:border-accent text-white placeholder:text-white/30"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <input 
                      type="text" 
                      placeholder="Zip Code"
                      value={customerInfo.zip}
                      onChange={e => setCustomerInfo({ ...customerInfo, zip: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-4 focus:outline-none focus:border-accent text-white placeholder:text-white/30"
                    />
                    <input 
                      type="text" 
                      placeholder="City"
                      value={customerInfo.city}
                      onChange={e => setCustomerInfo({ ...customerInfo, city: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-4 focus:outline-none focus:border-accent text-white placeholder:text-white/30"
                    />
                  </div>
                  <textarea 
                    rows={2}
                    placeholder="Special Notes (Optional)"
                    value={customerInfo.notes}
                    onChange={e => setCustomerInfo({ ...customerInfo, notes: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-4 focus:outline-none focus:border-accent resize-none text-white placeholder:text-white/30"
                  />
                </div>

                <div className="bg-accent/10 border border-accent/20 p-6 rounded-3xl space-y-2">
                  <div className="flex justify-between opacity-60 text-sm">
                    <span>Subtotal</span>
                    <span>$ {Number(cartTotal || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xl font-bold text-accent">
                    <span>Total</span>
                    <span>$ {Number(cartTotal || 0).toFixed(2)}</span>
                  </div>
                </div>

                <button 
                  onClick={handleConfirmOrder}
                  className="w-full bg-accent hover:bg-accent/80 py-6 rounded-2xl font-bold text-lg text-primary transition-all flex items-center justify-center gap-3 shadow-2xl active:scale-95"
                >
                  <Send size={20} /> PLACE ORDER VIA WHATSAPP
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
