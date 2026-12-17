import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/apiClient';
import ProductImage from '../components/ProductImage';
import { useAuth } from '../context/AuthContext';
import type { Category, Color, PagedResult, ProductListItem, Size } from '../types/catalog';

interface FilterState {
  search: string;
  categoryId: string;
  sizeId: string;
  colorId: string;
  minPrice: string;
  maxPrice: string;
  inStockOnly: boolean;
  sortBy: string;
}

const initialFilters: FilterState = {
  search: '',
  categoryId: '',
  sizeId: '',
  colorId: '',
  minPrice: '',
  maxPrice: '',
  inStockOnly: false,
  sortBy: 'name_asc',
};

const fieldClass =
  'rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800 focus:border-saddle focus:ring-2 focus:ring-saddle/20 focus:outline-none';

export default function CatalogPage() {
  const { user } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [sizes, setSizes] = useState<Size[]>([]);
  const [colors, setColors] = useState<Color[]>([]);

  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(initialFilters);
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [data, setData] = useState<PagedResult<ProductListItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const [cats, szs, clrs] = await Promise.all([
          api.get<Category[]>('/categories'),
          api.get<Size[]>('/sizes'),
          api.get<Color[]>('/colors'),
        ]);
        setCategories(cats);
        setSizes(szs);
        setColors(clrs);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load filter options.');
      }
    };

    void loadFilterOptions();
  }, []);

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams();
        if (appliedFilters.search.trim()) params.set('search', appliedFilters.search.trim());
        if (appliedFilters.categoryId) params.set('categoryId', appliedFilters.categoryId);
        if (appliedFilters.sizeId) params.set('sizeId', appliedFilters.sizeId);
        if (appliedFilters.colorId) params.set('colorId', appliedFilters.colorId);
        if (appliedFilters.minPrice) params.set('minPrice', appliedFilters.minPrice);
        if (appliedFilters.maxPrice) params.set('maxPrice', appliedFilters.maxPrice);
        if (appliedFilters.inStockOnly) params.set('inStockOnly', 'true');
        if (appliedFilters.sortBy) params.set('sortBy', appliedFilters.sortBy);
        params.set('page', String(page));
        params.set('pageSize', String(pageSize));

        const result = await api.get<PagedResult<ProductListItem>>(
          `/products?${params.toString()}`
        );
        setData(result);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load products.');
      } finally {
        setLoading(false);
      }
    };

    void loadProducts();
  }, [appliedFilters, page, user?.id]);

  const handleApplyFilters = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPage(1);
    setAppliedFilters(filters);
  };

  const handleResetFilters = () => {
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
    setPage(1);
  };

  const handleToggleFavorite = async (product: ProductListItem) => {
    if (!user) return;

    try {
      if (product.isFavorite) {
        await api.delete(`/favorites/${product.id}`);
      } else {
        await api.post(`/favorites/${product.id}`);
      }

      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((item) =>
                item.id === product.id ? { ...item, isFavorite: !item.isFavorite } : item
              ),
            }
          : prev
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update favorite.');
    }
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold">Western Wear Catalog</h2>
          <p className="mt-0.5 text-sm text-stone-500">
            Authentic hats, boots, denim, and frontier outerwear.
          </p>
        </div>
        {data && !loading && (
          <span className="rounded-full bg-stone-200/80 px-3 py-1 text-xs font-semibold text-stone-700">
            {data.totalCount} product{data.totalCount === 1 ? '' : 's'}
          </span>
        )}
      </div>

      <form
        onSubmit={handleApplyFilters}
        className="mb-6 space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="text"
            placeholder="Search name, description, SKU..."
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            className={`${fieldClass} sm:col-span-2`}
          />

          <select
            value={filters.categoryId}
            onChange={(e) => setFilters((prev) => ({ ...prev, categoryId: e.target.value }))}
            className={fieldClass}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.productCount})
              </option>
            ))}
          </select>

          <select
            value={filters.sizeId}
            onChange={(e) => setFilters((prev) => ({ ...prev, sizeId: e.target.value }))}
            className={fieldClass}
          >
            <option value="">All Sizes</option>
            {sizes.map((s) => (
              <option key={s.id} value={s.id}>
                Size: {s.name}
              </option>
            ))}
          </select>

          <select
            value={filters.colorId}
            onChange={(e) => setFilters((prev) => ({ ...prev, colorId: e.target.value }))}
            className={fieldClass}
          >
            <option value="">All Colors</option>
            {colors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-stone-200 pt-3">
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Min $"
            value={filters.minPrice}
            onChange={(e) => setFilters((prev) => ({ ...prev, minPrice: e.target.value }))}
            className={`${fieldClass} w-28`}
          />

          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Max $"
            value={filters.maxPrice}
            onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
            className={`${fieldClass} w-28`}
          />

          <select
            value={filters.sortBy}
            onChange={(e) => setFilters((prev) => ({ ...prev, sortBy: e.target.value }))}
            className={fieldClass}
          >
            <option value="name_asc">Sort: Name (A–Z)</option>
            <option value="name_desc">Sort: Name (Z–A)</option>
            <option value="price_asc">Sort: Price (Low to High)</option>
            <option value="price_desc">Sort: Price (High to Low)</option>
          </select>

          <label className="mr-auto flex cursor-pointer items-center gap-2 text-sm font-medium text-stone-700 select-none">
            <input
              type="checkbox"
              checked={filters.inStockOnly}
              onChange={(e) => setFilters((prev) => ({ ...prev, inStockOnly: e.target.checked }))}
              className="h-4 w-4 accent-saddle"
            />
            In stock only
          </label>

          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-saddle px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-saddle-dark"
          >
            Apply Filters
          </button>
          <button
            type="button"
            onClick={handleResetFilters}
            className="cursor-pointer rounded-lg border border-stone-300 bg-stone-50 px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-200/70"
          >
            Reset
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 shadow-sm">
          Loading catalog...
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white px-6 py-12 text-center shadow-sm">
          <h3 className="text-xl font-bold">No products found</h3>
          <p className="mt-1 mb-4 text-sm text-stone-500">
            Try adjusting or resetting your filters.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="cursor-pointer rounded-lg border border-stone-300 bg-stone-50 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-200/70"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((product) => (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md"
              >
                <Link
                  to={`/products/${product.id}`}
                  className="relative block aspect-16/10 overflow-hidden"
                >
                  <ProductImage
                    src={product.imageUrl}
                    alt={product.name}
                    category={product.categoryName}
                  />
                  <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
                    <span className="rounded-full bg-espresso/85 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-xs">
                      {product.categoryName}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        product.isInStock
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {product.isInStock ? `${product.totalStock} in stock` : 'Out of stock'}
                    </span>
                  </div>
                </Link>

                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h3 className="text-lg leading-snug font-bold">
                    <Link
                      to={`/products/${product.id}`}
                      className="text-espresso transition-colors hover:text-saddle"
                    >
                      {product.name}
                    </Link>
                  </h3>

                  <div className="text-xl font-bold text-saddle">
                    ${product.basePrice.toFixed(2)}
                  </div>

                  <div className="space-y-0.5 text-xs text-stone-500">
                    <div>
                      <span className="font-semibold text-stone-700">Sizes:</span>{' '}
                      {product.availableSizes.length > 0 ? product.availableSizes.join(', ') : '—'}
                    </div>
                    <div>
                      <span className="font-semibold text-stone-700">Colors:</span>{' '}
                      {product.availableColors.length > 0
                        ? product.availableColors.join(', ')
                        : '—'}
                    </div>
                  </div>

                  <div className="mt-auto flex gap-2 pt-3">
                    <Link
                      to={`/products/${product.id}`}
                      className="flex-1 rounded-lg bg-saddle px-3 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-saddle-dark"
                    >
                      View Details
                    </Link>
                    {user && (
                      <button
                        type="button"
                        onClick={() => void handleToggleFavorite(product)}
                        className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                          product.isFavorite
                            ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                            : 'border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-200/70'
                        }`}
                      >
                        {product.isFavorite ? '♥ Saved' : '♡ Save'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="mt-7 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="cursor-pointer rounded-lg border border-stone-300 bg-white px-3.5 py-1.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                &larr; Previous
              </button>
              <span className="text-sm text-stone-600">
                Page <strong className="text-stone-900">{data.page}</strong> of{' '}
                <strong className="text-stone-900">{data.totalPages}</strong>
              </span>
              <button
                type="button"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="cursor-pointer rounded-lg border border-stone-300 bg-white px-3.5 py-1.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next &rarr;
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}