import React, { useState, useEffect } from 'react';
import { brandsApi, Brand } from '@/api/brands.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { TextArea } from '@/components/ui/TextArea';
import { useToast } from '@/context/ToastContext';
import { Plus, Sparkles, Edit2, Trash2 } from 'lucide-react';

export const BrandsPage: React.FC = () => {
  const { success, error: showError } = useToast();

  const [brands, setBrands] = useState<Brand[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchBrands = async () => {
    setIsLoading(true);
    try {
      const res = await brandsApi.getAll({ search, limit: 50 });
      setBrands(res?.brands || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load brands', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBrands();
  }, [search]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (brand: Brand) => {
    setEditingId(brand.id);
    setName(brand.name);
    setDescription(brand.description || '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      if (editingId) {
        await brandsApi.update(editingId, { name, description: description || undefined });
        success('Brand Updated', `"${name}" updated successfully.`);
      } else {
        await brandsApi.create({ name, description: description || undefined });
        success('Brand Created', `"${name}" added successfully.`);
      }
      setIsModalOpen(false);
      fetchBrands();
    } catch (err: any) {
      showError('Save Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this brand?')) return;
    try {
      await brandsApi.delete(id);
      success('Brand Deleted', 'Brand removed successfully.');
      fetchBrands();
    } catch (err: any) {
      showError('Delete Failed', err.message);
    }
  };

  const columns: ColumnDef<Brand>[] = [
    {
      key: 'name',
      header: 'Brand Name',
      sortable: true,
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center font-bold text-xs flex-shrink-0 border border-purple-100">
            {item.name.charAt(0)}
          </div>
          <div>
            <p className="font-semibold text-stone-900">{item.name}</p>
            {item.description && (
              <p className="text-[11px] text-stone-500 truncate max-w-xs">{item.description}</p>
            )}
          </div>
        </div>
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
        title="Brands Management"
        description="Maintain manufacturer brands and label trademarks for product attribution."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenCreate}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            New Brand
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={brands}
        isLoading={isLoading}
        searchPlaceholder="Search brands..."
        searchValue={search}
        onSearchChange={setSearch}
        totalItems={total}
        emptyTitle="No brands found"
        emptyDescription="Add manufacturer product lines and brands."
        emptyActionLabel="Add Brand"
        onEmptyAction={handleOpenCreate}
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Edit Brand' : 'Create Brand'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Brand Name *"
            placeholder="e.g. Cipla, Sun Pharma, Abbott"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <TextArea
            label="Description"
            placeholder="Optional summary or notes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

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
              {editingId ? 'Save Changes' : 'Create Brand'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
