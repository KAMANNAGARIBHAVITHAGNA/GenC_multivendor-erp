import React, { useState, useEffect } from 'react';
import { categoriesApi, Category, CategoryTreeItem } from '@/api/categories.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { useToast } from '@/context/ToastContext';
import { Plus, FolderTree, Edit2, Trash2 } from 'lucide-react';

export const CategoriesPage: React.FC = () => {
  const { success, error: showError } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Create/Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const res = await categoriesApi.getAll({ search, limit: 50 });
      setCategories(res?.categories || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load categories', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [search]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setParentId('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description || '');
    setParentId(cat.parentId || '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      if (editingId) {
        await categoriesApi.update(editingId, {
          name,
          description: description || undefined,
          parentId: parentId || undefined,
        });
        success('Category Updated', `"${name}" updated successfully.`);
      } else {
        await categoriesApi.create({
          name,
          description: description || undefined,
          parentId: parentId || undefined,
        });
        success('Category Created', `"${name}" added successfully.`);
      }
      setIsModalOpen(false);
      fetchCategories();
    } catch (err: any) {
      showError('Save Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await categoriesApi.delete(id);
      success('Category Deleted', 'Category removed successfully.');
      fetchCategories();
    } catch (err: any) {
      showError('Delete Failed', err.message);
    }
  };

  const columns: ColumnDef<Category>[] = [
    {
      key: 'name',
      header: 'Category Name',
      sortable: true,
      render: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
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
      key: 'parent',
      header: 'Parent Hierarchy',
      render: (item) => (
        <span className="text-stone-600">
          {item.parent?.name ? (
            <span className="px-2 py-0.5 rounded-md bg-stone-100 font-medium text-[11px]">
              {item.parent.name}
            </span>
          ) : (
            <span className="text-stone-400">Root Category</span>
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
        title="Product Categories"
        description="Organize pharmaceutical and FMCG products into nested parent-child hierarchies."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenCreate}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            New Category
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={categories}
        isLoading={isLoading}
        searchPlaceholder="Search categories..."
        searchValue={search}
        onSearchChange={setSearch}
        totalItems={total}
        emptyTitle="No categories found"
        emptyDescription="Create your first root category to begin classifying products."
        emptyActionLabel="Add Category"
        onEmptyAction={handleOpenCreate}
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Edit Category' : 'Create Category'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Category Name *"
            placeholder="e.g. Antibiotics, Personal Care"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <Select
            label="Parent Category (Optional)"
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
          >
            <option value="">None (Top-level Root Category)</option>
            {categories
              .filter((c) => c.id !== editingId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </Select>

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
              {editingId ? 'Save Changes' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
