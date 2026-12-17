import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/apiClient';
import ProductImage from '../components/ProductImage';
import type { FavoriteItem } from '../types/customer';

export default function FavoritesPage() {
  const [items, setItems] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadFavorites = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await api.get<FavoriteItem[]>('/favorites');
        setItems(data);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load favorites.');
      } finally {
        setLoading(false);
      }
    };

    void loadFavorites();
  }, []);

  const handleRemove = async (productId: string) => {
    setError('');
    try {
      await api.delete(`/favorites/${productId}`);
      setItems((prev) => prev.filter((item) => item.productId !== productId));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to remove favorite.');
    }
  };

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Favorites</h2>
          <p className="text-sm text-gray-500">Products saved to your wishlist.</p>
        </div>
        <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-semibold text-gray-700">
          {items.length} saved
        </span>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          Loading favorites...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <p className="mb-4 text-sm text-gray-500">You have no favorite products yet.</p>
          <Link
            to="/"
            className="inline-block rounded-lg bg-saddle px-4 py-2 text-sm font-semibold text-white hover:bg-saddle-dark"
          >
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
            >
              <Link to={`/products/${item.productId}`} className="relative block aspect-16/10">
                <ProductImage src={item.imageUrl} alt={item.productName} />
                <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex justify-between gap-2">
                  <span className="rounded-full bg-gray-900/80 px-2.5 py-0.5 text-xs font-semibold text-white">
                    {item.categoryName}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      item.isInStock
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {item.isInStock ? `${item.totalStock} in stock` : 'Out of stock'}
                  </span>
                </div>
              </Link>

              <div className="flex flex-1 flex-col gap-2 p-4">
                <h3 className="text-base font-bold text-gray-900">
                  <Link to={`/products/${item.productId}`} className="hover:underline">
                    {item.productName}
                  </Link>
                </h3>

                <div className="text-lg font-bold text-slate-800">
                  ${item.basePrice.toFixed(2)}
                </div>

                <div className="mt-auto flex gap-2 pt-3">
                  <Link
                    to={`/products/${item.productId}`}
                    className="flex-1 rounded-lg bg-saddle px-3 py-2 text-center text-sm font-semibold text-white hover:bg-saddle-dark"
                  >
                    View Product
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleRemove(item.productId)}
                    className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}