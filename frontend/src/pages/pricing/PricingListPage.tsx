import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { pricingApi, PricingItem, PriceComparisonResult } from '@/api/pricing.api';
import { storesApi, Store } from '@/api/stores.api';
import { productsApi, Product } from '@/api/products.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/utils/formatters';
import {
  Tag,
  Upload,
  Plus,
  ArrowLeftRight,
  TrendingDown,
  Edit2,
  Scale,
  Trash2,
} from 'lucide-react';

export const PricingListPage: React.FC = () => {
  const { success, error: showError } = useToast();
  const { user } = useAuth();
  const isStoreManager = user?.role === 'STORE_MANAGER';

  const [pricing, setPricing] = useState<PricingItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [params, setParams] = useState({
    page: 1,
    limit: 10,
    search: '',
    storeId: isStoreManager && user?.storeId ? user.storeId : '',
    sortBy: 'updatedAt',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [storeId, setStoreId] = useState(isStoreManager && user?.storeId ? user.storeId : '');
  const [productId, setProductId] = useState('');
  const [mrp, setMrp] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Compare Modal State
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [compareData, setCompareData] = useState<PriceComparisonResult | null>(null);
  const [isComparing, setIsComparing] = useState(false);

  const fetchPricing = async () => {
    setIsLoading(true);
    try {
      const res = await pricingApi.getAll(params);
      setPricing(res?.data || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load pricing data', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPricing();
  }, [params]);

  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [storesRes, productsRes] = await Promise.all([
          storesApi.getAll({ limit: 100 }),
          productsApi.getAll({ limit: 100 }),
        ]);
        setStores(storesRes.stores || []);
        setProducts(productsRes.products || []);
        if (storesRes.stores?.length) setStoreId(storesRes.stores[0].id);
        if (productsRes.products?.length) setProductId(productsRes.products[0].id);
      } catch (err: any) {
        showError('Lookup Error', 'Failed to load stores or products: ' + (err.message || 'Network error'));
      }
    };
    loadLookups();
  }, []);

  const handleOpenCreate = () => {
    setEditingId(null);
    setMrp(100);
    setSellingPrice(90);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: PricingItem) => {
    setEditingId(item.id);
    setStoreId(item.storeId);
    setProductId(item.productId);
    setMrp(item.mrp);
    setSellingPrice(item.sellingPrice);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this pricing record?')) return;
    try {
      await pricingApi.delete(id);
      success('Deleted', 'Pricing record deleted successfully.');
      fetchPricing();
    } catch (err: any) {
      showError('Delete Failed', err.message);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sellingPrice > mrp) {
      showError('Validation Error', 'Selling price cannot exceed MRP');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await pricingApi.update(editingId, { mrp: Number(mrp), sellingPrice: Number(sellingPrice) });
        success('Pricing Updated', 'Selling price updated successfully.');
      } else {
        await pricingApi.create({
          storeId,
          productId,
          mrp: Number(mrp),
          sellingPrice: Number(sellingPrice),
        });
        success('Pricing Created', 'New store pricing entry created.');
      }
      setIsModalOpen(false);
      fetchPricing();
    } catch (err: any) {
      showError('Save Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompare = async (item: PricingItem) => {
    setIsComparing(true);
    setIsCompareModalOpen(true);
    try {
      const data = await pricingApi.compare(item.productId);
      setCompareData(data);
    } catch (err: any) {
      showError('Comparison Failed', err.message);
      setIsCompareModalOpen(false);
    } finally {
      setIsComparing(false);
    }
  };

  const columns: ColumnDef<PricingItem>[] = [
    {
      key: 'product',
      header: 'Product / SKU',
      render: (item) => (
        <div>
          <p className="font-semibold text-stone-900 leading-tight">
            {item.product?.name || '—'}
          </p>
          <p className="text-[11px] text-stone-400 font-mono mt-0.5">
            SKU: {item.product?.sku || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'store',
      header: 'Store Location',
      render: (item) => (
        <span className="font-medium text-stone-700">
          {item.store?.name || '—'}
        </span>
      ),
    },
    {
      key: 'mrp',
      header: 'Maximum Retail (MRP)',
      align: 'right',
      render: (item) => (
        <span className="font-mono text-stone-500 line-through text-xs">
          {formatCurrency(item.mrp)}
        </span>
      ),
    },
    {
      key: 'sellingPrice',
      header: 'Selling Price',
      align: 'right',
      render: (item) => (
        <span className="font-bold text-stone-900 font-mono text-sm">
          {formatCurrency(item.sellingPrice)}
        </span>
      ),
    },
    {
      key: 'margin',
      header: 'Retail Discount',
      align: 'right',
      render: (item) => {
        const discountPct = item.mrp > 0 ? ((item.mrp - item.sellingPrice) / item.mrp) * 100 : 0;
        return (
          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold text-[11px] border border-emerald-200/60">
            {discountPct.toFixed(1)}% OFF
          </span>
        );
      },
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
            onClick={() => handleCompare(item)}
            className="p-1.5 text-indigo-600 hover:bg-indigo-50"
            title="Compare across stores"
          >
            <Scale className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => handleOpenEdit(item)}
            className="p-1.5"
            title="Edit price"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => handleDelete(item.id)}
            className="p-1.5 text-rose-600 hover:bg-rose-50"
            title="Delete price"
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
        title={isStoreManager ? `${user?.storeName || 'Store'} Pricing & Price Lists` : 'Store Pricing & Price Lists'}
        description={
          isStoreManager
            ? `Manage location-specific Maximum Retail Price (MRP) and B2B Selling Prices for ${user?.storeName || 'your store'}. Exports are strictly isolated to your store.`
            : 'Maintain location-specific Maximum Retail Price (MRP) and discounted B2B Selling Prices per SKU.'
        }
        actions={
          <div className="flex items-center gap-2.5">
            <Link to="/pricing/import">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Upload className="w-3.5 h-3.5" />}
              >
                Import Excel
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenCreate}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Store Price
            </Button>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={pricing}
        isLoading={isLoading}
        searchPlaceholder="Search by product name or SKU..."
        searchValue={params.search}
        onSearchChange={(search) => setParams((prev) => ({ ...prev, search, page: 1 }))}
        currentPage={params.page}
        pageSize={params.limit}
        totalItems={total}
        onPageChange={(page) => setParams((prev) => ({ ...prev, page }))}
        onPageSizeChange={(limit) => setParams((prev) => ({ ...prev, limit, page: 1 }))}
        exportEndpoint="pricing"
        exportFilename="genc-store-pricing"
        filters={
          isStoreManager ? (
            <div className="rounded-xl border border-emerald-200 py-1.5 px-3 text-xs bg-emerald-50 text-emerald-800 font-medium">
              Store: {user?.storeName || 'Assigned Branch'}
            </div>
          ) : (
            <select
              value={params.storeId}
              onChange={(e) => setParams((prev) => ({ ...prev, storeId: e.target.value, page: 1 }))}
              className="rounded-xl border border-stone-200 py-2 px-3 text-xs bg-white text-stone-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Stores</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )
        }
        emptyTitle="No pricing records found"
        emptyDescription="Define prices for store locations to enable order calculations."
        emptyActionLabel="Add Store Price"
        onEmptyAction={handleOpenCreate}
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? 'Edit Store Price' : 'Add Store Price'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editingId ? (
            <>
              {isStoreManager ? (
                <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-xs space-y-1">
                  <span className="font-semibold text-stone-700">Store Assignment:</span>
                  <p className="font-medium text-emerald-800">{user?.storeName || 'Your Assigned Store'}</p>
                </div>
              ) : (
                <Select
                  label="Store Location *"
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                  required
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </Select>
              )}

              <Select
                label="Product SKU *"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                required
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (SKU: {p.sku})
                  </option>
                ))}
              </Select>
            </>
          ) : (
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-sm text-stone-600 space-y-1 mb-2">
              <div>
                <span className="font-semibold text-stone-800">Store:</span>{' '}
                {stores.find(s => s.id === storeId)?.name || 'Unknown Store'}
              </div>
              <div>
                <span className="font-semibold text-stone-800">Product:</span>{' '}
                {products.find(p => p.id === productId)?.name || 'Unknown Product'}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="MRP (Maximum Retail) *"
              type="number"
              step="0.01"
              min="0.01"
              value={mrp}
              onChange={(e) => setMrp(Number(e.target.value))}
              required
            />

            <Input
              label="B2B Selling Price *"
              type="number"
              step="0.01"
              min="0.01"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(Number(e.target.value))}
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
              {editingId ? 'Update Price' : 'Save Pricing'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Cross-Store Price Comparison Modal */}
      <Modal
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
        title="Cross-Store Price Comparison"
        description={compareData?.product?.name}
        maxWidth="lg"
      >
        <div className="space-y-4">
          {compareData?.priceMismatch && (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800 flex items-center justify-between">
              <span>
                Price variation detected: High ₹{compareData.highestPrice} vs Low ₹{compareData.lowestPrice}
              </span>
              <span className="font-bold text-amber-900">
                Δ ₹{compareData.priceDifference.toFixed(2)}
              </span>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-stone-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
                <tr>
                  <th className="py-2.5 px-3">Store Location</th>
                  <th className="py-2.5 px-3 text-right">MRP</th>
                  <th className="py-2.5 px-3 text-right">Selling Price</th>
                  <th className="py-2.5 px-3 text-right">Discount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {compareData?.pricingData.map((p, idx) => (
                  <tr key={idx} className="hover:bg-stone-50">
                    <td className="py-2.5 px-3 font-medium text-stone-900">
                      {p.store.name} ({p.store.code})
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-stone-500">
                      {formatCurrency(p.mrp)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-stone-900 font-mono">
                      {formatCurrency(p.sellingPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-emerald-600">
                      {(((p.mrp - p.sellingPrice) / p.mrp) * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>
    </div>
  );
};
