import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../../api/apiClient';
import type { Category, Color, Size } from '../../types/catalog';

const inputClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 focus:border-saddle focus:ring-2 focus:ring-saddle/20 focus:outline-none';

export default function AttributesManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [sizes, setSizes] = useState<Size[]>([]);
  const [colors, setColors] = useState<Color[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Category form
  const [catEditId, setCatEditId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Size form
  const [sizeEditId, setSizeEditId] = useState<string | null>(null);
  const [sizeName, setSizeName] = useState('');

  // Color form
  const [colorEditId, setColorEditId] = useState<string | null>(null);
  const [colorName, setColorName] = useState('');
  const [colorHex, setColorHex] = useState('#8B4513');

  const loadAll = async () => {
    setLoading(true);
    setError('');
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
      setError(err instanceof ApiError ? err.message : 'Failed to load attributes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  // --- Categories ---
  const handleSaveCategory = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (catEditId) {
        await api.put(`/categories/${catEditId}`, { name: catName, description: catDesc });
        setNotice('Category updated.');
      } else {
        await api.post('/categories', { name: catName, description: catDesc });
        setNotice('Category created.');
      }
      setCatEditId(null);
      setCatName('');
      setCatDesc('');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save category.');
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/categories/${cat.id}`);
      setNotice('Category deleted.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete category.');
    }
  };

  // --- Sizes ---
  const handleSaveSize = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (sizeEditId) {
        await api.put(`/sizes/${sizeEditId}`, { name: sizeName });
        setNotice('Size updated.');
      } else {
        await api.post('/sizes', { name: sizeName });
        setNotice('Size created.');
      }
      setSizeEditId(null);
      setSizeName('');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save size.');
    }
  };

  const handleDeleteSize = async (size: Size) => {
    if (!window.confirm(`Delete size "${size.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/sizes/${size.id}`);
      setNotice('Size deleted.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete size.');
    }
  };

  // --- Colors ---
  const handleSaveColor = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      if (colorEditId) {
        await api.put(`/colors/${colorEditId}`, { name: colorName, hexCode: colorHex });
        setNotice('Color updated.');
      } else {
        await api.post('/colors', { name: colorName, hexCode: colorHex });
        setNotice('Color created.');
      }
      setColorEditId(null);
      setColorName('');
      setColorHex('#8B4513');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save color.');
    }
  };

  const handleDeleteColor = async (color: Color) => {
    if (!window.confirm(`Delete color "${color.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/colors/${color.id}`);
      setNotice('Color deleted.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete color.');
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
        Loading categories, sizes, and colors...
      </div>
    );
  }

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

      {/* Categories */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-base font-bold text-gray-900">Categories</h3>

        <form onSubmit={handleSaveCategory} className="mb-4 flex flex-wrap gap-2">
          <input
            placeholder="Category Name"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            required
            className={`${inputClass} sm:w-56`}
          />
          <input
            placeholder="Description"
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            className={`${inputClass} flex-1`}
          />
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-saddle px-4 py-1.5 text-sm font-semibold text-white hover:bg-saddle-dark"
          >
            {catEditId ? 'Update' : 'Add'}
          </button>
          {catEditId && (
            <button
              type="button"
              onClick={() => {
                setCatEditId(null);
                setCatName('');
                setCatDesc('');
              }}
              className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>
          )}
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2">Products</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2 font-medium text-gray-900">{c.name}</td>
                  <td className="px-3 py-2 text-gray-600">{c.description}</td>
                  <td className="px-3 py-2">{c.productCount}</td>
                  <td className="px-3 py-2 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCatEditId(c.id);
                          setCatName(c.name);
                          setCatDesc(c.description);
                        }}
                        className="cursor-pointer rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={c.productCount > 0}
                        title={c.productCount > 0 ? 'Category has products assigned' : 'Delete'}
                        onClick={() => void handleDeleteCategory(c)}
                        className="cursor-pointer rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-45"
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
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Sizes */}
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-bold text-gray-900">Sizes</h3>

          <form onSubmit={handleSaveSize} className="mb-4 flex gap-2">
            <input
              placeholder="Size Name (e.g. XL, 43)"
              value={sizeName}
              onChange={(e) => setSizeName(e.target.value)}
              required
              className={inputClass}
            />
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-saddle px-4 py-1.5 text-sm font-semibold text-white hover:bg-saddle-dark"
            >
              {sizeEditId ? 'Update' : 'Add'}
            </button>
            {sizeEditId && (
              <button
                type="button"
                onClick={() => {
                  setSizeEditId(null);
                  setSizeName('');
                }}
                className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
              >
                Cancel
              </button>
            )}
          </form>

          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Variants</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {sizes.map((s) => (
                <tr key={s.id}>
                  <td className="px-3 py-2 font-medium">{s.name}</td>
                  <td className="px-3 py-2">{s.variantCount}</td>
                  <td className="px-3 py-2 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSizeEditId(s.id);
                          setSizeName(s.name);
                        }}
                        className="cursor-pointer rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={s.variantCount > 0}
                        onClick={() => void handleDeleteSize(s)}
                        className="cursor-pointer rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Colors */}
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-bold text-gray-900">Colors</h3>

          <form onSubmit={handleSaveColor} className="mb-4 flex flex-wrap gap-2">
            <input
              placeholder="Color Name"
              value={colorName}
              onChange={(e) => setColorName(e.target.value)}
              required
              className={`${inputClass} flex-1`}
            />
            <input
              type="color"
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value.toUpperCase())}
              className="h-9 w-12 cursor-pointer rounded border border-gray-300 bg-white p-0.5"
              title="Pick hex color"
            />
            <input
              value={colorHex}
              onChange={(e) => setColorHex(e.target.value)}
              pattern="^#[0-9A-Fa-f]{6}$"
              required
              className={`${inputClass} w-28 font-mono`}
            />
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-saddle px-4 py-1.5 text-sm font-semibold text-white hover:bg-saddle-dark"
            >
              {colorEditId ? 'Update' : 'Add'}
            </button>
            {colorEditId && (
              <button
                type="button"
                onClick={() => {
                  setColorEditId(null);
                  setColorName('');
                  setColorHex('#8B4513');
                }}
                className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
              >
                Cancel
              </button>
            )}
          </form>

          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-3 py-2">Color</th>
                <th className="px-3 py-2">Hex</th>
                <th className="px-3 py-2">Variants</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {colors.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2 font-medium">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/25"
                        style={{ backgroundColor: c.hexCode }}
                      />
                      {c.name}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-gray-500">{c.hexCode}</td>
                  <td className="px-3 py-2">{c.variantCount}</td>
                  <td className="px-3 py-2 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setColorEditId(c.id);
                          setColorName(c.name);
                          setColorHex(c.hexCode);
                        }}
                        className="cursor-pointer rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={c.variantCount > 0}
                        onClick={() => void handleDeleteColor(c)}
                        className="cursor-pointer rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}