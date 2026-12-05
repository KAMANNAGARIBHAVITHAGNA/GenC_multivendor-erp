import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { paymentsApi, PaymentRecord } from '@/api/payments.api';
import { storesApi, Store } from '@/api/stores.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { Plus, CreditCard, Receipt, FileText } from 'lucide-react';

export const PaymentsListPage: React.FC = () => {
  const { error: showError } = useToast();

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stores, setStores] = useState<Store[]>([]);

  const [params, setParams] = useState({
    page: 1,
    limit: 10,
    searchPaymentNumber: '',
    storeId: '',
    paymentMethod: '',
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  const fetchPayments = async () => {
    setIsLoading(true);
    try {
      const res = await paymentsApi.getAll(params);
      setPayments(res?.data || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load payments', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [params]);

  useEffect(() => {
    const loadStores = async () => {
      try {
        const res = await storesApi.getAll({ limit: 100 });
        setStores(res.stores || []);
      } catch (err: any) {
        showError('Store Filter Error', 'Failed to load store list: ' + (err.message || 'Network error'));
      }
    };
    loadStores();
  }, []);

  const columns: ColumnDef<PaymentRecord>[] = [
    {
      key: 'paymentNumber',
      header: 'Receipt #',
      render: (item) => (
        <div>
          <p className="font-mono font-semibold text-stone-900 leading-tight">
            {item.paymentNumber}
          </p>
          <p className="text-[11px] text-stone-400 mt-0.5">
            {formatDate(item.createdAt)}
          </p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Payer Account',
      render: (item) => (
        <div>
          <p className="font-semibold text-stone-900 leading-tight">
            {item.customer?.name || '—'}
          </p>
          <p className="text-[11px] text-stone-400 font-mono">
            {item.customer?.customerCode}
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
      key: 'paymentMethod',
      header: 'Payment Channel',
      render: (item) => (
        <span className="px-2.5 py-1 rounded-md bg-stone-100 font-medium text-[11px] text-stone-700">
          {item.paymentMethod}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Settled Amount',
      align: 'right',
      render: (item) => (
        <span className="font-bold text-sm text-emerald-700 font-mono">
          {formatCurrency(item.amount)}
        </span>
      ),
    },
    {
      key: 'referenceNumber',
      header: 'Bank / UTR Ref',
      render: (item) => (
        <span className="font-mono text-stone-500 text-xs">
          {item.referenceNumber || 'N/A'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (item) => <StatusBadge status={item.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment Receipts & Settlements"
        description="Record collections against outstanding customer ledgers and view transaction receipts."
        actions={
          <Link to="/payments/new">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Record Payment
            </Button>
          </Link>
        }
      />

      <DataTable
        columns={columns}
        data={payments}
        isLoading={isLoading}
        searchPlaceholder="Search by receipt number..."
        searchValue={params.searchPaymentNumber}
        onSearchChange={(searchPaymentNumber) =>
          setParams((prev) => ({ ...prev, searchPaymentNumber, page: 1 }))
        }
        currentPage={params.page}
        pageSize={params.limit}
        totalItems={total}
        onPageChange={(page) => setParams((prev) => ({ ...prev, page }))}
        onPageSizeChange={(limit) => setParams((prev) => ({ ...prev, limit, page: 1 }))}
        exportEndpoint="payments"
        exportFilename="genc-payment-receipts"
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
        emptyTitle="No payment records found"
        emptyDescription="Record customer settlements to recover outstanding ledger balances."
        emptyActionLabel="Record Payment"
        onEmptyAction={() => {}}
      />
    </div>
  );
};
