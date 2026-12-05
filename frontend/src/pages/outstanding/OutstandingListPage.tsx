import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { outstandingApi, OutstandingLedger } from '@/api/outstanding.api';
import { storesApi, Store } from '@/api/stores.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { paymentsApi } from '@/api/payments.api';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { CreditCard, Eye, Plus, Building2, Upload, Lock } from 'lucide-react';

export const OutstandingListPage: React.FC = () => {
  const navigate = useNavigate();
  const { error: showError } = useToast();
  const { user } = useAuth();
  const isStoreManager = user?.role === 'STORE_MANAGER';

  const [ledgers, setLedgers] = useState<OutstandingLedger[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stores, setStores] = useState<Store[]>([]);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedLedger, setSelectedLedger] = useState<OutstandingLedger | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentRemarks, setPaymentRemarks] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  const handleOpenPayment = (ledger: OutstandingLedger) => {
    setSelectedLedger(ledger);
    setPaymentAmount(ledger.totalOutstanding);
    setPaymentMethod('CASH');
    setPaymentRef('');
    setPaymentRemarks('');
    setPaymentModalOpen(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLedger || !paymentAmount || paymentAmount <= 0) return;

    setIsSubmittingPayment(true);
    try {
      await paymentsApi.create({
        customerId: selectedLedger.customerId,
        storeId: selectedLedger.storeId,
        customerOutstandingId: selectedLedger.id,
        amount: Number(paymentAmount),
        paymentMethod,
        referenceNumber: paymentRef,
        remarks: paymentRemarks,
      });
      // @ts-ignore
      if (window.toastSuccess) window.toastSuccess('Payment Recorded', 'Amount has been successfully updated.');
      setPaymentModalOpen(false);
      fetchOutstanding();
    } catch (err: any) {
      // @ts-ignore
      if (window.toastError) window.toastError('Payment Failed', err.message);
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const [params, setParams] = useState({
    page: 1,
    limit: 10,
    searchCustomerName: '',
    storeId: '',
    sortBy: 'totalOutstanding',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  const fetchOutstanding = async () => {
    setIsLoading(true);
    try {
      const res = await outstandingApi.getAll(params);
      setLedgers(res?.data || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load outstanding ledgers', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOutstanding();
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

  const columns: ColumnDef<OutstandingLedger>[] = [
    {
      key: 'customer',
      header: 'Customer Account',
      render: (item) => (
        <div>
          <p className="font-semibold text-stone-900 leading-tight">
            {item.customer?.name || '—'}
          </p>
          <p className="text-[11px] text-stone-400 font-mono mt-0.5">
            {item.customer?.customerCode} • {item.customer?.phone}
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
      key: 'totalOutstanding',
      header: 'Current Outstanding',
      align: 'right',
      sortable: true,
      render: (item) => (
        <span className="font-bold text-sm text-amber-700 font-mono">
          {formatCurrency(item.totalOutstanding)}
        </span>
      ),
    },
    {
      key: 'totalPaid',
      header: 'Total Settled (Paid)',
      align: 'right',
      render: (item) => (
        <span className="font-mono text-emerald-700 font-medium text-xs">
          {formatCurrency(item.totalPaid)}
        </span>
      ),
    },
    {
      key: 'lastPayment',
      header: 'Last Payment Recorded',
      render: (item) => (
        <div className="text-xs">
          <p className="font-mono text-stone-800 font-medium">
            {formatCurrency(item.lastPaymentAmount)}
          </p>
          <p className="text-[11px] text-stone-400">
            {item.lastPaymentDate ? formatDate(item.lastPaymentDate) : 'No payments yet'}
          </p>
        </div>
      ),
    },
    {
      key: 'creditLimitUsed',
      header: 'Credit Drawn',
      align: 'right',
      render: (item) => (
        <span className="font-mono text-xs text-stone-600">
          {formatCurrency(item.creditLimitUsed)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Ledger Status',
      align: 'center',
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (item) => {
        const canEdit = !isStoreManager || item.storeId === user?.storeId;

        return (
          <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
            {canEdit ? (
              <Button 
                variant="outline" 
                size="xs" 
                onClick={() => handleOpenPayment(item)}
                className="text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
              >
                Record Payment
              </Button>
            ) : (
              <span
                className="text-[11px] text-stone-400 font-medium px-2 py-1 bg-stone-100/80 rounded border border-stone-200 cursor-not-allowed select-none inline-flex items-center gap-1"
                title="Only this store's manager or Admin can edit this outstanding balance"
              >
                <Lock className="w-3 h-3 text-stone-400" /> Read-Only
              </span>
            )}
            <Link to={`/customers/${item.customerId}/dashboard`}>
              <Button variant="outline" size="xs" leftIcon={<Eye className="w-3 h-3" />}>
                Ledger
              </Button>
            </Link>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Outstanding & Store Ledgers"
        description={
          isStoreManager
            ? `Full customer outstanding directory. You can edit outstanding payments for ${user?.storeName || 'your store'}. Data downloads are locked to your store.`
            : "Monitor credit line balances, pending receivables, and recovery history across all stores."
        }
        actions={
          <div className="flex items-center gap-2.5">
            <Link to="/payments/new">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<CreditCard className="w-3.5 h-3.5" />}
              >
                Record Payment
              </Button>
            </Link>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={ledgers}
        isLoading={isLoading}
        searchPlaceholder="Search by customer name..."
        searchValue={params.searchCustomerName}
        onSearchChange={(searchCustomerName) =>
          setParams((prev) => ({ ...prev, searchCustomerName, page: 1 }))
        }
        sortBy={params.sortBy}
        sortOrder={params.sortOrder}
        onSort={(col) =>
          setParams((prev) => ({
            ...prev,
            sortBy: col,
            sortOrder: prev.sortBy === col && prev.sortOrder === 'asc' ? 'desc' : 'asc',
            page: 1,
          }))
        }
        currentPage={params.page}
        pageSize={params.limit}
        totalItems={total}
        onPageChange={(page) => setParams((prev) => ({ ...prev, page }))}
        onPageSizeChange={(limit) => setParams((prev) => ({ ...prev, limit, page: 1 }))}
        onRowClick={(item) => navigate(`/customers/${item.customerId}/dashboard`)}
        exportEndpoint="outstanding"
        exportFilename="genc-outstanding-ledgers"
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
        emptyTitle="No outstanding ledger records"
        emptyDescription="Outstanding records are generated automatically upon order fulfillment or data synchronization."
      />

      {/* Payment Modal */}
      <Modal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title="Record Payment"
        maxWidth="md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg text-sm text-stone-700 mb-4 space-y-1">
            <div className="flex justify-between">
              <span className="font-semibold">Customer:</span>
              <span>{selectedLedger?.customer?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Store:</span>
              <span>{selectedLedger?.store?.name}</span>
            </div>
            <div className="flex justify-between pt-1 mt-1 border-t border-stone-200">
              <span className="font-semibold text-amber-700">Current Outstanding:</span>
              <span className="font-bold text-amber-700">
                ₹{(selectedLedger?.totalOutstanding || 0).toFixed(2)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Amount Paid *"
              type="number"
              step="0.01"
              min="0.01"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value ? Number(e.target.value) : '')}
              required
            />
            <Select
              label="Payment Method *"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              required
            >
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CARD">Card / POS</option>
            </Select>
          </div>

          <Input
            label="Reference Number / Transaction ID"
            placeholder="e.g. UPI Ref Number"
            value={paymentRef}
            onChange={(e) => setPaymentRef(e.target.value)}
          />

          <Input
            label="Remarks (Optional)"
            placeholder="Any additional notes..."
            value={paymentRemarks}
            onChange={(e) => setPaymentRemarks(e.target.value)}
          />

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPaymentModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSubmittingPayment}
            >
              Confirm Payment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
