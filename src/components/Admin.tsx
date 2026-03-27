import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, Trash2, Edit2, Save, X, Image as ImageIcon, 
  Settings, ShoppingBag, Users, LogOut, ChevronRight,
  Download, Calendar, CheckCircle, XCircle, Eye, Copy,
  PlusCircle, List, Phone
} from 'lucide-react';
import { storage } from '../services/storage';
import { Category, Product, StoreSettings, Order, Addon } from '../types';
import { Footer } from './Footer';
import * as XLSX from 'xlsx';

export default function Admin() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem('isLoggedIn') === 'true');
  const [password, setPassword] = useState('');
  const [activeTab, setActiveTab] = useState<'menu' | 'orders' | 'crm' | 'settings' | 'addons'>('menu');
  const [expandedOrders, setExpandedOrders] = useState<string[]>([]);
  const [crmFilter, setCrmFilter] = useState<'all' | 'birthday'>('all');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [globalAddons, setGlobalAddons] = useState<Addon[]>([]);
  const [settings, setSettings] = useState<StoreSettings>({
    whatsapp: '',
    slug: '',
    isOpen: true,
    adminPassword: '1234'
  });
  
  // Modals
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingGlobalAddon, setEditingGlobalAddon] = useState<Addon | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const loadData = async () => {
      // Clear any large image data from localStorage that might have caused QuotaExceededError
      Object.keys(localStorage).forEach(key => {
        try {
          const item = localStorage.getItem(key);
          if (item && item.length > 100000 && item.includes('data:image')) {
            localStorage.removeItem(key);
          }
        } catch (e) {
          // Ignore errors
        }
      });

      if (isAuthenticated) {
        try {
          const [cats, prods, ords, sets, globalAds] = await Promise.all([
            storage.getCategories(),
            storage.getProducts(),
            storage.getOrders(),
            storage.getSettings(),
            storage.getGlobalAddons()
          ]);
          setCategories(cats);
          setProducts(prods);
          setOrders(ords);
          setSettings(sets);
          setGlobalAddons(globalAds);
        } catch (error) {
          console.error('Erro ao carregar dados:', error);
          alert('Erro ao carregar dados do servidor. Verifique sua conexão.');
        }
      }
    };
    loadData();
  }, [isAuthenticated]);

  useEffect(() => {
    const loadSettings = async () => {
      const sets = await storage.getSettings();
      setSettings(sets);
    };
    loadSettings();
  }, []);

  const handleLogin = () => {
    if (password === settings.adminPassword) {
      setIsAuthenticated(true);
      localStorage.setItem('isLoggedIn', 'true');
    } else {
      alert('Senha incorreta!');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('isLoggedIn');
  };

  const handleSaveSettings = async (newSettings: StoreSettings) => {
    setSettings(newSettings);
    await storage.saveSettings(newSettings);
  };

  const handleAddCategory = async () => {
    const newCat: Category = {
      id: Date.now().toString(),
      name: 'Nova Categoria',
      order: categories.length
    };
    await storage.saveCategory(newCat);
    setCategories([...categories, newCat]);
  };

  const handleDeleteCategory = async (id: string) => {
    await storage.deleteCategory(id);
    setCategories(categories.filter(c => c.id !== id));
  };

  const handleUpdateCategory = async (cat: Category) => {
    await storage.saveCategory(cat);
    setCategories(categories.map(c => c.id === cat.id ? cat : c));
    setEditingCategory(null);
  };

  const handleAddGlobalAddon = async () => {
    const newAddon: Addon = {
      id: Date.now().toString(),
      name: 'Novo Acompanhamento',
      price: 0
    };
    setEditingGlobalAddon(newAddon);
  };

  const handleDeleteGlobalAddon = async (id: string) => {
    await storage.deleteGlobalAddon(id);
    setGlobalAddons(globalAddons.filter(a => a.id !== id));
  };

  const handleSaveGlobalAddon = async (addon: Addon) => {
    try {
      // Ensure price is a number
      const formattedAddon = {
        ...addon,
        price: Number(addon.price.toString().replace(',', '.')) || 0
      };
      await storage.saveGlobalAddon(formattedAddon);
      const exists = globalAddons.find(a => a.id === addon.id);
      if (exists) {
        setGlobalAddons(globalAddons.map(a => a.id === addon.id ? formattedAddon : a));
      } else {
        setGlobalAddons([...globalAddons, formattedAddon]);
      }
      setEditingGlobalAddon(null);
    } catch (error) {
      console.error('Erro ao salvar acompanhamento:', error);
      alert('Erro ao salvar acompanhamento. Verifique sua conexão ou permissões.');
    }
  };

  const handleAddProduct = () => {
    setEditingProduct({
      id: Date.now().toString(),
      name: '',
      description: '',
      price: 0,
      categoryId: categories[0]?.id || '',
      available: true,
      image: '',
      ingredients: '',
      addons: []
    });
  };

  const handleSaveProduct = async (prod: Product) => {
    if (!prod.name) {
      alert('Por favor, insira o nome do produto.');
      return;
    }
    
    try {
      // Ensure price is a number and handle comma replacement
      const formattedProd = {
        ...prod,
        price: Number(prod.price.toString().replace(',', '.')) || 0,
        addons: prod.addons.map(a => ({
          ...a,
          price: Number(a.price.toString().replace(',', '.')) || 0
        }))
      };

      await storage.saveProduct(formattedProd);
      const exists = products.find(p => p.id === prod.id);
      if (exists) {
        setProducts(products.map(p => p.id === prod.id ? formattedProd : p));
      } else {
        setProducts([...products, formattedProd]);
      }
      setEditingProduct(null);
    } catch (error) {
      console.error('Erro ao salvar produto:', error);
      alert('Erro ao salvar produto. Verifique sua conexão ou permissões.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    await storage.deleteProduct(id);
    setProducts(products.filter(p => p.id !== id));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size before processing (optional but good)
    if (file.size > 10 * 1024 * 1024) { // 10MB limit for source
       alert('Imagem muito grande. Escolha uma imagem menor que 10MB.');
       return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Fill background with white for JPEGs
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
        }
        
        // Quality 0.6 to ensure it's well under 500kb
        const base64 = canvas.toDataURL('image/jpeg', 0.6);
        callback(base64);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const exportToExcel = () => {
    const filteredOrders = orders.filter(o => {
      if (!startDate || !endDate) return true;
      const date = new Date(o.date);
      const start = new Date(startDate + 'T00:00:00');
      const end = new Date(endDate + 'T23:59:59');
      return date >= start && date <= end;
    });

    const data = filteredOrders.map(o => ({
      ID: o.id,
      Data: o.date,
      Cliente: o.customerName,
      WhatsApp: o.customerPhone,
      Endereço: o.customerAddress,
      CEP: o.customerZip,
      Cidade: o.customerCity,
      Total: `$${Number(o.total || 0).toFixed(2)}`,
      Itens: o.items.map(i => `${i.quantity}x ${i.name}`).join('; ')
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Pedidos");
    XLSX.writeFile(wb, "raiz_brasileira_pedidos.xlsx");
  };

  const printTickets = () => {
    const filteredOrders = orders.filter(o => {
      if (!startDate || !endDate) return true;
      const date = new Date(o.date);
      const start = new Date(startDate + 'T00:00:00');
      const end = new Date(endDate + 'T23:59:59');
      return date >= start && date <= end;
    });

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    let content = `
      <html>
        <head>
          <title>Comandas - Raiz Brasileira</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; padding: 20px; background: #f0f0f0; }
            .ticket { background: white; padding: 20px; margin-bottom: 20px; border: 1px dashed #ccc; max-width: 400px; margin-left: auto; margin-right: auto; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
            .header { text-align: center; border-bottom: 1px solid #eee; padding-bottom: 10px; margin-bottom: 10px; }
            .info { font-size: 14px; margin-bottom: 10px; }
            .item { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 5px; }
            .extras { font-size: 12px; color: #666; margin-left: 15px; margin-bottom: 5px; }
            .total { border-top: 1px solid #eee; padding-top: 10px; margin-top: 10px; font-weight: bold; text-align: right; }
            @media print { body { background: white; padding: 0; } .ticket { box-shadow: none; border: 1px dashed #000; page-break-inside: avoid; } }
          </style>
        </head>
        <body>
    `;

    filteredOrders.forEach(o => {
      content += `
        <div class="ticket">
          <div class="header">
            <strong>RAIZ BRASILEIRA</strong><br/>
            Pedido: ${o.id}<br/>
            ${new Date(o.date).toLocaleString('pt-BR')}
          </div>
          <div class="info">
            <strong>Cliente:</strong> ${o.customerName}<br/>
            <strong>WhatsApp:</strong> ${o.customerPhone}<br/>
            <strong>Endereço:</strong> ${o.customerAddress}, ${o.customerNumber}<br/>
            ${o.customerCity} - ${o.customerZip}
          </div>
          <div class="items">
            ${o.items.map(item => `
              <div class="item">
                <span>${item.quantity}x ${item.name}</span>
                <span>$${Number(item.total || 0).toFixed(2)}</span>
              </div>
              ${item.removedIngredients.length > 0 ? `<div class="extras">Sem: ${item.removedIngredients.join(', ')}</div>` : ''}
              ${item.addedExtras.length > 0 ? `<div class="extras">Extras: ${item.addedExtras.map(e => e.name).join(', ')}</div>` : ''}
              ${item.specialNotes ? `<div class="extras">Obs: ${item.specialNotes}</div>` : ''}
            `).join('')}
          </div>
          <div class="total">TOTAL: $${Number(o.total || 0).toFixed(2)}</div>
        </div>
      `;
    });

    content += `
          <script>window.print();</script>
        </body>
      </html>
    `;

    printWindow.document.write(content);
    printWindow.document.close();
  };

  const toggleOrderExpansion = (id: string) => {
    setExpandedOrders(prev => 
      prev.includes(id) ? prev.filter(oid => oid !== id) : [...prev, id]
    );
  };

  const isBirthdayThisWeek = (birthdayStr: string) => {
    if (!birthdayStr) return false;
    try {
      const [day, month] = birthdayStr.split('/').map(Number);
      const now = new Date();
      const bday = new Date(now.getFullYear(), month - 1, day);
      
      // Check if birthday is within 7 days from now
      const diffTime = bday.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return diffDays >= 0 && diffDays <= 7;
    } catch (e) {
      return false;
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 relative">
        <div className="flex-grow flex items-center justify-center w-full">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass p-8 rounded-2xl w-full max-w-md relative z-10 text-center"
          >
            <img src="https://i.ibb.co/5Wf0nNj1/patitour-2026-03-24-T073233-172.png" alt="Logo" className="w-32 mx-auto mb-8" />
            <h1 className="text-2xl font-serif italic text-accent mb-6">Acesso Administrativo</h1>
            <input 
              type="password" 
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 mb-4 focus:outline-none focus:border-accent"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            />
            <button 
              onClick={handleLogin}
              className="w-full bg-primary hover:bg-primary/80 text-white font-medium py-3 rounded-lg transition-all"
            >
              Entrar
            </button>
          </motion.div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen text-beige font-sans flex flex-col md:flex-row">
      {/* Sidebar */}
      <div className="w-full md:w-64 glass-dark border-r border-white/10 p-6 flex flex-col">
        <img src="https://i.ibb.co/5Wf0nNj1/patitour-2026-03-24-T073233-172.png" alt="Logo" className="w-24 mb-12" />
        
        <nav className="space-y-2 flex-grow">
          <button 
            onClick={() => setActiveTab('menu')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'menu' ? 'bg-primary text-white' : 'hover:bg-white/5'}`}
          >
            <ShoppingBag size={20} /> Cardápio
          </button>
          <button 
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'orders' ? 'bg-primary text-white' : 'hover:bg-white/5'}`}
          >
            <Calendar size={20} /> Pedidos
          </button>
          <button 
            onClick={() => setActiveTab('crm')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'crm' ? 'bg-primary text-white' : 'hover:bg-white/5'}`}
          >
            <Users size={20} /> Clientes
          </button>
          <button 
            onClick={() => setActiveTab('addons')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'addons' ? 'bg-primary text-white' : 'hover:bg-white/5'}`}
          >
            <List size={20} /> Acompanhamentos
          </button>
          <button 
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'settings' ? 'bg-primary text-white' : 'hover:bg-white/5'}`}
          >
            <Settings size={20} /> Configurações
          </button>
        </nav>

        <button 
          onClick={handleLogout}
          className="mt-auto flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-red-500/20 text-red-400 transition-all"
        >
          <LogOut size={20} /> Sair
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-grow p-6 md:p-12 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-between items-center mb-12">
            <h2 className="text-3xl font-serif italic text-accent">
              {activeTab === 'menu' && 'Gerenciar Cardápio'}
              {activeTab === 'orders' && 'Histórico de Pedidos'}
              {activeTab === 'crm' && 'Lista de Clientes'}
              {activeTab === 'addons' && 'Gerenciar Acompanhamentos'}
              {activeTab === 'settings' && 'Configurações da Loja'}
            </h2>
            
            {activeTab === 'menu' && (
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowPreview(true)}
                  className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-6 py-2 rounded-full transition-all"
                >
                  <Eye size={18} /> Ver Cardápio
                </button>
                <button 
                  onClick={handleAddProduct}
                  className="flex items-center gap-2 bg-primary hover:bg-primary/80 px-6 py-2 rounded-full transition-all"
                >
                  <Plus size={18} /> Novo Produto
                </button>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="flex gap-4">
                <button 
                  onClick={printTickets}
                  className="flex items-center gap-2 bg-accent/20 hover:bg-accent/30 text-accent px-6 py-2 rounded-full transition-all border border-accent/30"
                >
                  <List size={18} /> Imprimir Comandas
                </button>
                <button 
                  onClick={exportToExcel}
                  className="flex items-center gap-2 bg-green-600 hover:bg-green-700 px-6 py-2 rounded-full transition-all"
                >
                  <Download size={18} /> Exportar Excel
                </button>
              </div>
            )}

            {activeTab === 'addons' && (
              <button 
                onClick={handleAddGlobalAddon}
                className="flex items-center gap-2 bg-primary hover:bg-primary/80 px-6 py-2 rounded-full transition-all"
              >
                <Plus size={18} /> Novo Acompanhamento
              </button>
            )}
          </div>

          {/* Tab Content */}
          {activeTab === 'menu' && (
            <div className="space-y-12">
              {/* Categories Section */}
              <section>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-serif italic opacity-70">Categorias</h3>
                  <button onClick={handleAddCategory} className="text-accent hover:underline flex items-center gap-1">
                    <Plus size={16} /> Adicionar Categoria
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {categories.map(cat => (
                    <div key={cat.id} className="glass p-4 rounded-xl flex justify-between items-center">
                      <span className="font-medium">{cat.name}</span>
                      <div className="flex gap-2">
                        <button onClick={() => setEditingCategory(cat)} className="text-white/50 hover:text-accent"><Edit2 size={16} /></button>
                        <button onClick={() => handleDeleteCategory(cat.id)} className="text-white/50 hover:text-red-400"><Trash2 size={16} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Products Section */}
              <section>
                <h3 className="text-xl font-serif italic opacity-70 mb-6">Produtos</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {products.map(prod => (
                    <div key={prod.id} className="glass-card rounded-2xl overflow-hidden flex flex-col">
                      <div className="h-48 bg-white/5 relative">
                        {prod.image ? (
                          <img src={prod.image} alt={prod.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-white/20"><ImageIcon size={48} /></div>
                        )}
                        <div className="absolute top-4 right-4 flex gap-2">
                          <button onClick={() => setEditingProduct(prod)} className="p-2 glass rounded-full text-white hover:text-accent"><Edit2 size={18} /></button>
                          <button onClick={() => handleDeleteProduct(prod.id)} className="p-2 glass rounded-full text-white hover:text-red-400"><Trash2 size={18} /></button>
                        </div>
                      </div>
                      <div className="p-6">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="text-lg font-medium">{prod.name}</h4>
                          <span className="text-accent font-bold">${Number(prod.price || 0).toFixed(2)}</span>
                        </div>
                        <p className="text-sm opacity-60 line-clamp-2 mb-4 whitespace-pre-wrap">{prod.description}</p>
                        <div className="flex justify-between items-center mt-auto">
                          <span className="text-xs bg-white/10 px-3 py-1 rounded-full">
                            {categories.find(c => c.id === prod.categoryId)?.name || 'Sem Categoria'}
                          </span>
                          <div className={`flex items-center gap-2 text-xs ${prod.available ? 'text-green-400' : 'text-red-400'}`}>
                            <div className={`w-2 h-2 rounded-full ${prod.available ? 'bg-green-400' : 'bg-red-400'}`} />
                            {prod.available ? 'Disponível' : 'Indisponível'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end gap-4 mb-8 glass p-6 rounded-2xl">
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-widest opacity-50">Data Início</label>
                  <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:outline-none focus:border-accent" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs uppercase tracking-widest opacity-50">Data Fim</label>
                  <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:outline-none focus:border-accent" />
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      // The filtering is already reactive, but this button provides feedback
                      alert('Filtro aplicado com sucesso!');
                    }}
                    className="bg-accent text-primary px-6 py-2 rounded-lg font-bold text-sm hover:opacity-80 transition-all"
                  >
                    Filtrar Pedidos
                  </button>
                  {(startDate || endDate) && (
                    <button 
                      onClick={() => {
                        setStartDate('');
                        setEndDate('');
                      }}
                      className="bg-white/10 text-white px-4 py-2 rounded-lg text-sm hover:bg-white/20 transition-all"
                    >
                      Limpar
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                {orders.filter(o => {
                  if (!startDate || !endDate) return true;
                  const date = new Date(o.date);
                  const start = new Date(startDate + 'T00:00:00');
                  const end = new Date(endDate + 'T23:59:59');
                  return date >= start && date <= end;
                }).reverse().map(order => {
                  const isExpanded = expandedOrders.includes(order.id);
                  return (
                    <div key={order.id} className="glass rounded-2xl overflow-hidden">
                      <div 
                        onClick={() => toggleOrderExpansion(order.id)}
                        className="p-6 cursor-pointer hover:bg-white/5 transition-all flex justify-between items-center"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`p-2 rounded-full transition-all ${isExpanded ? 'rotate-90 text-accent' : 'opacity-30'}`}>
                            <ChevronRight size={20} />
                          </div>
                          <div>
                            <h4 className="text-lg font-medium">{order.customerName}</h4>
                            <p className="text-sm opacity-50">{new Date(order.date).toLocaleString('pt-BR')}</p>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-6">
                          <div>
                            <span className="text-2xl font-bold text-accent">${Number(order.total || 0).toFixed(2)}</span>
                            <p className="text-[10px] opacity-30 uppercase tracking-widest">ID: {order.id}</p>
                          </div>
                        </div>
                      </div>
                      
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden border-t border-white/10"
                          >
                            <div className="p-6 bg-black/20 space-y-6">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                  <h5 className="text-xs uppercase tracking-widest opacity-50 font-bold">Informações do Cliente</h5>
                                  <div className="space-y-2 text-sm">
                                    <p><span className="opacity-50">WhatsApp:</span> {order.customerPhone}</p>
                                    <p><span className="opacity-50">E-mail:</span> {order.customerEmail || 'N/A'}</p>
                                    <p><span className="opacity-50">Aniversário:</span> {order.customerBirthday || 'N/A'}</p>
                                    <p><span className="opacity-50">Endereço:</span> {order.customerAddress}, {order.customerNumber}</p>
                                    <p><span className="opacity-50">Cidade/CEP:</span> {order.customerCity} - {order.customerZip}</p>
                                    {order.customerNotes && <p className="bg-accent/10 p-3 rounded-xl border border-accent/20 italic">"{order.customerNotes}"</p>}
                                  </div>
                                </div>
                                <div className="space-y-4">
                                  <h5 className="text-xs uppercase tracking-widest opacity-50 font-bold">Itens do Pedido</h5>
                                  <div className="space-y-2">
                                    {order.items.map((item, idx) => (
                                      <div key={idx} className="bg-white/5 p-4 rounded-xl text-sm border border-white/5">
                                        <div className="flex justify-between font-bold mb-1">
                                          <span>{item.quantity}x {item.name}</span>
                                          <span className="text-accent">${Number(item.total || 0).toFixed(2)}</span>
                                        </div>
                                        {item.removedIngredients.length > 0 && (
                                          <p className="text-xs text-red-400">Sem: {item.removedIngredients.join(', ')}</p>
                                        )}
                                        {item.addedExtras.length > 0 && (
                                          <p className="text-xs text-green-400">Extras: {item.addedExtras.map(e => e.name).join(', ')}</p>
                                        )}
                                        {item.specialNotes && (
                                          <p className="text-[10px] opacity-50 italic mt-1">Obs: {item.specialNotes}</p>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'crm' && (
            <div className="space-y-6">
              <div className="flex gap-4 mb-4">
                <button 
                  onClick={() => setCrmFilter('all')}
                  className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${crmFilter === 'all' ? 'bg-accent text-primary' : 'bg-white/5 hover:bg-white/10'}`}
                >
                  Todos os Clientes
                </button>
                <button 
                  onClick={() => setCrmFilter('birthday')}
                  className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${crmFilter === 'birthday' ? 'bg-accent text-primary' : 'bg-white/5 hover:bg-white/10'}`}
                >
                  Aniversariantes da Semana
                </button>
              </div>

              <div className="glass rounded-2xl overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-white/5 text-xs uppercase tracking-widest opacity-50">
                    <tr>
                      <th className="px-6 py-4">Nome</th>
                      <th className="px-6 py-4">WhatsApp</th>
                      <th className="px-6 py-4">Aniversário</th>
                      <th className="px-6 py-4">Cidade</th>
                      <th className="px-6 py-4 text-right">Pedidos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {Array.from(new Set(orders.map(o => o.customerPhone)))
                      .filter((phone: string) => {
                        if (crmFilter === 'all') return true;
                        const lastOrder = orders.filter(o => o.customerPhone === phone).pop();
                        return lastOrder && isBirthdayThisWeek(lastOrder.customerBirthday);
                      })
                      .map((phone: string) => {
                        const customerOrders = orders.filter(o => o.customerPhone === phone);
                        const lastOrder = customerOrders[customerOrders.length - 1];
                        return (
                          <tr key={phone} className="hover:bg-white/5 transition-all">
                            <td className="px-6 py-4">
                              <div className="font-medium">{lastOrder.customerName}</div>
                              <div className="text-[10px] opacity-30">{lastOrder.customerEmail}</div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                {phone}
                                <a 
                                  href={`https://wa.me/${phone.replace(/\D/g, '')}`} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  className="text-green-400 hover:scale-110 transition-all"
                                >
                                  <Phone size={14} />
                                </a>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm">{lastOrder.customerBirthday || '-'}</td>
                            <td className="px-6 py-4 text-sm">{lastOrder.customerCity}</td>
                            <td className="px-6 py-4 text-right font-bold text-accent">{customerOrders.length}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'addons' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {globalAddons.map(addon => (
                <div key={addon.id} className="glass p-6 rounded-2xl flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-lg">{addon.name}</h4>
                    <p className="text-accent font-medium">${Number(addon.price || 0).toFixed(2)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setEditingGlobalAddon(addon)} className="p-2 glass rounded-full text-white hover:text-accent"><Edit2 size={18} /></button>
                    <button onClick={() => handleDeleteGlobalAddon(addon.id)} className="p-2 glass rounded-full text-white hover:text-red-400"><Trash2 size={18} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="max-w-2xl space-y-8">
              {/* Menu Online Status Card */}
              <div className="bg-white p-8 rounded-[2rem] shadow-xl">
                <h2 className="text-2xl md:text-3xl font-serif text-[#28683e] mb-1">Seu Cardápio Digital está Online!</h2>
                <p className="text-gray-400 text-sm md:text-base mb-8">Compartilhe o link abaixo com seus clientes:</p>
                
                <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6">
                  <div className="flex-grow bg-[#f4f7f5] p-5 md:p-6 rounded-2xl w-full overflow-hidden">
                    <code className="text-[#28683e] font-mono break-all text-xs md:text-sm block">
                      {window.location.origin}/#/order/{settings.slug}
                    </code>
                  </div>
                  <button 
                    onClick={() => {
                      const url = `${window.location.origin}/#/order/${settings.slug}`;
                      navigator.clipboard.writeText(url);
                      alert('Link Copiado!');
                    }}
                    className="whitespace-nowrap text-accent font-bold tracking-widest text-xs md:text-sm hover:opacity-80 transition-all py-2"
                  >
                    COPIAR LINK
                  </button>
                </div>
              </div>

              <div className="glass p-8 rounded-2xl space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-2">WhatsApp para Pedidos (+1...)</label>
                  <input 
                    type="text" 
                    value={settings.whatsapp}
                    onChange={e => setSettings({ ...settings, whatsapp: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Slug do Link (raiz-brasileira)</label>
                  <input 
                    type="text" 
                    value={settings.slug}
                    onChange={e => setSettings({ ...settings, slug: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-accent"
                  />
                </div>
                <button 
                  onClick={async () => {
                    await handleSaveSettings(settings);
                    alert('Configurações salvas com sucesso!');
                  }}
                  className="w-full bg-primary hover:bg-primary/80 py-4 rounded-xl font-bold transition-all shadow-lg flex items-center justify-center gap-2"
                >
                  <Save size={20} /> Salvar Configurações
                </button>

                <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                  <div>
                    <h4 className="font-medium">Status da Loja</h4>
                    <p className="text-xs opacity-50">{settings.isOpen ? 'Loja Aberta' : 'Loja Fechada'}</p>
                  </div>
                  <button 
                    onClick={() => handleSaveSettings({ ...settings, isOpen: !settings.isOpen })}
                    className={`w-14 h-8 rounded-full relative transition-all ${settings.isOpen ? 'bg-primary' : 'bg-white/20'}`}
                  >
                    <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${settings.isOpen ? 'right-1' : 'left-1'}`} />
                  </button>
                </div>
              </div>

              <div className="glass p-8 rounded-2xl space-y-6">
                <h3 className="text-xl font-serif italic text-accent">Segurança</h3>
                <div>
                  <label className="block text-sm font-medium mb-2">Alterar Senha do Admin</label>
                  <div className="flex gap-4">
                    <input 
                      type="password" 
                      className="flex-grow bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-accent"
                      id="newPassword"
                    />
                    <button 
                      onClick={() => {
                        const val = (document.getElementById('newPassword') as HTMLInputElement).value;
                        if (val) handleSaveSettings({ ...settings, adminPassword: val });
                      }}
                      className="bg-primary px-6 py-3 rounded-lg font-medium"
                    >
                      Salvar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        <Footer />
      </div>

      {/* Category Modal */}
      <AnimatePresence>
        {editingCategory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditingCategory(null)} className="absolute inset-0 bg-[#28683e]/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass p-8 rounded-2xl w-full max-w-md relative z-10">
              <h3 className="text-2xl font-serif italic text-accent mb-6">Editar Categoria</h3>
              <div className="space-y-4">
                <input 
                  type="text" 
                  value={editingCategory.name}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-accent"
                />
                <button 
                  onClick={() => handleUpdateCategory(editingCategory)}
                  className="w-full bg-primary py-3 rounded-lg font-medium"
                >
                  Salvar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Product Modal */}
      <AnimatePresence>
        {editingProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditingProduct(null)} className="absolute inset-0 bg-[#28683e]/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass p-8 rounded-3xl w-full max-w-2xl relative z-10 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-serif italic text-accent">Editar Produto</h3>
                <button onClick={() => setEditingProduct(null)} className="text-white/50 hover:text-white"><X /></button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="aspect-video bg-white/5 rounded-2xl relative overflow-hidden group">
                    {editingProduct.image ? (
                      <img src={editingProduct.image} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/20"><ImageIcon size={48} /></div>
                    )}
                    <label className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-all cursor-pointer">
                      <span className="bg-white text-black px-4 py-2 rounded-full text-sm font-bold">Trocar Imagem</span>
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, (base64) => setEditingProduct({ ...editingProduct, image: base64 }))} />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-widest opacity-50 mb-2">Nome</label>
                    <input type="text" value={editingProduct.name} onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-accent" />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-widest opacity-50 mb-2">Preço ($)</label>
                    <input 
                      type="text" 
                      value={editingProduct.price} 
                      onChange={e => setEditingProduct({ ...editingProduct, price: e.target.value as any })} 
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-accent" 
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-widest opacity-50 mb-2">Categoria</label>
                    <select value={editingProduct.categoryId} onChange={e => setEditingProduct({ ...editingProduct, categoryId: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-accent">
                      {categories.map(c => <option key={c.id} value={c.id} className="bg-black">{c.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-xs uppercase tracking-widest opacity-50 mb-2">Descrição</label>
                    <textarea rows={3} value={editingProduct.description} onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-accent resize-none" />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-widest opacity-50 mb-2">Ingredientes (separados por vírgula)</label>
                    <textarea 
                      rows={3}
                      value={editingProduct.ingredients} 
                      onChange={e => setEditingProduct({ ...editingProduct, ingredients: e.target.value })} 
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-accent resize-none" 
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-xs uppercase tracking-widest opacity-50">ACOMPANHAMENTOS (SIDES)</label>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                      {globalAddons.map((addon) => {
                        const isSelected = editingProduct.addons.some(a => a.id === addon.id);
                        return (
                          <div 
                            key={addon.id} 
                            onClick={() => {
                              const newAddons = isSelected 
                                ? editingProduct.addons.filter(a => a.id !== addon.id)
                                : [...editingProduct.addons, addon];
                              setEditingProduct({ ...editingProduct, addons: newAddons });
                            }}
                            className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${isSelected ? 'bg-primary/20 border border-primary/50' : 'bg-white/5 border border-white/10'}`}
                          >
                            <span className="text-sm">{addon.name}</span>
                            <span className="text-xs font-bold text-accent">${Number(addon.price || 0).toFixed(2)}</span>
                          </div>
                        );
                      })}
                      {globalAddons.length === 0 && (
                        <p className="text-xs opacity-40 italic">Nenhum acompanhamento cadastrado.</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-4 bg-white/5 rounded-xl">
                    <input type="checkbox" checked={editingProduct.available} onChange={e => setEditingProduct({ ...editingProduct, available: e.target.checked })} className="w-5 h-5 accent-primary" />
                    <span className="text-sm font-medium">Disponível para Venda</span>
                  </div>
                </div>
              </div>

              <div className="mt-12">
                <button onClick={() => handleSaveProduct(editingProduct)} className="w-full bg-primary hover:bg-primary/80 py-4 rounded-2xl font-bold text-lg transition-all">Salvar Produto</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Global Addon Modal */}
      <AnimatePresence>
        {editingGlobalAddon && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditingGlobalAddon(null)} className="absolute inset-0 bg-[#28683e]/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass p-8 rounded-2xl w-full max-w-md relative z-10">
              <h3 className="text-2xl font-serif italic text-accent mb-6">Editar Acompanhamento</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-widest opacity-50 mb-2">Nome</label>
                  <input 
                    type="text" 
                    value={editingGlobalAddon.name}
                    onChange={(e) => setEditingGlobalAddon({ ...editingGlobalAddon, name: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-widest opacity-50 mb-2">Preço ($)</label>
                  <input 
                    type="text" 
                    value={editingGlobalAddon.price}
                    onChange={(e) => setEditingGlobalAddon({ ...editingGlobalAddon, price: e.target.value as any })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 focus:outline-none focus:border-accent"
                  />
                </div>
                <button 
                  onClick={() => handleSaveGlobalAddon(editingGlobalAddon)}
                  className="w-full bg-primary py-3 rounded-lg font-medium"
                >
                  Salvar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {showPreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowPreview(false)} className="absolute inset-0 bg-[#28683e]/80 backdrop-blur-md" />
            
            <motion.div 
              initial={{ y: 100, opacity: 0 }} 
              animate={{ y: 0, opacity: 1 }} 
              exit={{ y: 100, opacity: 0 }} 
              className="relative z-10 w-[375px] h-[812px] bg-green-900 rounded-[3rem] border-[8px] border-white/10 overflow-hidden shadow-2xl flex flex-col"
            >
              {/* Close Button Only */}
              <button 
                onClick={() => setShowPreview(false)}
                className="absolute top-6 right-6 z-20 p-2 glass rounded-full text-white hover:bg-white/20 transition-all"
              >
                <X size={20} />
              </button>

              <div className="flex-grow relative">
                <iframe src="/order" className="w-full h-full border-none" />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
