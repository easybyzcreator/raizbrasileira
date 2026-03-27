import { 
  collection, 
  getDocs, 
  addDoc, 
  setDoc, 
  doc, 
  query, 
  orderBy, 
  deleteDoc,
  getDoc
} from 'firebase/firestore';
import { db } from '../firebase';
import { Category, Product, Order, StoreSettings, Addon } from '../types';

const COLLECTIONS = {
  CATEGORIES: 'categories',
  PRODUCTS: 'products',
  ORDERS: 'orders',
  SETTINGS: 'settings',
  ADDONS: 'addons',
};

export const storage = {
  // Addons (Global Sides)
  getGlobalAddons: async (): Promise<Addon[]> => {
    const snapshot = await getDocs(collection(db, COLLECTIONS.ADDONS));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Addon));
  },
  saveGlobalAddon: async (addon: Addon) => {
    const { id, ...data } = addon;
    await setDoc(doc(db, COLLECTIONS.ADDONS, id), data);
  },
  deleteGlobalAddon: async (id: string) => {
    await deleteDoc(doc(db, COLLECTIONS.ADDONS, id));
  },

  // Categories
  getCategories: async (): Promise<Category[]> => {
    const q = query(collection(db, COLLECTIONS.CATEGORIES), orderBy('order', 'asc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
  },
  saveCategory: async (category: Category) => {
    const { id, ...data } = category;
    await setDoc(doc(db, COLLECTIONS.CATEGORIES, id), data);
  },
  deleteCategory: async (id: string) => {
    await deleteDoc(doc(db, COLLECTIONS.CATEGORIES, id));
  },

  // Products
  getProducts: async (): Promise<Product[]> => {
    const snapshot = await getDocs(collection(db, COLLECTIONS.PRODUCTS));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
  },
  saveProduct: async (product: Product) => {
    const { id, ...data } = product;
    await setDoc(doc(db, COLLECTIONS.PRODUCTS, id), data);
  },
  deleteProduct: async (id: string) => {
    await deleteDoc(doc(db, COLLECTIONS.PRODUCTS, id));
  },

  // Orders
  getOrders: async (): Promise<Order[]> => {
    const q = query(collection(db, COLLECTIONS.ORDERS), orderBy('date', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
  },
  saveOrder: async (order: Order) => {
    const { id, ...data } = order;
    await setDoc(doc(db, COLLECTIONS.ORDERS, id), data);
  },

  // Settings
  getSettings: async (): Promise<StoreSettings> => {
    const docRef = doc(db, COLLECTIONS.SETTINGS, 'main');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as StoreSettings;
    }
    const defaultSettings: StoreSettings = {
      whatsapp: '+15550000000',
      slug: 'raiz-brasileira',
      isOpen: true,
      adminPassword: '1234'
    };
    await setDoc(docRef, defaultSettings);
    return defaultSettings;
  },
  saveSettings: async (settings: StoreSettings) => {
    await setDoc(doc(db, COLLECTIONS.SETTINGS, 'main'), settings);
  }
};
