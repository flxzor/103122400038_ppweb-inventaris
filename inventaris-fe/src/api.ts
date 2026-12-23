import type { Category, Product, ProductInput } from "./types";
import { clearSession, getToken, UNAUTHORIZED_EVENT } from "./auth";

const BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "/api";

export interface AuthResponse {
  accessToken: string;
  user: { id: string; email: string };
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  // Endpoint /auth/* tidak membutuhkan token
  const token = path.startsWith("/auth/") ? null : getToken();

  const headers: Record<string, string> = {};
  if (options?.body) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    // Token ada tetapi ditolak (kedaluwarsa/tidak valid): hapus sesi, kembali ke login
    if (res.status === 401 && token) {
      clearSession();
      const message = "Sesi berakhir, silakan login lagi";
      window.dispatchEvent(
        new CustomEvent(UNAUTHORIZED_EVENT, { detail: message }),
      );
      throw new Error(message);
    }

    let message = `Error ${res.status}`;
    try {
      const body = await res.json();
      const m = body.message?.message ?? body.message;
      message = Array.isArray(m) ? m.join(", ") : String(m);
    } catch {
      // respons error bukan JSON, pakai pesan bawaan
    }
    if (res.status === 429) {
      message = "Terlalu banyak permintaan, coba lagi sebentar lagi";
    }
    throw new Error(message);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

interface ProductFilter {
  search?: string;
  categoryId?: string;
  lowStock?: boolean;
}

export const api = {
  register: (email: string, password: string) =>
    request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  getCategories: () => request<Category[]>("/categories"),
  createCategory: (name: string) =>
    request<Category>("/categories", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
  deleteCategory: (id: string) =>
    request<void>(`/categories/${id}`, { method: "DELETE" }),

  getProducts: (f: ProductFilter) => {
    const params = new URLSearchParams();
    if (f.search) params.set("search", f.search);
    if (f.categoryId) params.set("categoryId", f.categoryId);
    if (f.lowStock) params.set("lowStock", "true");
    const qs = params.toString();
    return request<Product[]>(`/products${qs ? `?${qs}` : ""}`);
  },
  createProduct: (data: ProductInput) =>
    request<Product>("/products", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateProduct: (id: string, data: ProductInput) =>
    request<Product>(`/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteProduct: (id: string) =>
    request<void>(`/products/${id}`, { method: "DELETE" }),

  chat: (message: string) =>
    request<{ reply: string }>("/ai/chat", {
      method: "POST",
      body: JSON.stringify({ message }),
    }),
};
