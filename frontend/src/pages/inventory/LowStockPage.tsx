import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { inventoryApi, InventoryItem } from '@/api/inventory.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { formatNumber } from '@/utils/formatters';
import { ArrowLeft, AlertTriangle, Boxes, ArrowLeftRight } from 'lucide-react';

export const LowStockPage: React.FC = () => {
  const { error: showError } = useToast();

  const [lowStockItems, setLowStockItems] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchLowStock = async () => {
    setIsLoading(true);
    try {
      const data = await inventoryApi.getLowStock();
      setLowStockItems(data || []);
    } catch (err: any) {
      showError('Failed to load low stock feed', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLowStock();
  }, []);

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
      header: 'Available Stock',
      align: 'right',
      render: (item) => (
        <div className="flex items-center justify-end gap-2">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping flex-shrink-0" />
          <span className="font-bold text-sm text-rose-600 font-mono">
            {formatNumber(item.quantity)}
          </span>
        </div>
      ),
    },
    {
      key: 'minimumStock',
      header: 'Minimum Buffer',
      align: 'right',
      render: (item) => (
        <span className="font-mono text-stone-500 text-xs">
          {formatNumber(item.minimumStock)}
        </span>
      ),
    },
    {
      key: 'deficit',
      header: 'Deficit Quantity',
      align: 'right',
      render: (item) => {
        const deficit = item.minimumStock - item.quantity;
        return (
          <span className="font-bold text-xs text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
            +{deficit > 0 ? deficit : 0} units needed
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Low Stock Urgent Alerts"
        description="Active product items where current inventory has dropped below the prescribed safety threshold."
        actions={
          <Link to="/inventory">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back to Inventory
            </Button>
          </Link>
        }
      />

      <DataTable
        columns={columns}
        data={lowStockItems}
        isLoading={isLoading}
        emptyTitle="All stock levels optimal"
        emptyDescription="No products are currently below their minimum safety thresholds."
      />
    </div>
  );
};
