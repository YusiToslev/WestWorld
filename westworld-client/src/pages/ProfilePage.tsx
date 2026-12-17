import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import type { Address, AddressInput } from '../types/customer';

const inputClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-saddle focus:ring-2 focus:ring-saddle/20 focus:outline-none';

const emptyAddress: AddressInput = {
  street: '',
  city: '',
  postalCode: '',
  phoneNumber: '',
};

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();

  // Profile form state
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordErr, setPasswordErr] = useState('');

  // Addresses state
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState<AddressInput>(emptyAddress);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressMsg, setAddressMsg] = useState('');
  const [addressErr, setAddressErr] = useState('');

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName);
      setLastName(user.lastName);
      setPhoneNumber(user.phoneNumber);
    }
  }, [user]);

  useEffect(() => {
    const loadAddresses = async () => {
      setLoadingAddresses(true);
      try {
        const data = await api.get<Address[]>('/addresses');
        setAddresses(data);
      } catch (err) {
        setAddressErr(err instanceof ApiError ? err.message : 'Failed to load addresses.');
      } finally {
        setLoadingAddresses(false);
      }
    };

    void loadAddresses();
  }, []);

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setProfileSaving(true);
    try {
      await api.put('/auth/profile', { firstName, lastName, phoneNumber });
      await refreshUser();
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileErr(err instanceof ApiError ? err.message : 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasswordMsg('');
    setPasswordErr('');

    if (newPassword !== confirmNewPassword) {
      setPasswordErr('New passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMsg('Password changed successfully.');
    } catch (err) {
      setPasswordErr(err instanceof ApiError ? err.message : 'Failed to change password.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSaveAddress = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAddressMsg('');
    setAddressErr('');
    setAddressSaving(true);

    try {
      if (editingAddressId) {
        const updated = await api.put<Address>(`/addresses/${editingAddressId}`, addressForm);
        setAddresses((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        setAddressMsg('Address updated.');
      } else {
        const created = await api.post<Address>('/addresses', addressForm);
        setAddresses((prev) => [...prev, created]);
        setAddressMsg('Address added.');
      }
      setEditingAddressId(null);
      setAddressForm(emptyAddress);
    } catch (err) {
      setAddressErr(err instanceof ApiError ? err.message : 'Failed to save address.');
    } finally {
      setAddressSaving(false);
    }
  };

  const handleEditAddress = (address: Address) => {
    setAddressMsg('');
    setAddressErr('');
    setEditingAddressId(address.id);
    setAddressForm({
      street: address.street,
      city: address.city,
      postalCode: address.postalCode,
      phoneNumber: address.phoneNumber,
    });
  };

  const handleCancelEdit = () => {
    setEditingAddressId(null);
    setAddressForm(emptyAddress);
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!window.confirm('Delete this shipping address?')) return;
    setAddressMsg('');
    setAddressErr('');
    try {
      await api.delete(`/addresses/${addressId}`);
      setAddresses((prev) => prev.filter((a) => a.id !== addressId));
      if (editingAddressId === addressId) {
        handleCancelEdit();
      }
      setAddressMsg('Address deleted.');
    } catch (err) {
      setAddressErr(err instanceof ApiError ? err.message : 'Failed to delete address.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Profile &amp; Shipping Addresses</h2>
        <p className="text-sm text-gray-500">
          Manage your account details, password, and saved delivery addresses.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile Info */}
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-lg font-bold text-gray-900">Account Details</h3>

          {profileMsg && (
            <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {profileMsg}
            </div>
          )}
          {profileErr && (
            <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {profileErr}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-gray-600">First Name</span>
                <input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-gray-600">Last Name</span>
                <input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  className={inputClass}
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-gray-600">Email</span>
              <input
                value={user?.email ?? ''}
                disabled
                className={`${inputClass} bg-gray-100 text-gray-500`}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-gray-600">Phone Number</span>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
                className={inputClass}
              />
            </label>

            <button
              type="submit"
              disabled={profileSaving}
              className="cursor-pointer rounded-lg bg-saddle px-4 py-2 text-sm font-semibold text-white hover:bg-saddle-dark disabled:opacity-50"
            >
              {profileSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </section>

        {/* Change Password */}
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-lg font-bold text-gray-900">Change Password</h3>

          {passwordMsg && (
            <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {passwordMsg}
            </div>
          )}
          {passwordErr && (
            <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {passwordErr}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-gray-600">
                Current Password
              </span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-gray-600">New Password</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                required
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-gray-600">
                Confirm New Password
              </span>
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                minLength={6}
                required
                className={inputClass}
              />
            </label>

            <button
              type="submit"
              disabled={passwordSaving}
              className="cursor-pointer rounded-lg bg-saddle px-4 py-2 text-sm font-semibold text-white hover:bg-saddle-dark disabled:opacity-50"
            >
              {passwordSaving ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>
      </div>

      {/* Shipping Addresses */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-lg font-bold text-gray-900">Saved Shipping Addresses</h3>

        {addressMsg && (
          <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {addressMsg}
          </div>
        )}
        {addressErr && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {addressErr}
          </div>
        )}

        <form
          onSubmit={handleSaveAddress}
          className="mb-5 rounded-lg border border-gray-200 bg-gray-50 p-4"
        >
          <div className="mb-3 text-sm font-semibold text-gray-800">
            {editingAddressId ? 'Edit Address' : 'Add New Address'}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              placeholder="Street"
              value={addressForm.street}
              onChange={(e) => setAddressForm((prev) => ({ ...prev, street: e.target.value }))}
              required
              className={inputClass}
            />
            <input
              placeholder="City"
              value={addressForm.city}
              onChange={(e) => setAddressForm((prev) => ({ ...prev, city: e.target.value }))}
              required
              className={inputClass}
            />
            <input
              placeholder="Postal Code"
              value={addressForm.postalCode}
              onChange={(e) => setAddressForm((prev) => ({ ...prev, postalCode: e.target.value }))}
              required
              className={inputClass}
            />
            <input
              placeholder="Phone Number"
              value={addressForm.phoneNumber}
              onChange={(e) =>
                setAddressForm((prev) => ({ ...prev, phoneNumber: e.target.value }))
              }
              required
              className={inputClass}
            />
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="submit"
              disabled={addressSaving}
              className="cursor-pointer rounded-lg bg-saddle px-4 py-1.5 text-sm font-semibold text-white hover:bg-saddle-dark disabled:opacity-50"
            >
              {addressSaving
                ? 'Saving...'
                : editingAddressId
                  ? 'Save Changes'
                  : 'Add Address'}
            </button>
            {editingAddressId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {loadingAddresses ? (
          <p className="text-sm text-gray-500">Loading addresses...</p>
        ) : addresses.length === 0 ? (
          <p className="text-sm text-gray-500">No shipping addresses saved yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 p-4"
              >
                <div className="text-sm">
                  <div className="font-semibold text-gray-900">{addr.street}</div>
                  <div className="text-gray-600">
                    {addr.city}, {addr.postalCode}
                  </div>
                  <div className="mt-0.5 text-xs text-gray-500">Phone: {addr.phoneNumber}</div>
                  {addr.isUsedInOrders && (
                    <span className="mt-2 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                      Linked to orders
                    </span>
                  )}
                </div>

                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleEditAddress(addr)}
                    className="cursor-pointer rounded border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={addr.isUsedInOrders}
                    title={
                      addr.isUsedInOrders
                        ? 'Addresses linked to existing orders cannot be deleted'
                        : 'Delete address'
                    }
                    onClick={() => void handleDeleteAddress(addr.id)}
                    className="cursor-pointer rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}