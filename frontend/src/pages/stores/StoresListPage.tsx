import React, { useState, useEffect } from 'react';
import { storesApi, Store } from '@/api/stores.api';
import { vendorsApi, Vendor } from '@/api/vendors.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';
import { Plus, Store as StoreIcon, CheckCircle2, AlertCircle, Edit2, Trash2, KeyRound, Lock, ShieldCheck } from 'lucide-react';

export const StoresListPage: React.FC = () => {
  const { success, error: showError } = useToast();

  const [stores, setStores] = useState<Store[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Credentials Reset Modal State
  const [isCredsModalOpen, setIsCredsModalOpen] = useState(false);
  const [selectedStoreForCreds, setSelectedStoreForCreds] = useState<Store | null>(null);
  const [managerNewPassword, setManagerNewPassword] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const [formData, setFormData] = useState<{
    vendorId: string;
    name: string;
    code: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    registrationPaymentStatus: 'PENDING' | 'PAID' | 'FAILED';
    managerPassword?: string;
  }>({
    vendorId: '',
    name: '',
    code: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    registrationPaymentStatus: 'PAID',
    managerPassword: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchStores = async () => {
    setIsLoading(true);
    try {
      const res = await storesApi.getAll({ search, limit: 50 });
      setStores(res?.stores || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load stores', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStores();
  }, [search]);

  useEffect(() => {
    const loadVendors = async () => {
      try {
        const res = await vendorsApi.getAll({ limit: 100 });
        setVendors(res.vendors || []);
      } catch (err: any) {
        showError('Vendors Load Error', 'Failed to load vendor list: ' + (err.message || 'Network error'));
      }
    };
    loadVendors();
  }, []);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({
      vendorId: vendors[0]?.id || '',
      name: '',
      code: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      registrationPaymentStatus: 'PAID',
      managerPassword: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (s: Store) => {
    setEditingId(s.id);
    setFormData({
      vendorId: s.vendorId || s.vendor?.id || vendors[0]?.id || '',
      name: s.name,
      code: s.code,
      email: s.email || '',
      phone: s.phone || '',
      address: s.address || '',
      city: s.city || '',
      state: s.state || '',
      pincode: s.pincode || '',
      registrationPaymentStatus: s.registrationPaymentStatus,
      managerPassword: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenCreds = (s: Store) => {
    setSelectedStoreForCreds(s);
    setManagerNewPassword('');
    setIsCredsModalOpen(true);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStoreForCreds) return;
    if (!managerNewPassword || managerNewPassword.length < 6) {
      showError('Validation Error', 'Password must be at least 6 characters.');
      return;
    }

    setIsResettingPassword(true);
    try {
      await storesApi.resetManagerPassword(selectedStoreForCreds.id, managerNewPassword);
      success(
        'Credentials Updated',
        `Password reset successfully for Store Manager (${selectedStoreForCreds.email}).`,
      );
      setIsCredsModalOpen(false);
      setManagerNewPassword('');
    } catch (err: any) {
      showError('Password Reset Failed', err.message || 'Could not update password');
    } finally {
      setIsResettingPassword(false);
    }
  };

  const handleTogglePayment = async (store: Store) => {
    const nextStatus = store.registrationPaymentStatus === 'PAID' ? 'PENDING' : 'PAID';
    try {
      await storesApi.updateRegistrationPayment(store.id, nextStatus);
      success(
        'Payment & Access Updated',
        `Store registration payment set to ${nextStatus}. ${
          nextStatus === 'PAID'
            ? 'Store Manager login and customer sync are now ACTIVE.'
            : 'Store Manager login access is restricted.'
        }`,
      );
      fetchStores();
    } catch (err: any) {
      showError('Update Failed', err.message);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.name ||
      !formData.code ||
      !formData.vendorId ||
      !formData.address ||
      !formData.pincode ||
      !formData.email ||
      !formData.phone ||
      !formData.city ||
      !formData.state
    ) {
      showError('Validation Error', 'Please complete all required fields.');
      return;
    }
    if (formData.phone.length < 10) {
      showError('Validation Error', 'Phone number must be at least 10 digits.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await storesApi.update(editingId, formData);
        success('Store Updated', `"${formData.name}" updated successfully.`);
      } else {
        await storesApi.create(formData);
        success('Store Created', `"${formData.name}" created successfully.`);
      }
      setIsModalOpen(false);
      fetchStores();
    } catch (err: any) {
      showError('Save Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this store?')) return;
    try {
      await storesApi.delete(id);
      success('Store Deleted', 'Store removed.');
      fetchStores();
    } catch (err: any) {
      showError('Delete Failed', err.message);
    }
  };

  const columns: ColumnDef<Store>[] = [
    {
      key: 'name',
      header: 'Store Entity',
      sortable: true,
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
            {item.name.charAt(0)}
          </div>
          <div>
            <p className="font-semibold text-stone-900">{item.name}</p>
            <p className="text-[11px] text-stone-400 font-mono">Code: {item.code}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'vendor',
      header: 'Parent Vendor',
      render: (item) => (
        <span className="text-xs font-medium text-stone-700">
          {item.vendor?.name || '—'}
        </span>
      ),
    },
    {
      key: 'contact',
      header: 'Contact Info',
      render: (item) => (
        <div className="text-xs space-y-0.5">
          <p className="text-stone-800 font-medium">{item.phone || '—'}</p>
          {item.email && <p className="text-[11px] text-stone-400">{item.email}</p>}
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (item) => (
        <div className="text-xs">
          <p className="text-stone-700 font-medium">{item.address || '—'}</p>
          <p className="text-[11px] text-stone-400">
            {[item.city, item.state, item.pincode].filter(Boolean).join(', ')}
          </p>
        </div>
      ),
    },
    {
      key: 'registrationPaymentStatus',
      header: 'Registration Payment',
      align: 'center',
      render: (item) => {
        const isPaid = item.registrationPaymentStatus === 'PAID';
        return (
          <button
            onClick={() => handleTogglePayment(item)}
            className="cursor-pointer transition-transform active:scale-95"
            title="Click to toggle payment approval"
          >
            <Badge variant={isPaid ? 'success' : 'warning'} size="sm" dot>
              {item.registrationPaymentStatus}
            </Badge>
          </button>
        );
      },
    },
    {
      key: 'isSyncEnabled',
      header: 'Data Sync Access',
      align: 'center',
      render: (item) => (
        <span className="text-xs">
          {item.isSyncEnabled ? (
            <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Enabled
            </span>
          ) : (
            <span className="text-stone-400 inline-flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> Locked
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (item) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => handleOpenCreds(item)}
            className="p-1.5 text-stone-600 hover:text-emerald-700 hover:bg-emerald-50"
            title="Manage Store Login Credentials"
          >
            <KeyRound className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => handleOpenEdit(item)}
            className="p-1.5"
            title="Edit"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => handleDelete(item.id)}
            className="p-1.5 text-stone-400 hover:text-rose-600"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Store Locations & Warehouses"
        description="Fulfillment branch network, registration fee compliance, and customer ERP data sync permissions."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenCreate}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            New Store
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={stores}
        isLoading={isLoading}
        searchPlaceholder="Search stores by name or code..."
        searchValue={search}
        onSearchChange={setSearch}
        totalItems={total}
        emptyTitle="No stores registered"
        emptyDescription="Add retail and warehouse distribution points."
        emptyActionLabel="Add Store"
        onEmptyAction={handleOpenCreate}
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Edit Store' : 'Add Store'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Select
                label="Parent Vendor / Supplier *"
                value={formData.vendorId}
                onChange={(e) => setFormData({ ...formData, vendorId: e.target.value })}
                required
              >
                {vendors.length === 0 ? (
                  <option value="">No vendors available — create a vendor first</option>
                ) : (
                  vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))
                )}
              </Select>
            </div>

            <div className="col-span-2">
              <Input
                label="Store Name *"
                placeholder="e.g. Central Depot Mumbai / South Branch"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <Input
              label="Store Code *"
              placeholder="e.g. Bangalore (Can be same as Store Name)"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              required
            />

            <Input
              label="Phone Number *"
              placeholder="e.g. 9876543210"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />

            <div className="col-span-2">
              <Input
                label="Email Address *"
                type="email"
                placeholder="e.g. branch@genc.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>

            <div className="col-span-2">
              <Input
                label="Street Address *"
                placeholder="e.g. Plot 12, Industrial Area, Andheri East"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                required
              />
            </div>

            <Input
              label="City *"
              placeholder="e.g. Mumbai"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              required
            />

            <Input
              label="State *"
              placeholder="e.g. Maharashtra"
              value={formData.state}
              onChange={(e) => setFormData({ ...formData, state: e.target.value })}
              required
            />

            <div className="col-span-2">
              <Input
                label="Pincode *"
                placeholder="e.g. 400069"
                value={formData.pincode}
                onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                required
              />
            </div>

            <div className="col-span-2">
              <Select
                label="Registration Payment Clearance"
                value={formData.registrationPaymentStatus}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    registrationPaymentStatus: e.target.value as 'PAID' | 'PENDING' | 'FAILED',
                  })
                }
              >
                <option value="PAID">PAID (Enable full customer data synchronization & store login)</option>
                <option value="PENDING">PENDING (Restricts batch ERP syncing & store login)</option>
              </Select>
            </div>

            <div className="col-span-2">
              <Input
                label={editingId ? 'Manager Password (leave blank to keep current)' : 'Initial Manager Password'}
                type="password"
                placeholder={editingId ? '••••••••' : 'Minimum 6 characters (default: Store@123)'}
                value={formData.managerPassword || ''}
                onChange={(e) => setFormData({ ...formData, managerPassword: e.target.value })}
              />
              <p className="text-[11px] text-stone-500 mt-1">
                Store Managers log in using the store email and this password once registration is PAID.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
            >
              {editingId ? 'Save Changes' : 'Create Store'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Credentials Modal */}
      <Modal
        isOpen={isCredsModalOpen}
        onClose={() => setIsCredsModalOpen(false)}
        title="Store Manager Login Credentials"
        maxWidth="sm"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs space-y-1.5">
            <p className="font-semibold text-stone-800 text-sm">{selectedStoreForCreds?.name}</p>
            <p className="text-stone-600">
              Login Email: <span className="font-mono text-stone-900 font-semibold">{selectedStoreForCreds?.email}</span>
            </p>
            <p className="text-stone-600">
              Store Code: <span className="font-mono text-stone-900">{selectedStoreForCreds?.code}</span>
            </p>
            <div className="pt-1 flex items-center gap-1.5">
              <span className="text-stone-500">Access Status:</span>
              <Badge variant={selectedStoreForCreds?.registrationPaymentStatus === 'PAID' ? 'success' : 'warning'} size="sm">
                {selectedStoreForCreds?.registrationPaymentStatus === 'PAID' ? 'Access Granted' : 'Payment Pending'}
              </Badge>
            </div>
          </div>

          <Input
            label="Set New Manager Password *"
            type="password"
            placeholder="At least 6 characters"
            value={managerNewPassword}
            onChange={(e) => setManagerNewPassword(e.target.value)}
            required
            autoFocus
          />

          <p className="text-[11px] text-stone-500">
            This will update the active password for the store manager account linked to {selectedStoreForCreds?.email}.
          </p>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCredsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isResettingPassword}
              leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
            >
              Update Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
