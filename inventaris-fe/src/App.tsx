import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "./api";
import AuthPage from "./AuthPage";
import ChatBot from "./ChatBot";
import { clearSession, getEmail, getToken, UNAUTHORIZED_EVENT } from "./auth";
import type { Category, Product, ProductInput } from "./types";
import "./App.css";
import "./auth.css";

function Inventory({
  email,
  onLogout,
}: {
  email: string | null;
  onLogout: () => void;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Form kategori
  const [categoryName, setCategoryName] = useState("");

  // Filter produk
  const [search, setSearch] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Form produk (tambah / edit)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productName, setProductName] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const loadCategories = useCallback(async () => {
    try {
      const data = await api.getCategories();
      setCategories(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat kategori");
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getProducts({
        search: search || undefined,
        categoryId: filterCategoryId || undefined,
        lowStock: lowStockOnly || undefined,
      });
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat produk");
    } finally {
      setLoading(false);
    }
  }, [search, filterCategoryId, lowStockOnly]);

  useEffect(() => {
    let active = true;
    api
      .getCategories()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat kategori");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    api
      .getProducts({
        search: search || undefined,
        categoryId: filterCategoryId || undefined,
        lowStock: lowStockOnly || undefined,
      })
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat produk");
        }
      });
    return () => {
      active = false;
    };
  }, [search, filterCategoryId, lowStockOnly]);

  function refreshAll() {
    void loadProducts();
    void loadCategories();
  }

  function resetProductForm() {
    setEditingId(null);
    setProductName("");
    setSku("");
    setPrice("");
    setStock("");
    setCategoryId("");
  }

  async function handleAddCategory(e: FormEvent) {
    e.preventDefault();
    if (!categoryName.trim()) return;
    setError("");
    try {
      await api.createCategory(categoryName.trim());
      setCategoryName("");
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah kategori");
    }
  }

  async function handleDeleteCategory(id: string) {
    setError("");
    try {
      await api.deleteCategory(id);
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus kategori");
    }
  }

  async function handleSubmitProduct(e: FormEvent) {
    e.preventDefault();
    setError("");

    const payload: ProductInput = {
      name: productName.trim(),
      sku: sku.trim(),
      price: Number(price),
      stock: Number(stock),
      categoryId,
    };

    try {
      if (editingId) {
        await api.updateProduct(editingId, payload);
      } else {
        await api.createProduct(payload);
      }
      resetProductForm();
      await Promise.all([loadProducts(), loadCategories()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan produk");
    }
  }

  function handleStartEdit(product: Product) {
    setEditingId(product.id);
    setProductName(product.name);
    setSku(product.sku);
    setPrice(String(product.price));
    setStock(String(product.stock));
    setCategoryId(product.categoryId);
    setError("");
  }

  async function handleDeleteProduct(id: string) {
    setError("");
    try {
      await api.deleteProduct(id);
      if (editingId === id) resetProductForm();
      await Promise.all([loadProducts(), loadCategories()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus produk");
    }
  }

  return (
    <div className="container">
      <div className="topbar">
        <h1>Inventaris Toko</h1>
        <div className="row">
          {email && <span className="muted">{email}</span>}
          <button className="secondary" onClick={onLogout}>
            Logout
          </button>
        </div>
      </div>

      {error && (
        <div className="error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="secondary"
            onClick={() => setError("")}
          >
            Tutup
          </button>
        </div>
      )}

      <section className="card">
        <h2>Kategori</h2>
        <form className="row" onSubmit={handleAddCategory}>
          <input
            type="text"
            placeholder="Nama kategori baru"
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
            required
          />
          <button type="submit">Tambah</button>
        </form>

        {categories.length === 0 ? (
          <p className="muted">Belum ada kategori.</p>
        ) : (
          <ul className="category-list">
            {categories.map((c) => (
              <li key={c.id} className="category-chip">
                <span>
                  {c.name}
                  {c._count ? ` (${c._count.products})` : ""}
                </span>
                <button
                  type="button"
                  className="danger small"
                  onClick={() => handleDeleteCategory(c.id)}
                >
                  Hapus
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>{editingId ? "Edit Produk" : "Tambah Produk"}</h2>
        <form className="product-form" onSubmit={handleSubmitProduct}>
          <input
            type="text"
            placeholder="Nama produk"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            required
          />
          <input
            type="text"
            placeholder="SKU (mis. MIE-001)"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            maxLength={100}
            required
          />
          <input
            type="number"
            placeholder="Harga"
            min={0}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
          <input
            type="number"
            placeholder="Stok"
            min={0}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            required
          />
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            <option value="">Pilih kategori...</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="row">
            <button type="submit">{editingId ? "Simpan" : "Tambah"}</button>
            {editingId && (
              <button
                type="button"
                className="secondary"
                onClick={resetProductForm}
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Daftar Produk</h2>
        <div className="filters">
          <input
            type="text"
            placeholder="Cari produk..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            value={filterCategoryId}
            onChange={(e) => setFilterCategoryId(e.target.value)}
          >
            <option value="">Semua kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
            />
            Stok menipis (&le; 5)
          </label>
        </div>

        {loading ? (
          <p className="muted">Memuat produk...</p>
        ) : products.length === 0 ? (
          <p className="muted">Tidak ada produk.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>SKU</th>
                  <th>Kategori</th>
                  <th>Harga</th>
                  <th>Stok</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.sku}</td>
                    <td>{p.category?.name ?? "-"}</td>
                    <td>Rp {p.price.toLocaleString("id-ID")}</td>
                    <td className={p.stock <= 5 ? "low-stock" : undefined}>
                      {p.stock}
                    </td>
                    <td>
                      <div className="row">
                        <button
                          type="button"
                          className="secondary small"
                          onClick={() => handleStartEdit(p)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="danger small"
                          onClick={() => handleDeleteProduct(p.id)}
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <ChatBot onDataChanged={refreshAll} />
    </div>
  );
}

function App() {
  const [token, setToken] = useState<string | null>(getToken);
  const [email, setEmail] = useState<string | null>(getEmail);
  const [notice, setNotice] = useState("");

  // api.ts mengirim event ini bila server membalas 401 pada request ber-token
  useEffect(() => {
    function handleUnauthorized(e: Event) {
      setToken(null);
      setEmail(null);
      setNotice((e as CustomEvent<string>).detail);
    }
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () =>
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  function handleAuthenticated(newToken: string, newEmail: string) {
    setToken(newToken);
    setEmail(newEmail);
    setNotice("");
  }

  function handleLogout() {
    clearSession();
    setToken(null);
    setEmail(null);
    setNotice("");
  }

  if (!token) {
    return <AuthPage notice={notice} onAuthenticated={handleAuthenticated} />;
  }
  return <Inventory email={email} onLogout={handleLogout} />;
}

export default App;
