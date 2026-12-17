import { useState } from 'react';
import AttributesManager from '../components/admin/AttributesManager';
import OrdersManager from '../components/admin/OrdersManager';
import ProductsManager from '../components/admin/ProductsManager';
import UsersManager from '../components/admin/UsersManager';
import { useAuth } from '../context/AuthContext';

type TabKey = 'products' | 'attributes' | 'orders' | 'users';

export default function AdminPage() {
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('products');

  const tabs: { key: TabKey; label: string; adminOnly?: boolean }[] = [
    { key: 'products', label: 'Products & Variants' },
    { key: 'attributes', label: 'Categories, Sizes & Colors' },
    { key: 'orders', label: 'Orders' },
    { key: 'users', label: 'Users', adminOnly: true },
  ];

  const visibleTabs = tabs.filter((t) => !t.adminOnly || isAdmin);

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-2xl font-bold text-gray-900">Store Management</h2>
        <p className="text-sm text-gray-500">
          Manage catalog inventory, attributes, customer orders{isAdmin ? ', and user accounts' : ''}.
        </p>
      </div>

      <div className="mb-5 flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {visibleTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === tab.key
                ? 'bg-gray-900 text-white'
                : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'products' && <ProductsManager />}
      {activeTab === 'attributes' && <AttributesManager />}
      {activeTab === 'orders' && <OrdersManager />}
      {activeTab === 'users' && isAdmin && <UsersManager />}
    </div>
  );
}