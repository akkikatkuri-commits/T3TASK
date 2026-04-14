export interface User {
  id: number;
  email: string;
  displayName: string;
  role: 'customer' | 'admin';
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  stock: number;
  rating: number;
}

export interface Order {
  id: number;
  userId: number;
  total: number;
  status: 'pending' | 'shipped' | 'delivered' | 'cancelled';
  addressLine: string;
  city: string;
  state: string;
  zipCode: string;
  paymentMethod: string;
  upiId?: string;
  createdAt: string;
}

export interface CartItem extends Product {
  quantity: number;
}
