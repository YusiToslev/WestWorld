import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import type { PagedResult } from '../../types/catalog';
import type { OrderDetail, OrderSummary } from '../../types/customer';

const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] as const;

const fieldClass =
  'rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:border-saddle focus:ring-2 focus:ring-saddle/20 focus:outline-none';

export default function OrdersManager() {
  const { isAdmin } = useAuth();

  const [statusFilter, setStatusFilter] = useState('');
  const [emailFilter, setEmailFilter] = useState('');
  const [applied, setApplied] = useState({ status: '', email: '' });
  const [page, setPage] = useState(1);

  const [data, setData] = useState<PagedResult<OrderSummary> | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderDetail | null>(null);

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (applied.status) params.set('status', applied.status);
      if (applied.email.trim()) params.set('customerEmail', applied.email.trim());
      params.set('page', String(page));
      params.set('pageSize', '15');

      const result = await api.get<PagedResult<OrderSummary>>(`/orders?${params.toString()}`);
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, [applied, page]);

  const handleApplyFilter = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPage(1);
    setApplied({ status: statusFilter, email: emailFilter });
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    setError('');
    setNotice('');
    setUpdatingId(orderId);
    try {
      const updated = await api.put<OrderDetail>(`/orders/${orderId}/status`, {
        status: newStatus,
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((o) =>
                o.id === orderId ? { ...o, status: updated.status } : o
              ),
            }
          : prev
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(updated);
      }
      setNotice(`Order #${orderId.slice(0, 8).toUpperCase()} status changed to ${updated.status}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleInspectOrder = async (orderId: string) => {
    setError('');
    try {
      const detail = await api.get<OrderDetail>(`/orders/${orderId}`);
      setSelectedOrder(detail);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load order details.');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm('Permanently delete this order?')) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/orders/${orderId}`);
      if (selectedOrder?.id === orderId) setSelectedOrder(null);
      setNotice('Order deleted.');
      await loadOrders();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete order.');
    }
  };

  return (
    <div className="space-y-5">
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

      <form
        onSubmit={handleApplyFilter}
        className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        <input
          placeholder="Filter by customer email..."
          value={emailFilter}
          onChange={(e) => setEmailFilter(e.target.value)}
          className={`${fieldClass} flex-1 sm:max-w-xs`}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={fieldClass}
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="cursor-pointer rounded-lg bg-saddle px-4 py-1.5 text-sm font-semibold text-white hover:bg-saddle-dark"
        >
          Filter
        </button>
        <button
          type="button"
          onClick={() => {
            setStatusFilter('');
            setEmailFilter('');
            setPage(1);
            setApplied({ status: '', email: '' });
          }}
          className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
        >
          Reset
        </button>
      </form>

      {/* Selected Order Details */}
      {selectedOrder && (
        <section className="rounded-xl border-2 border-slate-300 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-gray-900">
                Order #{selectedOrder.id.slice(0, 8).toUpperCase()} — {selectedOrder.status}
              </h3>
              <p className="text-xs text-gray-500">
                {selectedOrder.customerName} ({selectedOrder.customerEmail}) &middot;{' '}
                {new Date(selectedOrder.orderDate).toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="cursor-pointer rounded border border-gray-300 bg-white px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
            >
              Close
            </button>
          </div>

          <div className="mb-3 text-xs text-gray-600">
            <strong>Ship to:</strong> {selectedOrder.shippingAddress.street},{' '}
            {selectedOrder.shippingAddress.city} {selectedOrder.shippingAddress.postalCode} (
            {selectedOrder.shippingAddress.phoneNumber})
          </div>

          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-200 bg-gray-50 text-gray-500 uppercase">
                <tr>
                  <th className="px-3 py-2">Product</th>
                  <th className="px-3 py-2">Variant</th>
                  <th className="px-3 py-2">SKU</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {selectedOrder.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2 font-medium">{item.productName}</td>
                    <td className="px-3 py-2">
                      {item.sizeName} / {item.colorName}
                    </td>
                    <td className="px-3 py-2 font-mono text-gray-500">{item.sku}</td>
                    <td className="px-3 py-2 text-right">{item.quantity}</td>
                    <td className="px-3 py-2 text-right font-semibold">
                      ${item.lineTotal.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 text-right text-sm font-bold text-gray-900">
            Order Total: ${selectedOrder.totalAmount.toFixed(2)}
          </div>
        </section>
      )}

      {/* Orders Table */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-center text-sm text-gray-500">Loading orders...</p>
        ) : !data || data.items.length === 0 ? (
          <p className="p-6 text-center text-sm text-gray-500">No orders found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.items.map((o) => {
                  const isFinal = o.status === 'Cancelled' || o.status === 'Delivered';
                  return (
                    <tr key={o.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs">
                        #{o.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{o.customerName}</div>
                        <div className="text-xs text-gray-500">{o.customerEmail}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        {new Date(o.orderDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">{o.itemCount}</td>
                      <td className="px-4 py-3 font-semibold">${o.totalAmount.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <select
                          value={o.status}
                          disabled={isFinal || updatingId === o.id}
                          onChange={(e) => void handleStatusChange(o.id, e.target.value)}
                          className="rounded border border-gray-300 bg-white px-2 py-1 text-xs font-medium disabled:bg-gray-100 disabled:text-gray-500"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleInspectOrder(o.id)}
                            className="cursor-pointer rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                          >
                            Details
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteOrder(o.id)}
                              className="cursor-pointer rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            &larr; Previous
          </button>
          <span className="text-sm text-gray-600">
            Page {data.page} of {data.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= data.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            Next &rarr;
          </button>
        </div>
      )}
    </div>
  );
}