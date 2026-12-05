import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  inventoryTransactionsApi,
  InventoryTransaction,
} from '@/api/inventory-transactions.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { formatDate, formatNumber } from '@/utils/formatters';
import { ArrowLeft, ArrowUpRight, ArrowDownRight, RefreshCw, FileText } from 'lucide-react';

export const TransactionsPage: React.FC = () => {
  const { error: showError } = useToast();

  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [txType, setTxType] = useState('');

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const res = await inventoryTransactionsApi.getAll({
        page,
        limit,
        transactionType: txType || undefined,
      });
      setTransactions(res?.data || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load transaction audit logs', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [page, limit, txType]);

  const columns: ColumnDef<InventoryTransaction>[] = [
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (item) => (
        <span className="font-medium text-stone-700">
          {formatDate(item.createdAt)}
        </span>
      ),
    },
    {
      key: 'transactionType',
      header: 'Movement Type',
      render: (item) => {
        const typeConfig = {
          IN: { label: 'Stock IN', variant: 'success' as const, icon: <ArrowDownRight className="w-3 h-3 text-emerald-600" /> },
          OUT: { label: 'Stock OUT', variant: 'danger' as const, icon: <ArrowUpRight className="w-3 h-3 text-rose-600" /> },
          RETURN: { label: 'Return Restock', variant: 'info' as const, icon: <RefreshCw className="w-3 h-3 text-sky-600" /> },
          DAMAGE: { label: 'Damaged / Write-off', variant: 'warning' as const, icon: <FileText className="w-3 h-3 text-amber-600" /> },
          ADJUSTMENT: { label: 'Audit Adjustment', variant: 'default' as const, icon: <FileText className="w-3 h-3 text-indigo-600" /> },
        };
        const config = typeConfig[item.transactionType] || { label: item.transactionType, variant: 'neutral' as const, icon: null };

        return (
          <div className="flex items-center gap-1.5">
            {config.icon}
            <Badge variant={config.variant} size="sm">
              {config.label}
            </Badge>
          </div>
        );
      },
    },
    {
      key: 'product',
      header: 'Product / Store',
      render: (item) => (
        <div>
          <p className="font-semibold text-stone-900 leading-tight">
            {item.inventory?.product?.name || '—'}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">
            Store: <span className="font-medium text-stone-700">{item.inventory?.store?.name || '—'}</span> • SKU: <span className="font-mono text-stone-600">{item.inventory?.product?.sku || '—'}</span>
          </p>
        </div>
      ),
    },
    {
      key: 'qtyMovement',
      header: 'Before ➔ After',
      align: 'center',
      render: (item) => (
        <div className="font-mono text-xs text-stone-600">
          <span>{formatNumber(item.previousQuantity)}</span>
          <span className="mx-1.5 text-stone-300">➔</span>
          <span className="font-bold text-stone-900">{formatNumber(item.newQuantity)}</span>
          <span className="text-[11px] text-stone-400 ml-1.5">
            ({item.transactionType === 'OUT' || item.transactionType === 'DAMAGE' ? '-' : '+'}{item.quantity})
          </span>
        </div>
      ),
    },
    {
      key: 'source',
      header: 'Source',
      render: (item) => (
        <span className="px-2 py-0.5 rounded-md bg-stone-100 font-mono text-[11px] text-stone-700">
          {item.source}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Reason & Remarks',
      render: (item) => (
        <div className="text-xs">
          <p className="text-stone-800 font-medium">{item.reason || '—'}</p>
          {item.remarks && <p className="text-[11px] text-stone-500 italic">{item.remarks}</p>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Audit Transactions"
        description="Immutable chronological ledger of every stock movement, incoming shipment, dispatch, and physical audit."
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
        data={transactions}
        isLoading={isLoading}
        currentPage={page}
        pageSize={limit}
        totalItems={total}
        onPageChange={setPage}
        onPageSizeChange={(newLimit) => {
          setLimit(newLimit);
          setPage(1);
        }}
        filters={
          <select
            value={txType}
            onChange={(e) => {
              setTxType(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-stone-200 py-2 px-3 text-xs bg-white text-stone-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Movement Types</option>
            <option value="IN">Stock IN</option>
            <option value="OUT">Stock OUT</option>
            <option value="RETURN">Customer Return</option>
            <option value="DAMAGE">Damaged Goods</option>
            <option value="ADJUSTMENT">Audit Adjustment</option>
          </select>
        }
        emptyTitle="No transaction logs recorded"
        emptyDescription="Transactions will appear here automatically when stock movements or orders occur."
      />
    </div>
  );
};
