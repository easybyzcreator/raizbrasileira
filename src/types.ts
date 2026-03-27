export interface Category {
  id: string;
  name: string;
  order: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  available: boolean;
  image: string; // Base64
  ingredients: string; // Comma-separated string
  addons: Addon[];
}

export interface Addon {
  id: string;
  name: string;
  price: number;
}

export interface Order {
  id: string;
  date: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerBirthday: string;
  customerAddress: string;
  customerNumber: string;
  customerZip: string;
  customerCity: string;
  customerNotes: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'completed';
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  removedIngredients: string[];
  addedExtras: Addon[];
  specialNotes: string;
  total: number;
}

export interface StoreSettings {
  whatsapp: string;
  slug: string;
  isOpen: boolean;
  adminPassword?: string;
}
