import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/apiClient';
import ProductImage from '../components/ProductImage';
import { useAuth } from '../context/AuthContext';
import type { ProductDetail } from '../types/catalog';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!id) return;

    const loadProduct = async () => {
      setLoading(true);
      setError('');

      try {
        const result = await api.get<ProductDetail>(`/products/${id}`);
        setProduct(result);

        const firstInStock = result.variants.find((v) => v.isInStock);
        setSelectedVariantId(firstInStock?.id ?? result.variants[0]?.id ?? '');
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load product.');
      } finally {
        setLoading(false);
      }
    };

    void loadProduct();
  }, [id, user?.id]);

  const selectedVariant = product?.variants.find((v) => v.id === selectedVariantId) ?? null;

  const handleToggleFavorite = async () => {
    if (!product) return;
    if (!user) {
      navigate('/login');
      return;
    }

    setError('');
    try {
      if (product.isFavorite) {
        await api.delete(`/favorites/${product.id}`);
      } else {
        await api.post(`/favorites/${product.id}`);
      }
      setProduct((prev) => (prev ? { ...prev, isFavorite: !prev.isFavorite } : prev));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update favorite.');
    }
  };

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    if (!user) {
      navigate('/login');
      return;
    }

    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      await api.post('/cart/items', {
        productVariantId: selectedVariant.id,
        quantity,
      });
      setSuccess(
        `Added ${quantity} x ${product?.name} (${selectedVariant.sizeName} / ${selectedVariant.colorName}) to your cart.`
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add item to cart.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 shadow-sm">
        Loading product...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error || 'Product not found.'}
        </div>
        <Link
          to="/"
          className="inline-block rounded-lg border border-stone-300 bg-stone-50 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-200/70"
        >
          &larr; Back to Catalog
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4">
        <Link to="/" className="text-sm font-semibold text-saddle hover:underline">
          &larr; Back to Catalog
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{success}</span>
          <Link
            to="/cart"
            className="rounded-lg bg-saddle px-3 py-1.5 text-xs font-semibold text-white hover:bg-saddle-dark"
          >
            View Cart &rarr;
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm lg:col-span-5">
          <div className="aspect-4/3">
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              category={product.categoryName}
            />
          </div>
          <div className="flex items-center justify-between border-t border-stone-200 px-4 py-3">
            <span className="rounded-full bg-stone-200/80 px-2.5 py-0.5 text-xs font-semibold text-stone-800">
              {product.categoryName}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                product.isInStock
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {product.isInStock ? `${product.totalStock} total in stock` : 'Out of stock'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-3xl leading-tight font-bold">{product.name}</h2>
            <button
              type="button"
              onClick={() => void handleToggleFavorite()}
              className={`shrink-0 cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
                product.isFavorite
                  ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                  : 'border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-200/70'
              }`}
            >
              {product.isFavorite ? '♥ Saved' : '♡ Save'}
            </button>
          </div>

          <div className="mt-2 text-2xl font-bold text-saddle">
            ${product.basePrice.toFixed(2)}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-stone-600">{product.description}</p>

          <hr className="my-5 border-stone-200" />

          <h3 className="mb-3 text-lg font-bold">Choose Size &amp; Color</h3>

          {product.variants.length === 0 ? (
            <p className="text-sm text-stone-500">
              No variants are available for this product yet.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {product.variants.map((variant) => {
                  const isSelected = variant.id === selectedVariantId;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQuantity(1);
                        setSuccess('');
                      }}
                      className={`flex cursor-pointer flex-col gap-1.5 rounded-lg border p-3 text-left transition-all ${
                        isSelected
                          ? 'border-saddle bg-slate-100 ring-2 ring-saddle/20'
                          : 'border-stone-200 bg-stone-50/70 hover:border-saddle/60 hover:bg-white'
                      } ${!variant.isInStock ? 'opacity-65' : ''}`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-bold text-stone-900">
                          Size {variant.sizeName}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            !variant.isInStock
                              ? 'bg-red-100 text-red-800'
                              : variant.stockQuantity <= 5
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {variant.isInStock ? `${variant.stockQuantity} left` : 'Sold out'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-stone-700">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/25"
                          style={{ backgroundColor: variant.colorHexCode }}
                        />
                        <span>{variant.colorName}</span>
                      </div>

                      <div className="text-xs text-stone-400">SKU: {variant.sku}</div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-stone-200 pt-4">
                <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
                  Qty:
                  <input
                    type="number"
                    min={1}
                    max={selectedVariant?.stockQuantity || 1}
                    value={quantity}
                    disabled={!selectedVariant?.isInStock}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-20 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-saddle focus:ring-2 focus:ring-saddle/20 focus:outline-none disabled:opacity-50"
                  />
                </label>

                <button
                  type="button"
                  disabled={!selectedVariant || !selectedVariant.isInStock || submitting}
                  onClick={() => void handleAddToCart()}
                  className="flex-1 cursor-pointer rounded-lg bg-saddle px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-saddle-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? 'Adding to Cart...'
                    : !selectedVariant?.isInStock
                      ? 'Variant Out of Stock'
                      : `Add to Cart — $${(product.basePrice * quantity).toFixed(2)}`}
                </button>
              </div>

              {!user && (
                <p className="mt-3 text-sm text-stone-500">
                  <Link to="/login" className="font-semibold text-saddle hover:underline">
                    Sign in
                  </Link>{' '}
                  to add items to your cart or wishlist.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}