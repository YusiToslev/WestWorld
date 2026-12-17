import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import type { CreateUserInput, ManagedUser } from '../../types/admin';
import type { UserRole } from '../../types/auth';

const ROLES: UserRole[] = ['Client', 'Employee', 'Administrator'];

const inputClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-saddle focus:ring-2 focus:ring-saddle/20 focus:outline-none';

const emptyForm: CreateUserInput = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  password: '',
  role: 'Employee',
};

export default function UsersManager() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [form, setForm] = useState<CreateUserInput>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get<ManagedUser[]>('/users');
      setUsers(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const handleCreateUser = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setCreating(true);
    try {
      const created = await api.post<ManagedUser>('/users', form);
      setUsers((prev) => [...prev, created]);
      setForm(emptyForm);
      setNotice(`User "${created.email}" created as ${created.role}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create user.');
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (userId: string, role: UserRole) => {
    setError('');
    setNotice('');
    setBusyId(userId);
    try {
      const updated = await api.put<ManagedUser>(`/users/${userId}/role`, { role });
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      setNotice(`Updated role for ${updated.email} to ${updated.role}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleLock = async (target: ManagedUser) => {
    setError('');
    setNotice('');
    setBusyId(target.id);
    try {
      const endpoint = target.isLockedOut
        ? `/users/${target.id}/unlock`
        : `/users/${target.id}/lock`;

      const updated = await api.put<ManagedUser>(endpoint);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? updated : u)));
      setNotice(
        updated.isLockedOut
          ? `Locked account ${updated.email}.`
          : `Unlocked account ${updated.email}.`
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update lock status.');
    } finally {
      setBusyId(null);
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

      {/* Create User Form */}
      <form
        onSubmit={handleCreateUser}
        className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
      >
        <h3 className="mb-3 text-base font-bold text-gray-900">Create New User</h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input
            placeholder="First Name"
            value={form.firstName}
            onChange={(e) => setForm((prev) => ({ ...prev, firstName: e.target.value }))}
            required
            className={inputClass}
          />
          <input
            placeholder="Last Name"
            value={form.lastName}
            onChange={(e) => setForm((prev) => ({ ...prev, lastName: e.target.value }))}
            required
            className={inputClass}
          />
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            required
            className={inputClass}
          />
          <input
            type="tel"
            placeholder="Phone Number"
            value={form.phoneNumber}
            onChange={(e) => setForm((prev) => ({ ...prev, phoneNumber: e.target.value }))}
            required
            className={inputClass}
          />
          <input
            type="password"
            placeholder="Temporary Password"
            value={form.password}
            onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
            minLength={6}
            required
            className={inputClass}
          />
          <select
            value={form.role}
            onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value as UserRole }))}
            className={inputClass}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="mt-3 cursor-pointer rounded-lg bg-saddle px-4 py-2 text-sm font-semibold text-white hover:bg-saddle-dark disabled:opacity-50"
        >
          {creating ? 'Creating...' : 'Create User'}
        </button>
      </form>

      {/* Users Table */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-center text-sm text-gray-500">Loading users...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {u.fullName}{' '}
                        {isSelf && <span className="text-xs text-gray-400">(You)</span>}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{u.email}</td>
                      <td className="px-4 py-3 text-gray-600">{u.phoneNumber || '—'}</td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          disabled={isSelf || busyId === u.id}
                          onChange={(e) =>
                            void handleRoleChange(u.id, e.target.value as UserRole)
                          }
                          className="rounded border border-gray-300 bg-white px-2 py-1 text-xs font-medium disabled:bg-gray-100 disabled:text-gray-500"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.isLockedOut
                              ? 'bg-red-100 text-red-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {u.isLockedOut ? 'Locked' : 'Active'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={isSelf || busyId === u.id}
                          onClick={() => void handleToggleLock(u)}
                          className={`cursor-pointer rounded border px-2.5 py-1 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${
                            u.isLockedOut
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                          }`}
                        >
                          {u.isLockedOut ? 'Unlock' : 'Lock'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}