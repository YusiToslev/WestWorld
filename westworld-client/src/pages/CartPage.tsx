import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/apiClient';
import type { Address, Cart, OrderDetail } from '../types/customer';

export default function CartPage() {
  const navigate = useNavigate();

  const [cart, setCart] = useState<Cart | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');

  const [loading, setLoading] = useState(true);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState<string[]>([]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const [cartData, addressData] = await Promise.all([
          api.get<Cart>('/cart'),
          api.get<Address[]>('/addresses'),
        ]);
        setCart(cartData);
        setAddresses(addressData);
        if (addressData.length > 0) {
          setSelectedAddressId(addressData[0].id);
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load shopping cart.');
      } finally {
        setLoading(false);
      }
    };

    void loadData();
  }, []);

  const handleUpdateQuantity = async (cartItemId: string, newQuantity: number) => {
    setError('');
    setErrorDetails([]);
    setBusyItemId(cartItemId);
    try {
      const updated = await api.put<Cart>(`/cart/items/${cartItemId}`, {
        quantity: newQuantity,
      });
      setCart(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update quantity.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemoveItem = async (cartItemId: string) => {
    setError('');
    setErrorDetails([]);
    setBusyItemId(cartItemId);
    try {
      const updated = await api.delete<Cart>(`/cart/items/${cartItemId}`);
      setCart(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to remove item.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleClearCart = async () => {
    setError('');
    setErrorDetails([]);
    try {
      await api.delete('/cart');
      setCart({ items: [], totalItems: 0, subtotal: 0, hasStockIssues: false });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to clear cart.');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      setError('Please select a shipping address.');
      return;
    }

    setError('');
    setErrorDetails([]);
    setPlacingOrder(true);
    try {
      const order = await api.post<OrderDetail>('/orders', {
        shippingAddressId: selectedAddressId,
      });
      navigate('/orders', { state: { newOrderId: order.id } });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setErrorDetails(err.details);
      } else {
        setError('Failed to place order.');
      }
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
        Loading cart...
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Shopping Cart</h2>
          <p className="text-sm text-gray-500">
            Review items and choose a shipping address to place your order.
          </p>
        </div>

        {cart && cart.items.length > 0 && (
          <button
            type="button"
            onClick={() => void handleClearCart()}
            className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Clear Cart
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <div className="font-medium">{error}</div>
          {errorDetails.length > 0 && (
            <ul className="mt-1.5 list-disc pl-5 text-xs">
              {errorDetails.map((d, idx) => (
                <li key={idx}>{d}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!cart || cart.items.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <p className="mb-4 text-sm text-gray-500">Your shopping cart is empty.</p>
          <Link
            to="/"
            className="inline-block rounded-lg bg-saddle px-4 py-2 text-sm font-semibold text-white hover:bg-saddle-dark"
          >
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {cart.items.map((item) => {
              const isBusy = busyItemId === item.id;
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
                >
                  <div className="min-w-50 flex-1">
                    <Link
                      to={`/products/${item.productId}`}
                      className="text-base font-bold text-gray-900 hover:underline"
                    >
                      {item.productName}
                    </Link>

                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-600">
                      <span>Size: {item.sizeName}</span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-3 w-3 rounded-full border border-black/25"
                          style={{ backgroundColor: item.colorHexCode }}
                        />
                        {item.colorName}
                      </span>
                      <span className="text-gray-400">SKU: {item.sku}</span>
                    </div>

                    <div className="mt-1 text-sm text-gray-600">
                      ${item.unitPrice.toFixed(2)} each &middot;{' '}
                      <span className="text-xs text-gray-500">
                        {item.availableStock} available
                      </span>
                    </div>

                    {!item.isStockSufficient && (
                      <div className="mt-1.5 text-xs font-semibold text-red-700">
                        Insufficient stock: only {item.availableStock} left. Lower quantity or
                        remove this item.
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleUpdateQuantity(item.id, item.quantity - 1)}
                        className="h-8 w-8 cursor-pointer rounded border border-gray-300 bg-gray-50 text-sm font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-sm font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || item.quantity >= item.availableStock}
                        onClick={() => void handleUpdateQuantity(item.id, item.quantity + 1)}
                        className="h-8 w-8 cursor-pointer rounded border border-gray-300 bg-gray-50 text-sm font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
                      >
                        +
                      </button>
                    </div>

                    <div className="w-24 text-right text-sm font-bold text-gray-900">
                      ${item.lineTotal.toFixed(2)}
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleRemoveItem(item.id)}
                      className="cursor-pointer rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-4">
            <h3 className="mb-4 text-lg font-bold text-gray-900">Order Summary</h3>

            <div className="space-y-2 border-b border-gray-200 pb-4 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Items ({cart.totalItems})</span>
                <span>${cart.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-gray-900">
                <span>Total</span>
                <span>${cart.subtotal.toFixed(2)}</span>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="shipping-address"
                  className="text-sm font-semibold text-gray-700"
                >
                  Shipping Address
                </label>
                <Link to="/profile" className="text-xs font-semibold text-slate-700 hover:underline">
                  Manage Addresses
                </Link>
              </div>

              {addresses.length === 0 ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  No saved addresses found.{' '}
                  <Link to="/profile" className="font-semibold underline">
                    Add a shipping address
                  </Link>{' '}
                  in your profile to checkout.
                </div>
              ) : (
                <select
                  id="shipping-address"
                  value={selectedAddressId}
                  onChange={(e) => setSelectedAddressId(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-saddle focus:ring-2 focus:ring-saddle/20 focus:outline-none"
                >
                  {addresses.map((addr) => (
                    <option key={addr.id} value={addr.id}>
                      {addr.street}, {addr.city} {addr.postalCode}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {cart.hasStockIssues && (
              <p className="mt-3 text-xs font-semibold text-red-700">
                Resolve stock issues in your cart before placing the order.
              </p>
            )}

            <button
              type="button"
              disabled={
                placingOrder ||
                cart.hasStockIssues ||
                addresses.length === 0 ||
                !selectedAddressId
              }
              onClick={() => void handlePlaceOrder()}
              className="mt-4 w-full cursor-pointer rounded-lg bg-saddle px-4 py-2.5 text-sm font-semibold text-white hover:bg-saddle-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {placingOrder ? 'Placing Order...' : `Place Order — $${cart.subtotal.toFixed(2)}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}