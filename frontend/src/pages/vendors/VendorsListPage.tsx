import React, { useState, useEffect } from 'react';
import { vendorsApi, Vendor } from '@/api/vendors.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/context/ToastContext';
import { Plus, Building2, Edit2, Trash2, Phone, Mail } from 'lucide-react';

export const VendorsListPage: React.FC = () => {
  const { success, error: showError } = useToast();

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    gstNumber: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchVendors = async () => {
    setIsLoading(true);
    try {
      const res = await vendorsApi.getAll({ search, limit: 50 });
      setVendors(res?.vendors || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load vendors', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, [search]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({ name: '', email: '', phone: '', gstNumber: '', address: '', city: '', state: '', pincode: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (v: Vendor) => {
    setEditingId(v.id);
    setFormData({
      name: v.name,
      email: v.email || '',
      phone: v.phone || '',
      gstNumber: v.gstNumber || '',
      address: v.address || '',
      city: v.city || '',
      state: v.state || '',
      pincode: v.pincode || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    setIsSubmitting(true);
    try {
      if (editingId) {
        await vendorsApi.update(editingId, formData);
        success('Vendor Updated', `"${formData.name}" updated successfully.`);
      } else {
        await vendorsApi.create(formData);
        success('Vendor Created', `"${formData.name}" created successfully.`);
      }
      setIsModalOpen(false);
      fetchVendors();
    } catch (err: any) {
      showError('Save Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this vendor?')) return;
    try {
      await vendorsApi.delete(id);
      success('Vendor Deleted', 'Vendor removed.');
      fetchVendors();
    } catch (err: any) {
      showError('Delete Failed', err.message);
    }
  };

  const columns: ColumnDef<Vendor>[] = [
    {
      key: 'name',
      header: 'Vendor Name',
      sortable: true,
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
            {item.name.charAt(0)}
          </div>
          <div>
            <p className="font-semibold text-stone-900">{item.name}</p>
            <p className="text-[11px] text-stone-400 font-mono">{item.gstNumber ? `GST: ${item.gstNumber}` : item.email || ''}</p>
          </div>
        </div>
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
        <span className="text-stone-600">
          {[item.city, item.state].filter(Boolean).join(', ') || '—'}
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
        title="Vendors & Suppliers"
        description="Manage upstream pharmaceutical and consumer goods vendor partnerships and procurement sources."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenCreate}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            New Vendor
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={vendors}
        isLoading={isLoading}
        searchPlaceholder="Search vendors..."
        searchValue={search}
        onSearchChange={setSearch}
        totalItems={total}
        emptyTitle="No vendors registered"
        emptyDescription="Add supplier vendors to manage incoming inventory streams."
        emptyActionLabel="Add Vendor"
        onEmptyAction={handleOpenCreate}
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Edit Vendor' : 'Add Vendor'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Input
                label="Vendor Entity Name *"
                placeholder="e.g. Apex Pharma Distributors"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <Input
              label="Phone Number"
              placeholder="e.g. 9876543210"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />

            <div className="col-span-2">
              <Input
                label="Email Address"
                type="email"
                placeholder="e.g. info@apexpharma.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div className="col-span-2">
              <Input
                label="GST Number"
                placeholder="e.g. 22AAAAA0000A1Z5"
                value={formData.gstNumber}
                onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
              />
            </div>

            <div className="col-span-2">
              <Input
                label="Address *"
                placeholder="e.g. 123, Industrial Area, Phase 2"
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

            <Input
              label="Pincode *"
              placeholder="e.g. 400001"
              value={formData.pincode}
              onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
              required
            />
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
              {editingId ? 'Save Changes' : 'Create Vendor'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
