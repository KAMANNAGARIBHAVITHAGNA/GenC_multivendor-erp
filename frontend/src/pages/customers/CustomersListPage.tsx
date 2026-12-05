import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { customersApi, Customer } from '@/api/customers.api';
import { storesApi, Store } from '@/api/stores.api';
import { paymentsApi } from '@/api/payments.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { WhatsAppReminderModal } from '@/components/ui/WhatsAppReminderModal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { trackGAEvent } from '@/utils/analytics';
import { Plus, Users, RefreshCw, Eye, UserCheck, ShieldAlert, CreditCard, Upload, MessageCircle } from 'lucide-react';

export const CustomersListPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();
  const { user } = useAuth();
  const isStoreManager = user?.role === 'STORE_MANAGER';

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Payment Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentRemarks, setPaymentRemarks] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  // WhatsApp Reminder Modal State
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const [selectedWhatsAppCustomer, setSelectedWhatsAppCustomer] = useState<Customer | null>(null);

  const [params, setParams] = useState({
    page: 1,
    limit: 10,
    search: '',
    status: '',
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  const fetchCustomers = async () => {
    setIsLoading(true);
    try {
      const res = await customersApi.getAll(params);
      setCustomers(res?.data || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load customers', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [params]);

  useEffect(() => {
    const loadStores = async () => {
      try {
        const res = await storesApi.getAll({ limit: 100 });
        setStores(res.stores || []);
      } catch (err) {
        // ignore
      }
    };
    loadStores();
  }, []);

  const handleOpenPayment = (customer: Customer) => {
    setSelectedCustomer(customer);
    const targetStoreId = isStoreManager && user?.storeId ? user.storeId : (stores[0]?.id || '');
    setSelectedStoreId(targetStoreId);

    const storeLedger = customer.outstandings?.find((o) => o.storeId === targetStoreId);
    setPaymentAmount(storeLedger?.totalOutstanding || '');
    setPaymentMethod('CASH');
    setPaymentRef('');
    setPaymentRemarks('');
    setPaymentModalOpen(true);
  };

  const handleStoreChange = (newStoreId: string) => {
    setSelectedStoreId(newStoreId);
    const storeLedger = selectedCustomer?.outstandings?.find((o) => o.storeId === newStoreId);
    setPaymentAmount(storeLedger?.totalOutstanding || '');
  };

  const handleOpenWhatsApp = (customer: Customer) => {
    setSelectedWhatsAppCustomer(customer);
    setWhatsAppModalOpen(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !selectedStoreId || !paymentAmount || Number(paymentAmount) <= 0) return;

    setIsSubmittingPayment(true);
    try {
      const storeLedger = selectedCustomer.outstandings?.find((o) => o.storeId === selectedStoreId);
      await paymentsApi.create({
        customerId: selectedCustomer.id,
        storeId: selectedStoreId,
        customerOutstandingId: storeLedger?.id,
        amount: Number(paymentAmount),
        paymentMethod,
        referenceNumber: paymentRef,
        remarks: paymentRemarks,
      });
      trackGAEvent('customer_payment_recorded', {
        amount: Number(paymentAmount),
        paymentMethod,
        customerId: selectedCustomer.id,
        storeId: selectedStoreId,
      });
      success(
        'Payment Recorded',
        `Payment of ${formatCurrency(Number(paymentAmount))} recorded for ${selectedCustomer.name}.`,
      );
      setPaymentModalOpen(false);
      fetchCustomers();
    } catch (err: any) {
      showError('Payment Failed', err.message || 'Could not record payment');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const columns: ColumnDef<Customer>[] = [
    {
      key: 'name',
      header: 'Customer Name / ID',
      sortable: true,
      render: (item) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center flex-shrink-0 border border-indigo-100">
            {item.name.charAt(0)}
          </div>
          <div>
            <p className="font-semibold text-stone-900 leading-tight">{item.name}</p>
            <p className="text-[11px] text-stone-500 font-mono mt-0.5">{item.customerCode}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Phone / Contact',
      render: (item) => (
        <div className="text-xs">
          <p className="font-medium text-stone-800">{item.phone}</p>
          {item.email && <p className="text-[11px] text-stone-400">{item.email}</p>}
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location / City',
      render: (item) => (
        <span className="text-stone-600">
          {[item.city, item.state].filter(Boolean).join(', ') || '—'}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Account Type',
      render: (item) => (
        <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 font-medium text-[11px]">
          {item.type}
        </span>
      ),
    },
    {
      key: 'creditLimit',
      header: 'Approved Credit Limit',
      align: 'right',
      render: (item) => (
        <span className="font-bold text-stone-900 font-mono">
          {formatCurrency(item.creditLimit)}
        </span>
      ),
    },
    {
      key: 'outstanding',
      header: isStoreManager ? 'Store Outstanding' : 'Total Outstanding',
      align: 'right',
      render: (item) => {
        const storeOutstanding = isStoreManager
          ? item.outstandings?.find((o) => o.storeId === user?.storeId)?.totalOutstanding || 0
          : item.outstandings?.reduce((sum, o) => sum + (o.totalOutstanding || 0), 0) || 0;

        return (
          <div className="text-right">
            <span
              className={`font-mono text-xs font-bold ${
                storeOutstanding > 0 ? 'text-amber-700' : 'text-stone-400'
              }`}
            >
              {formatCurrency(storeOutstanding)}
            </span>
            {isStoreManager && item.outstandings && item.outstandings.length > 1 && (
              <p className="text-[10px] text-stone-400">
                All: {formatCurrency(item.outstandings.reduce((s, o) => s + (o.totalOutstanding || 0), 0))}
              </p>
            )}
          </div>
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
      render: (item) => {
        const storeOutstanding = isStoreManager
          ? item.outstandings?.find((o) => o.storeId === user?.storeId)?.totalOutstanding || 0
          : item.outstandings?.reduce((sum, o) => sum + (o.totalOutstanding || 0), 0) || 0;

        const isPhoneMissing = !item.phone || !item.phone.trim();

        return (
          <div
            className="flex items-center justify-end gap-1.5 flex-wrap sm:flex-nowrap"
            onClick={(e) => e.stopPropagation()}
          >
            {storeOutstanding > 0 && (
              <Button
                variant="outline"
                size="xs"
                disabled={isPhoneMissing}
                onClick={() => handleOpenWhatsApp(item)}
                className="text-emerald-700 border-emerald-300 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 whitespace-nowrap"
                leftIcon={<MessageCircle className="w-3 h-3 text-emerald-600" />}
                title={isPhoneMissing ? 'Phone number missing or blank' : 'Send Payment Reminder'}
              >
                Remind
              </Button>
            )}
            <Button
              variant="outline"
              size="xs"
              onClick={() => handleOpenPayment(item)}
              className="text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 whitespace-nowrap"
              leftIcon={<CreditCard className="w-3 h-3" />}
            >
              Record Payment
            </Button>
            <Link to={`/customers/${item.id}/dashboard`}>
              <Button variant="outline" size="xs" leftIcon={<Eye className="w-3 h-3" />} className="whitespace-nowrap">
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
        title="Customer Accounts & Retailers"
        description="Directory of wholesale distributors, retail pharmacies, credit limits and associated contact ledgers."
        actions={
          <div className="flex items-center gap-2.5">
            <Link to="/customers/import">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Upload className="w-3.5 h-3.5 text-indigo-600" />}
              >
                Import Excel
              </Button>
            </Link>
            <Link to="/customers/new">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                New Customer
              </Button>
            </Link>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={customers}
        isLoading={isLoading}
        searchPlaceholder="Search by name, customer ID, or phone number..."
        searchValue={params.search}
        onSearchChange={(search) => setParams((prev) => ({ ...prev, search, page: 1 }))}
        currentPage={params.page}
        pageSize={params.limit}
        totalItems={total}
        onPageChange={(page) => setParams((prev) => ({ ...prev, page }))}
        onPageSizeChange={(limit) => setParams((prev) => ({ ...prev, limit, page: 1 }))}
        onRowClick={(item) => navigate(`/customers/${item.id}/dashboard`)}
        exportEndpoint="customers"
        exportFilename="genc-customers"
        emptyTitle="No registered customers"
        emptyDescription="Add retail and wholesale accounts or upload an Excel workbook to start processing orders and credits."
        emptyActionLabel="Add Customer"
        onEmptyAction={() => navigate('/customers/new')}
      />

      {/* Payment Modal */}
      <Modal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title="Record Customer Payment"
        maxWidth="md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-700 space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-stone-600">Customer:</span>
              <span className="font-bold text-stone-900">{selectedCustomer?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-stone-600">Customer Code:</span>
              <span className="font-mono text-stone-700">{selectedCustomer?.customerCode}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-stone-200">
              <span className="font-semibold text-amber-700">Target Store Outstanding:</span>
              <span className="font-bold text-amber-700 font-mono">
                {formatCurrency(
                  selectedCustomer?.outstandings?.find((o) => o.storeId === selectedStoreId)?.totalOutstanding || 0,
                )}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              {isStoreManager ? (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
                  <span className="font-medium text-emerald-900">Settling Store: </span>
                  <strong>{user?.storeName}</strong>
                </div>
              ) : (
                <Select
                  label="Select Settling Store *"
                  value={selectedStoreId}
                  onChange={(e) => handleStoreChange(e.target.value)}
                  required
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </Select>
              )}
            </div>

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
            placeholder="e.g. UPI Ref Number / Cheque No."
            value={paymentRef}
            onChange={(e) => setPaymentRef(e.target.value)}
          />

          <Input
            label="Remarks (Optional)"
            placeholder="Additional notes for receipt..."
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
              Confirm & Settle Amount
            </Button>
          </div>
        </form>
      </Modal>

      {/* Debt Recovery Reminder Modal */}
      <WhatsAppReminderModal
        isOpen={whatsAppModalOpen}
        onClose={() => {
          setWhatsAppModalOpen(false);
          setSelectedWhatsAppCustomer(null);
        }}
        customer={selectedWhatsAppCustomer}
        storeName={
          isStoreManager
            ? user?.storeName
            : selectedWhatsAppCustomer?.outstandings?.find((o) => (o.totalOutstanding || 0) > 0)?.store?.name ||
              stores[0]?.name
        }
        storeId={isStoreManager ? user?.storeId : undefined}
        outstandingBalance={
          selectedWhatsAppCustomer
            ? isStoreManager
              ? selectedWhatsAppCustomer.outstandings?.find((o) => o.storeId === user?.storeId)?.totalOutstanding || 0
              : selectedWhatsAppCustomer.outstandings?.reduce((sum, o) => sum + (o.totalOutstanding || 0), 0) || 0
            : 0
        }
        billDate={selectedWhatsAppCustomer?.lastBilledDate}
      />
    </div>
  );
};
