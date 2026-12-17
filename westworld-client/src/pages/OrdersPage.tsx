import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, ApiError } from '../api/apiClient';
import type { OrderDetail, OrderSummary } from '../types/customer';

interface OrdersLocationState {
  newOrderId?: string;
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'Delivered':
      return 'bg-emerald-100 text-emerald-800';
    case 'Shipped':
      return 'bg-blue-100 text-blue-800';
    case 'Processing':
      return 'bg-amber-100 text-amber-800';
    case 'Cancelled':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-200 text-gray-800';
  }
}

export default function OrdersPage() {
  const location = useLocation();
  const state = (location.state as OrdersLocationState | null) ?? null;

  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailsCache, setDetailsCache] = useState<Record<string, OrderDetail>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(
    state?.newOrderId ? 'Order placed successfully!' : ''
  );

  const loadOrderDetail = async (orderId: string) => {
    setLoadingDetailId(orderId);
    try {
      const detail = await api.get<OrderDetail>(`/orders/${orderId}`);
      setDetailsCache((prev) => ({ ...prev, [orderId]: detail }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load order details.');
    } finally {
      setLoadingDetailId(null);
    }
  };

  useEffect(() => {
    const loadOrders = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await api.get<OrderSummary[]>('/orders/my');
        setOrders(data);

        if (state?.newOrderId) {
          setExpandedId(state.newOrderId);
          void loadOrderDetail(state.newOrderId);
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load orders.');
      } finally {
        setLoading(false);
      }
    };

    void loadOrders();
  }, [state?.newOrderId]);

  const handleToggleDetails = (orderId: string) => {
    if (expandedId === orderId) {
      setExpandedId(null);
      return;
    }

    setExpandedId(orderId);
    if (!detailsCache[orderId]) {
      void loadOrderDetail(orderId);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm('Cancel this pending order and restore item stock?')) return;

    setError('');
    setNotice('');
    setCancellingId(orderId);
    try {
      const updated = await api.put<OrderDetail>(`/orders/${orderId}/cancel`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: updated.status } : o))
      );
      setDetailsCache((prev) => ({ ...prev, [orderId]: updated }));
      setNotice('Order cancelled and stock has been restored.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to cancel order.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-2xl font-bold text-gray-900">My Orders</h2>
        <p className="text-sm text-gray-500">Track order status, inspect items, or cancel pending orders.</p>
      </div>

      {notice && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <p className="mb-4 text-sm text-gray-500">You have not placed any orders yet.</p>
          <Link
            to="/"
            className="inline-block rounded-lg bg-saddle px-4 py-2 text-sm font-semibold text-white hover:bg-saddle-dark"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isExpanded = expandedId === order.id;
            const detail = detailsCache[order.id];

            return (
              <div
                key={order.id}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-gray-500">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                      {order.promoCode && (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                          Promo: {order.promoCode}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(order.orderDate).toLocaleString()} &middot; {order.itemCount}{' '}
                      item{order.itemCount === 1 ? '' : 's'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-base font-bold text-gray-900">
                      ${order.totalAmount.toFixed(2)}
                    </span>

                    {order.status === 'Pending' && (
                      <button
                        type="button"
                        disabled={cancellingId === order.id}
                        onClick={() => void handleCancelOrder(order.id)}
                        className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleToggleDetails(order.id)}
                      className="cursor-pointer rounded-lg border border-gray-300 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                    >
                      {isExpanded ? 'Hide Details' : 'View Details'}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-gray-200 bg-gray-50 p-4">
                    {loadingDetailId === order.id && !detail ? (
                      <p className="text-sm text-gray-500">Loading order details...</p>
                    ) : detail ? (
                      <div className="space-y-4">
                        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
                          <table className="w-full text-left text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase">
                              <tr>
                                <th className="px-3 py-2">Product</th>
                                <th className="px-3 py-2">Variant</th>
                                <th className="px-3 py-2">SKU</th>
                                <th className="px-3 py-2 text-right">Qty</th>
                                <th className="px-3 py-2 text-right">Unit Price</th>
                                <th className="px-3 py-2 text-right">Line Total</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                              {detail.items.map((item) => (
                                <tr key={item.id}>
                                  <td className="px-3 py-2 font-medium text-gray-900">
                                    <Link
                                      to={`/products/${item.productId}`}
                                      className="hover:underline"
                                    >
                                      {item.productName}
                                    </Link>
                                  </td>
                                  <td className="px-3 py-2 text-gray-600">
                                    {item.sizeName} / {item.colorName}
                                  </td>
                                  <td className="px-3 py-2 font-mono text-xs text-gray-500">
                                    {item.sku}
                                  </td>
                                  <td className="px-3 py-2 text-right">{item.quantity}</td>
                                  <td className="px-3 py-2 text-right">
                                    ${item.unitPrice.toFixed(2)}
                                  </td>
                                  <td className="px-3 py-2 text-right font-semibold">
                                    ${item.lineTotal.toFixed(2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                          <div className="rounded-lg border border-gray-200 bg-white p-3">
                            <div className="mb-1 text-xs font-semibold text-gray-500 uppercase">
                              Shipping Address
                            </div>
                            <div className="text-gray-800">{detail.shippingAddress.street}</div>
                            <div className="text-gray-600">
                              {detail.shippingAddress.city}, {detail.shippingAddress.postalCode}
                            </div>
                            <div className="text-xs text-gray-500">
                              Phone: {detail.shippingAddress.phoneNumber}
                            </div>
                          </div>

                          <div className="rounded-lg border border-gray-200 bg-white p-3">
                            <div className="mb-1 text-xs font-semibold text-gray-500 uppercase">
                              Totals
                            </div>
                            <div className="flex justify-between text-gray-600">
                              <span>Subtotal</span>
                              <span>${detail.subtotal.toFixed(2)}</span>
                            </div>
                            {detail.promoCode && detail.discountPercentage && (
                              <div className="flex justify-between text-emerald-700">
                                <span>
                                  Promo ({detail.promoCode} -{detail.discountPercentage}%)
                                </span>
                                <span>
                                  -${(detail.subtotal - detail.totalAmount).toFixed(2)}
                                </span>
                              </div>
                            )}
                            <div className="mt-1 flex justify-between border-t border-gray-200 pt-1 font-bold text-gray-900">
                              <span>Total Paid</span>
                              <span>${detail.totalAmount.toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}