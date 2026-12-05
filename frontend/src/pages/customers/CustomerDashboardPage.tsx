import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { customerDashboardApi, CustomerDashboardData } from '@/api/customer-dashboard.api';
import { paymentsApi } from '@/api/payments.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Tabs, TabItem } from '@/components/ui/Tabs';
import { Spinner } from '@/components/ui/Skeleton';
import { FileUpload } from '@/components/ui/FileUpload';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowLeft,
  Users,
  CreditCard,
  ShoppingCart,
  Receipt,
  Paperclip,
  Phone,
  Mail,
  Building2,
  Trash2,
  Download,
  Plus,
  Lock,
} from 'lucide-react';

export const CustomerDashboardPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { success, error: showError } = useToast();
  const { user } = useAuth();
  const isStoreManager = user?.role === 'STORE_MANAGER';

  const [data, setData] = useState<CustomerDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ledgers');

  // Payment Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedLedger, setSelectedLedger] = useState<any | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentRemarks, setPaymentRemarks] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  // Attachment upload
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);

  const fetch360 = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const res = await customerDashboardApi.get360Data(id);
      setData(res);
    } catch (err: any) {
      showError('Failed to load profile', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetch360();
  }, [id]);

  const handleUploadAttachment = async () => {
    if (!id || attachmentFiles.length === 0) return;
    setIsUploadingAttachment(true);
    try {
      await customerDashboardApi.uploadAttachment(id, attachmentFiles[0]);
      success('File Uploaded', 'Document attached to customer account.');
      setAttachmentFiles([]);
      fetch360();
    } catch (err: any) {
      showError('Upload Failed', err.message);
    } finally {
      setIsUploadingAttachment(false);
    }
  };

  const handleDeleteAttachment = async (attachId: string) => {
    try {
      await customerDashboardApi.deleteAttachment(attachId);
      success('Attachment Removed', 'File deleted successfully.');
      fetch360();
    } catch (err: any) {
      showError('Delete Failed', err.message);
    }
  };

  const handleOpenPayment = (ledger?: any) => {
    const targetLedger =
      ledger ||
      (isStoreManager
        ? data?.outstandings?.find((o) => (o.storeId || o.store?.id) === user?.storeId)
        : data?.outstandings?.[0]) ||
      null;

    setSelectedLedger(targetLedger);
    setPaymentAmount(targetLedger?.totalOutstanding || '');
    setPaymentMethod('CASH');
    setPaymentRef('');
    setPaymentRemarks('');
    setPaymentModalOpen(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !selectedLedger || !paymentAmount || Number(paymentAmount) <= 0) return;

    setIsSubmittingPayment(true);
    try {
      await paymentsApi.create({
        customerId: data.id,
        storeId: selectedLedger.storeId || selectedLedger.store?.id || user?.storeId || '',
        customerOutstandingId: selectedLedger.id,
        amount: Number(paymentAmount),
        paymentMethod,
        referenceNumber: paymentRef,
        remarks: paymentRemarks,
      });
      success('Payment Recorded', `Payment of ${formatCurrency(Number(paymentAmount))} recorded.`);
      setPaymentModalOpen(false);
      fetch360();
    } catch (err: any) {
      showError('Payment Failed', err.message || 'Could not record payment');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  if (isLoading || !data) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-3">
        <Spinner size="lg" />
        <p className="text-xs text-stone-500 font-medium">
          Loading 360° customer ledger...
        </p>
      </div>
    );
  }

  // Calculate total outstanding across all stores
  const totalOutstanding =
    data.outstandings?.reduce((sum, o) => sum + o.totalOutstanding, 0) || 0;
  const availableCredit = Math.max(0, data.creditLimit - totalOutstanding);

  const tabs: TabItem[] = [
    { id: 'ledgers', label: 'Store Outstanding', count: data.outstandings?.length || 0 },
    { id: 'orders', label: 'Recent Orders', count: data.orders?.length || 0 },
    { id: 'payments', label: 'Payment Receipts', count: data.payments?.length || 0 },
    { id: 'attachments', label: 'Documents & KYC', count: data.attachments?.length || 0 },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <PageHeader
        title={data.name}
        description={`Customer ID: ${data.customerCode} • Phone: ${data.phone}`}
        badge={<StatusBadge status={data.status} />}
        actions={
          <div className="flex items-center gap-2">
            <Link to="/customers">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
                Customer List
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenPayment()}
              className="text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
              leftIcon={<CreditCard className="w-3.5 h-3.5" />}
            >
              Record Payment
            </Button>
            <Link to="/orders/new">
              <Button variant="primary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />}>
                New Order
              </Button>
            </Link>
    </div>
        }
      />

      {/* Credit Limits Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Total Approved Credit Limit
          </p>
          <h3 className="text-2xl font-bold text-stone-900 mt-1 font-mono">
            {formatCurrency(data.creditLimit)}
          </h3>
          <p className="text-[11px] text-stone-500 mt-1">Master account ceiling</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Total Outstanding Balance
          </p>
          <h3 className="text-2xl font-bold text-amber-600 mt-1 font-mono">
            {formatCurrency(totalOutstanding)}
          </h3>
          <p className="text-[11px] text-stone-500 mt-1">Across all store locations</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Available Credit Buffer
          </p>
          <h3 className="text-2xl font-bold text-emerald-600 mt-1 font-mono">
            {formatCurrency(availableCredit)}
          </h3>
          <p className="text-[11px] text-stone-500 mt-1">Ready for new credit orders</p>
        </div>
      </div>

      {/* Tabbed Profile Content */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-card overflow-hidden">
        <div className="px-6 pt-4">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        </div>

        <div className="p-6">
          {/* 1. Store Ledgers Tab */}
          {activeTab === 'ledgers' && (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
                    <tr>
                      <th className="py-3 px-4">Store Location</th>
                      <th className="py-3 px-4 text-right">Current Outstanding</th>
                      <th className="py-3 px-4 text-right">Total Settled (Paid)</th>
                      <th className="py-3 px-4 text-right">Last Recovery Amount</th>
                      <th className="py-3 px-4">Last Billed Date</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {data.outstandings && data.outstandings.length > 0 ? (
                      data.outstandings.map((o) => (
                        <tr key={o.id} className="hover:bg-stone-50">
                          <td className="py-3.5 px-4 font-semibold text-stone-900">
                            {o.store?.name} ({o.store?.code})
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-amber-700 font-mono">
                            {formatCurrency(o.totalOutstanding)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-emerald-700 font-medium">
                            {formatCurrency(o.totalPaid)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-stone-700">
                            {formatCurrency(o.lastPaymentAmount)}
                          </td>
                          <td className="py-3.5 px-4 text-stone-600">
                            {formatDate(o.lastPaymentDate)}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {!isStoreManager || (o.storeId || o.store?.id) === user?.storeId ? (
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => handleOpenPayment(o)}
                                className="text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                              >
                                Record Payment
                              </Button>
                            ) : (
                              <span className="text-[11px] text-stone-400 font-medium px-2 py-1 bg-stone-100 rounded border border-stone-200 cursor-not-allowed select-none inline-flex items-center gap-1">
                                <Lock className="w-3 h-3 text-stone-400" /> Read-Only
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-stone-400">
                          No store ledger entries recorded for this customer.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. Orders Tab */}
          {activeTab === 'orders' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
                  <tr>
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Store</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Total Amount</th>
                    <th className="py-3 px-4">Payment Method</th>
                    <th className="py-3 px-4 text-center">Payment Status</th>
                    <th className="py-3 px-4 text-center">Order Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {data.orders && data.orders.length > 0 ? (
                    data.orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-stone-50">
                        <td className="py-3.5 px-4 font-mono font-semibold text-indigo-600">
                          <Link to={`/orders/${ord.id}`} className="hover:underline">
                            {ord.orderNumber}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-stone-800">
                          {ord.store?.name || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-stone-600">
                          {formatDate(ord.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-stone-900 font-mono">
                          {formatCurrency(ord.totalAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-stone-700">
                          {ord.paymentMethod}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <StatusBadge status={ord.paymentStatus} />
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <StatusBadge status={ord.orderStatus} />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-stone-400">
                        No orders recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 3. Payments Tab */}
          {activeTab === 'payments' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
                  <tr>
                    <th className="py-3 px-4">Receipt #</th>
                    <th className="py-3 px-4">Store</th>
                    <th className="py-3 px-4 text-right">Settled Amount</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {data.payments && data.payments.length > 0 ? (
                    data.payments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-stone-50">
                        <td className="py-3.5 px-4 font-mono font-semibold text-stone-900">
                          {pay.paymentNumber}
                        </td>
                        <td className="py-3.5 px-4 text-stone-800">{pay.store?.name}</td>
                        <td className="py-3.5 px-4 text-right font-bold text-emerald-700 font-mono">
                          {formatCurrency(pay.amount)}
                        </td>
                        <td className="py-3.5 px-4 text-stone-700">{pay.paymentMethod}</td>
                        <td className="py-3.5 px-4 text-stone-600">{formatDate(pay.createdAt)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-stone-400">
                        No payment receipts recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 4. Attachments Tab */}
          {activeTab === 'attachments' && (
            <div className="space-y-6">
              {/* Existing documents */}
              <div>
                <h4 className="text-xs font-semibold text-stone-700 uppercase tracking-wider mb-3">
                  Attached KYC & Regulatory Documents
                </h4>
                {data.attachments && data.attachments.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {data.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between p-3 rounded-xl border border-stone-200 bg-stone-50/50 text-xs shadow-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                            <Paperclip className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-900 truncate">
                              {att.fileName}
                            </p>
                            <p className="text-[10px] text-stone-400">
                              Uploaded {formatDate(att.createdAt)}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => handleDeleteAttachment(att.id)}
                          className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-stone-100 transition-colors"
                          title="Delete file"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-stone-400 italic">
                    No documents uploaded for this customer yet.
                  </p>
                )}
              </div>

              {/* Upload new attachment */}
              <div className="pt-4 border-t border-stone-100 space-y-3">
                <h4 className="text-xs font-semibold text-stone-700 uppercase tracking-wider">
                  Upload New Document / License
                </h4>
                <FileUpload
                  accept=".pdf, .png, .jpg, .jpeg"
                  maxSizeMB={15}
                  fileTypeLabel="Document (.pdf, .png, .jpg)"
                  selectedFiles={attachmentFiles}
                  onFileSelect={(files) => setAttachmentFiles(files)}
                  onRemoveFile={() => setAttachmentFiles([])}
                />

                {attachmentFiles.length > 0 && (
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={handleUploadAttachment}
                      isLoading={isUploadingAttachment}
                    >
                      Attach Document
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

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
              <span className="font-bold text-stone-900">{data?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-stone-600">Store:</span>
              <span className="font-medium text-stone-900">{selectedLedger?.store?.name || user?.storeName || 'Store Location'}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-stone-200">
              <span className="font-semibold text-amber-700">Store Outstanding Balance:</span>
              <span className="font-bold text-amber-700 font-mono">
                {formatCurrency(selectedLedger?.totalOutstanding || 0)}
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
            placeholder="e.g. UPI Ref Number / Cheque No."
            value={paymentRef}
            onChange={(e) => setPaymentRef(e.target.value)}
          />

          <Input
            label="Remarks (Optional)"
            placeholder="Receipt or billing notes..."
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
    </div>
  );
};
