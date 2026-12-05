import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { inventoryApi, InventoryItem } from '@/api/inventory.api';
import { inventoryTransactionsApi } from '@/api/inventory-transactions.api';
import { storesApi, Store } from '@/api/stores.api';
import { productsApi, Product } from '@/api/products.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { useToast } from '@/context/ToastContext';
import { formatNumber } from '@/utils/formatters';
import {
  Boxes,
  AlertTriangle,
  ArrowLeftRight,
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  SlidersHorizontal,
} from 'lucide-react';

export const InventoryListPage: React.FC = () => {
  const { success, error: showError } = useToast();

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [params, setParams] = useState({
    page: 1,
    limit: 10,
    search: '',
    storeId: '',
    sortBy: 'updatedAt',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  // Transaction Modal State
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [selectedInventory, setSelectedInventory] = useState<InventoryItem | null>(null);
  const [txType, setTxType] = useState<'IN' | 'OUT' | 'ADJUSTMENT' | 'DAMAGE' | 'RETURN'>('IN');
  const [quantityChanged, setQuantityChanged] = useState<number>(1);
  const [reason, setReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSubmittingTx, setIsSubmittingTx] = useState(false);

  // Create Inventory Record Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createStoreId, setCreateStoreId] = useState('');
  const [createProductId, setCreateProductId] = useState('');
  const [createQty, setCreateQty] = useState(0);
  const [createMinStock, setCreateMinStock] = useState(10);
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);

  const fetchInventory = async () => {
    setIsLoading(true);
    try {
      const res = await inventoryApi.getAll(params);
      setInventory(res?.data || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load inventory', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [params]);

  useEffect(() => {
    // Load stores & products for filters and creation
    const loadFilters = async () => {
      try {
        const [storesRes, productsRes] = await Promise.all([
          storesApi.getAll({ limit: 100 }),
          productsApi.getAll({ limit: 100 }),
        ]);
        setStores(storesRes.stores || []);
        setProducts(productsRes.products || []);
        if (storesRes.stores?.length) setCreateStoreId(storesRes.stores[0].id);
        if (productsRes.products?.length) setCreateProductId(productsRes.products[0].id);
      } catch (err: any) {
        showError('Lookup Error', 'Failed to load stores or product catalog: ' + (err.message || 'Network error'));
      }
    };
    loadFilters();
  }, []);

  const handleOpenTransaction = (item: InventoryItem) => {
    setSelectedInventory(item);
    setTxType('IN');
    setQuantityChanged(1);
    setReason('');
    setRemarks('');
    setIsTxModalOpen(true);
  };

  const handleExecuteTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInventory || quantityChanged <= 0) {
      showError('Please specify a positive quantity');
      return;
    }

    setIsSubmittingTx(true);
    try {
      await inventoryTransactionsApi.create({
        inventoryId: selectedInventory.id,
        transactionType: txType,
        quantityChanged: Number(quantityChanged),
        reason: reason || undefined,
        remarks: remarks || undefined,
        source: 'MANUAL',
      });
      success('Stock Adjusted', `Inventory quantity successfully updated.`);
      setIsTxModalOpen(false);
      fetchInventory();
    } catch (err: any) {
      showError('Transaction Failed', err.message);
    } finally {
      setIsSubmittingTx(false);
    }
  };

  const handleCreateInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createStoreId || !createProductId) {
      showError('Please select both Store and Product');
      return;
    }

    setIsSubmittingCreate(true);
    try {
      await inventoryApi.create({
        storeId: createStoreId,
        productId: createProductId,
        quantity: Number(createQty),
        minimumStock: Number(createMinStock),
      });
      success('Inventory Registered', 'Product successfully mapped to store stock ledger.');
      setIsCreateModalOpen(false);
      fetchInventory();
    } catch (err: any) {
      showError('Creation Failed', err.message);
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  const columns: ColumnDef<InventoryItem>[] = [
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
      key: 'quantity',
      header: 'Current Stock',
      align: 'right',
      render: (item) => (
        <div className="flex items-center justify-end gap-2">
          {item.isLowStock && (
            <span
              className="w-2 h-2 rounded-full bg-rose-500 animate-ping flex-shrink-0"
              title="Low Stock"
            />
          )}
          <span
            className={`font-bold text-sm ${
              item.quantity <= 0
                ? 'text-rose-600'
                : item.isLowStock
                  ? 'text-amber-600'
                  : 'text-stone-900'
            }`}
          >
            {formatNumber(item.quantity)}
          </span>
        </div>
      ),
    },
    {
      key: 'minimumStock',
      header: 'Safety Min',
      align: 'right',
      render: (item) => (
        <span className="font-mono text-stone-500 text-xs">
          {formatNumber(item.minimumStock)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Stock Status',
      align: 'center',
      render: (item) => {
        if (item.quantity <= 0) {
          return <StatusBadge status="OUT_OF_STOCK" />;
        }
        if (item.isLowStock) {
          return <StatusBadge status="PENDING" dot={false} />;
        }
        return <StatusBadge status="ACTIVE" />;
      },
    },
    {
      key: 'actions',
      header: 'Stock Actions',
      align: 'right',
      render: (item) => (
        <Button
          variant="outline"
          size="xs"
          onClick={() => handleOpenTransaction(item)}
          leftIcon={<ArrowLeftRight className="w-3 h-3 text-indigo-600" />}
        >
          Stock Movement
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Store Inventory & Stock"
        description="Monitor real-time warehouse inventory levels, minimum reorder thresholds, and execute stock adjustments."
        actions={
          <div className="flex items-center gap-2.5">
            <Link to="/inventory/low-stock">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
              >
                Low Stock Feeds
              </Button>
            </Link>
            <Link to="/inventory/transactions">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowLeftRight className="w-3.5 h-3.5" />}
              >
                Audit Log
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Store Stock
            </Button>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={inventory}
        isLoading={isLoading}
        searchPlaceholder="Search by product name or SKU..."
        searchValue={params.search}
        onSearchChange={(search) => setParams((prev) => ({ ...prev, search, page: 1 }))}
        currentPage={params.page}
        pageSize={params.limit}
        totalItems={total}
        onPageChange={(page) => setParams((prev) => ({ ...prev, page }))}
        onPageSizeChange={(limit) => setParams((prev) => ({ ...prev, limit, page: 1 }))}
        exportEndpoint="inventory"
        exportFilename="genc-inventory"
        filters={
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
        }
        emptyTitle="No inventory records found"
        emptyDescription="Map products to store locations to initialize stock tracking."
        emptyActionLabel="Register Stock Record"
        onEmptyAction={() => setIsCreateModalOpen(true)}
      />

      {/* Stock Movement Transaction Modal */}
      <Modal
        isOpen={isTxModalOpen}
        onClose={() => setIsTxModalOpen(false)}
        title="Execute Stock Movement"
        description={
          selectedInventory
            ? `${selectedInventory.product?.name} at ${selectedInventory.store?.name} (Current: ${selectedInventory.quantity} units)`
            : ''
        }
        maxWidth="md"
      >
        <form onSubmit={handleExecuteTransaction} className="space-y-4">
          <Select
            label="Transaction Movement Type *"
            value={txType}
            onChange={(e: any) => setTxType(e.target.value)}
            required
          >
            <option value="IN">Stock IN (Receive new purchase inventory)</option>
            <option value="OUT">Stock OUT (Manual dispatch / reduction)</option>
            <option value="RETURN">Customer Return (Restock items)</option>
            <option value="DAMAGE">Damaged / Expired Goods</option>
            <option value="ADJUSTMENT">Stock Count Audit (Override to new quantity)</option>
          </Select>

          <Input
            label={txType === 'ADJUSTMENT' ? 'New Total Quantity *' : 'Quantity To Move *'}
            type="number"
            min="1"
            value={quantityChanged}
            onChange={(e) => setQuantityChanged(Number(e.target.value))}
            required
          />

          <Input
            label="Reason / Purchase Order Ref"
            placeholder="e.g. Batch PO #9842 or Monthly Audit"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />

          <TextArea
            label="Remarks / Notes"
            placeholder="Optional inspector remarks..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsTxModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmittingTx}
            >
              Commit Movement
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Inventory Record Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Register Product Stock for Store"
        maxWidth="md"
      >
        <form onSubmit={handleCreateInventory} className="space-y-4">
          <Select
            label="Store *"
            value={createStoreId}
            onChange={(e) => setCreateStoreId(e.target.value)}
            required
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </Select>

          <Select
            label="Product *"
            value={createProductId}
            onChange={(e) => setCreateProductId(e.target.value)}
            required
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (SKU: {p.sku})
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Initial Quantity"
              type="number"
              min="0"
              value={createQty}
              onChange={(e) => setCreateQty(Number(e.target.value))}
              required
            />

            <Input
              label="Minimum Threshold"
              type="number"
              min="0"
              value={createMinStock}
              onChange={(e) => setCreateMinStock(Number(e.target.value))}
              required
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmittingCreate}
            >
              Register Record
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
