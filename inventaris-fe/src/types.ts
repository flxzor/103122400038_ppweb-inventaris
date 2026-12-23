export interface Category {
  id: string;
  name: string;
  _count?: {
    products: number;
  };
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  categoryId: string;
  category?: Category;
}

export interface ProductInput {
  name: string;
  sku: string;
  price: number;
  stock: number;
  categoryId: string;
}
