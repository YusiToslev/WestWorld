import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../../api/apiClient';
import type {
  Category,
  Color,
  PagedResult,
  ProductDetail,
  ProductListItem,
  ProductVariant,
  Size,
} from '../../types/catalog';
import type { ProductInput, VariantInput } from '../../types/admin';

const inputClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-saddle focus:ring-2 focus:ring-saddle/20 focus:outline-none';

const emptyProductForm = {
  name: '',
  description: '',
  basePrice: '',
  imageUrl: '/images/products/placeholder.jpg',
  categoryId: '',
};

const emptyVariantForm = {
  sizeId: '',
  colorId: '',
  stockQuantity: '10',
  sku: '',
};

export default function ProductsManager() {
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sizes, setSizes] = useState<Size[]>([]);
  const [colors, setColors] = useState<Color[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Product form state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState(emptyProductForm);
  const [savingProduct, setSavingProduct] = useState(false);

  // Selected product for variant management
  const [selectedProduct, setSelectedProduct] = useState<ProductDetail | null>(null);
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [variantForm, setVariantForm] = useState(emptyVariantForm);
  const [savingVariant, setSavingVariant] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [productsPage, cats, szs, clrs] = await Promise.all([
        api.get<PagedResult<ProductListItem>>('/products?page=1&pageSize=50'),
        api.get<Category[]>('/categories'),
        api.get<Size[]>('/sizes'),
        api.get<Color[]>('/colors'),
      ]);
      setProducts(productsPage.items);
      setCategories(cats);
      setSizes(szs);
      setColors(clrs);

      setProductForm((prev) => ({
        ...prev,
        categoryId: prev.categoryId || cats[0]?.id || '',
      }));
      setVariantForm((prev) => ({
        ...prev,
        sizeId: prev.sizeId || szs[0]?.id || '',
        colorId: prev.colorId || clrs[0]?.id || '',
      }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load catalog data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const refreshSelectedProduct = async (productId: string) => {
    const detail = await api.get<ProductDetail>(`/products/${productId}`);
    setSelectedProduct(detail);
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProductForm({
      ...emptyProductForm,
      categoryId: categories[0]?.id || '',
    });
  };

  const handleEditProduct = async (productId: string) => {
    setError('');
    setNotice('');
    try {
      const detail = await api.get<ProductDetail>(`/products/${productId}`);
      setEditingProductId(detail.id);
      setProductForm({
        name: detail.name,
        description: detail.description,
        basePrice: String(detail.basePrice),
        imageUrl: detail.imageUrl,
        categoryId: detail.categoryId,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load product.');
    }
  };

  const handleSaveProduct = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSavingProduct(true);

    const payload: ProductInput = {
      name: productForm.name.trim(),
      description: productForm.description.trim(),
      basePrice: Number(productForm.basePrice),
      imageUrl: productForm.imageUrl.trim(),
      categoryId: productForm.categoryId,
    };

    try {
      if (editingProductId) {
        await api.put<ProductDetail>(`/products/${editingProductId}`, payload);
        setNotice('Product updated.');
        if (selectedProduct?.id === editingProductId) {
          await refreshSelectedProduct(editingProductId);
        }
      } else {
        const created = await api.post<ProductDetail>('/products', payload);
        setNotice(`Product "${created.name}" created. You can now add variants to it.`);
        setSelectedProduct(created);
      }

      resetProductForm();
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product: ProductListItem) => {
    if (!window.confirm(`Delete product "${product.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/products/${product.id}`);
      if (selectedProduct?.id === product.id) setSelectedProduct(null);
      if (editingProductId === product.id) resetProductForm();
      setNotice('Product deleted.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete product.');
    }
  };

  const handleManageVariants = async (productId: string) => {
    setError('');
    setNotice('');
    setEditingVariantId(null);
    setVariantForm({
      sizeId: sizes[0]?.id || '',
      colorId: colors[0]?.id || '',
      stockQuantity: '10',
      sku: '',
    });
    try {
      await refreshSelectedProduct(productId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load product variants.');
    }
  };

  const handleEditVariant = (variant: ProductVariant) => {
    setEditingVariantId(variant.id);
    setVariantForm({
      sizeId: variant.sizeId,
      colorId: variant.colorId,
      stockQuantity: String(variant.stockQuantity),
      sku: variant.sku,
    });
  };

  const resetVariantForm = () => {
    setEditingVariantId(null);
    setVariantForm({
      sizeId: sizes[0]?.id || '',
      colorId: colors[0]?.id || '',
      stockQuantity: '10',
      sku: '',
    });
  };

  const handleSaveVariant = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedProduct) return;

    setError('');
    setNotice('');
    setSavingVariant(true);

    const payload: VariantInput = {
      sizeId: variantForm.sizeId,
      colorId: variantForm.colorId,
      stockQuantity: Number(variantForm.stockQuantity),
      sku: variantForm.sku.trim(),
    };

    try {
      if (editingVariantId) {
        await api.put(
          `/products/${selectedProduct.id}/variants/${editingVariantId}`,
          payload
        );
        setNotice('Variant updated.');
      } else {
        await api.post(`/products/${selectedProduct.id}/variants`, payload);
        setNotice('Variant added.');
      }

      resetVariantForm();
      await Promise.all([refreshSelectedProduct(selectedProduct.id), loadAll()]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save variant.');
    } finally {
      setSavingVariant(false);
    }
  };

  const handleDeleteVariant = async (variant: ProductVariant) => {
    if (!selectedProduct) return;
    if (!window.confirm(`Delete variant SKU "${variant.sku}"?`)) return;

    setError('');
    setNotice('');
    try {
      await api.delete(`/products/${selectedProduct.id}/variants/${variant.id}`);
      if (editingVariantId === variant.id) resetVariantForm();
      setNotice('Variant deleted.');
      await Promise.all([refreshSelectedProduct(selectedProduct.id), loadAll()]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete variant.');
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Create / Edit Product Form */}
      <form
        onSubmit={handleSaveProduct}
        className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
      >
        <h3 className="mb-3 text-base font-bold text-gray-900">
          {editingProductId ? 'Edit Product' : 'Create New Product'}
        </h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            placeholder="Product Name"
            value={productForm.name}
            onChange={(e) => setProductForm((prev) => ({ ...prev, name: e.target.value }))}
            required
            className={inputClass}
          />
          <select
            value={productForm.categoryId}
            onChange={(e) => setProductForm((prev) => ({ ...prev, categoryId: e.target.value }))}
            required
            className={inputClass}
          >
            <option value="">Select Category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Base Price ($)"
            value={productForm.basePrice}
            onChange={(e) => setProductForm((prev) => ({ ...prev, basePrice: e.target.value }))}
            required
            className={inputClass}
          />
          <input
            placeholder="Image URL"
            value={productForm.imageUrl}
            onChange={(e) => setProductForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
            required
            className={inputClass}
          />
        </div>

        <textarea
          rows={2}
          placeholder="Product Description"
          value={productForm.description}
          onChange={(e) => setProductForm((prev) => ({ ...prev, description: e.target.value }))}
          required
          className={`${inputClass} mt-3`}
        />

        <div className="mt-3 flex gap-2">
          <button
            type="submit"
            disabled={savingProduct}
            className="cursor-pointer rounded-lg bg-saddle px-4 py-2 text-sm font-semibold text-white hover:bg-saddle-dark disabled:opacity-50"
          >
            {savingProduct
              ? 'Saving...'
              : editingProductId
                ? 'Update Product'
                : 'Create Product'}
          </button>
          {editingProductId && (
            <button
              type="button"
              onClick={resetProductForm}
              className="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* Variant Management Drawer for Selected Product */}
      {selectedProduct && (
        <section className="rounded-xl border-2 border-slate-300 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-gray-900">
                Variants for: {selectedProduct.name}
              </h3>
              <p className="text-xs text-gray-500">
                Total stock: {selectedProduct.totalStock} &middot; {selectedProduct.variants.length}{' '}
                variant(s)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
            >
              Close Variants
            </button>
          </div>

          <form
            onSubmit={handleSaveVariant}
            className="mb-4 grid grid-cols-1 gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <select
              value={variantForm.sizeId}
              onChange={(e) => setVariantForm((prev) => ({ ...prev, sizeId: e.target.value }))}
              required
              className={inputClass}
            >
              <option value="">Size</option>
              {sizes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={variantForm.colorId}
              onChange={(e) => setVariantForm((prev) => ({ ...prev, colorId: e.target.value }))}
              required
              className={inputClass}
            >
              <option value="">Color</option>
              {colors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              type="number"
              min={0}
              max={10000}
              placeholder="Stock Qty"
              value={variantForm.stockQuantity}
              onChange={(e) =>
                setVariantForm((prev) => ({ ...prev, stockQuantity: e.target.value }))
              }
              required
              className={inputClass}
            />

            <input
              placeholder="SKU (e.g. WW-HAT-010-M-BLK)"
              value={variantForm.sku}
              onChange={(e) => setVariantForm((prev) => ({ ...prev, sku: e.target.value }))}
              required
              className={inputClass}
            />

            <div className="flex gap-1.5">
              <button
                type="submit"
                disabled={savingVariant}
                className="flex-1 cursor-pointer rounded-lg bg-saddle px-3 py-2 text-xs font-semibold text-white hover:bg-saddle-dark disabled:opacity-50"
              >
                {editingVariantId ? 'Save' : 'Add Variant'}
              </button>
              {editingVariantId && (
                <button
                  type="button"
                  onClick={resetVariantForm}
                  className="cursor-pointer rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {selectedProduct.variants.length === 0 ? (
            <p className="text-sm text-gray-500">No variants added yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="px-3 py-2">Size</th>
                    <th className="px-3 py-2">Color</th>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2">Stock</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {selectedProduct.variants.map((v) => (
                    <tr key={v.id}>
                      <td className="px-3 py-2 font-medium">{v.sizeName}</td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-3 w-3 rounded-full border border-black/25"
                            style={{ backgroundColor: v.colorHexCode }}
                          />
                          {v.colorName}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-xs text-gray-600">{v.sku}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            v.stockQuantity === 0
                              ? 'bg-red-100 text-red-800'
                              : v.stockQuantity <= 5
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {v.stockQuantity}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditVariant(v)}
                            className="cursor-pointer rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteVariant(v)}
                            className="cursor-pointer rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                          >
                            Delete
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
      )}

      {/* Products Table */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-center text-sm text-gray-500">Loading products...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Total Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-semibold text-gray-900">{p.name}</td>
                    <td className="px-4 py-3 text-gray-600">{p.categoryName}</td>
                    <td className="px-4 py-3">${p.basePrice.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          p.isInStock
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {p.totalStock}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleManageVariants(p.id)}
                          className="cursor-pointer rounded bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                        >
                          Variants
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleEditProduct(p.id)}
                          className="cursor-pointer rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(p)}
                          className="cursor-pointer rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          Delete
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
    </div>
  );
}