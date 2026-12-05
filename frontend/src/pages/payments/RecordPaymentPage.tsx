import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { paymentsApi } from '@/api/payments.api';
import { customersApi, Customer } from '@/api/customers.api';
import { storesApi, Store } from '@/api/stores.api';
import { outstandingApi, OutstandingLedger } from '@/api/outstanding.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { formatCurrency } from '@/utils/formatters';
import { ArrowLeft, CreditCard, Save, IndianRupee, AlertCircle } from 'lucide-react';

export const RecordPaymentPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [ledgers, setLedgers] = useState<OutstandingLedger[]>([]);

  const [customerId, setCustomerId] = useState('');
  const [storeId, setStoreId] = useState('');
  const [matchedLedger, setMatchedLedger] = useState<OutstandingLedger | null>(null);

  const [amount, setAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [custRes, storesRes] = await Promise.all([
          customersApi.getAll({ limit: 100 }),
          storesApi.getAll({ limit: 100 }),
        ]);
        setCustomers(custRes.data || []);
        setStores(storesRes.stores || []);
        if (custRes.data?.length) setCustomerId(custRes.data[0].id);
        if (storesRes.stores?.length) setStoreId(storesRes.stores[0].id);
      } catch (err: any) {
        showError('Lookup Error', 'Failed to load customer or store accounts: ' + (err.message || 'Network error'));
      }
    };
    loadLookups();
  }, []);

  // When customer or store changes, find the matching outstanding ledger
  useEffect(() => {
    if (!customerId || !storeId) {
      setMatchedLedger(null);
      return;
    }

    const checkOutstanding = async () => {
      try {
        const res = await outstandingApi.getAll({ customerId, storeId, limit: 1 });
        if (res.data?.length > 0) {
          const found = res.data[0];
          setMatchedLedger(found);
          setAmount(found.totalOutstanding);
        } else {
          setMatchedLedger(null);
          setAmount(0);
        }
      } catch (err: any) {
        setMatchedLedger(null);
        showError('Ledger Check Failed', 'Could not verify customer outstanding balance: ' + (err.message || 'Network error'));
      }
    };
    checkOutstanding();
  }, [customerId, storeId]);

  const requiresReference = ['UPI', 'CARD', 'BANK_TRANSFER'].includes(paymentMethod);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedLedger) {
      showError('No Ledger Found', 'Selected customer has no outstanding balance at this store.');
      return;
    }
    if (amount <= 0) {
      showError('Validation Error', 'Payment amount must be greater than zero.');
      return;
    }
    if (amount > matchedLedger.totalOutstanding) {
      showError(
        'Excess Payment',
        `Amount (${formatCurrency(amount)}) exceeds total outstanding (${formatCurrency(matchedLedger.totalOutstanding)})`,
      );
      return;
    }
    if (requiresReference && !referenceNumber.trim()) {
      showError(
        'Reference Required',
        `Bank Reference / UTR Number is required for ${paymentMethod} settlements.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await paymentsApi.create({
        customerId,
        storeId,
        customerOutstandingId: matchedLedger.id,
        amount: Number(amount),
        paymentMethod,
        referenceNumber: referenceNumber || undefined,
        remarks: remarks || undefined,
      });
      success('Payment Recorded', `Successfully credited ${formatCurrency(amount)} to ledger.`);
      navigate('/payments');
    } catch (err: any) {
      showError('Payment Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader
        title="Record Customer Settlement"
        description="Receive payment and settle outstanding balances on the customer's store credit ledger."
        actions={
          <Link to="/payments">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back to Payments
            </Button>
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Customer Account *"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              required
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.customerCode})
                </option>
              ))}
            </Select>

            <Select
              label="Receiving Store *"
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
          </div>

          {/* Ledger Status Alert */}
          {matchedLedger ? (
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
              <div>
                <p className="font-semibold">Active Outstanding Ledger</p>
                <p className="text-amber-700 text-[11px] mt-0.5">
                  Total previously settled: {formatCurrency(matchedLedger.totalPaid)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase font-bold text-amber-700">Due Balance</p>
                <p className="text-base font-bold font-mono text-amber-900">
                  {formatCurrency(matchedLedger.totalOutstanding)}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-500 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-stone-400" />
              <span>No outstanding ledger balance for this customer at the selected store.</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <Input
              label="Settlement Amount (INR) *"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              leftIcon={<IndianRupee className="w-4 h-4" />}
              required
              disabled={!matchedLedger}
            />

            <Select
              label="Payment Channel *"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              disabled={!matchedLedger}
            >
              <option value="UPI">UPI / Instant QR</option>
              <option value="CASH">Cash in Hand</option>
              <option value="BANK_TRANSFER">Bank Transfer (NEFT / IMPS)</option>
              <option value="CARD">Card POS Terminal</option>
            </Select>

            <div className="sm:col-span-2">
              <Input
                label={`Bank Reference / UTR Number${requiresReference ? ' *' : ''}`}
                placeholder="e.g. UPI/123456789/SBIN or Cheque #8892"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                disabled={!matchedLedger}
                required={requiresReference}
              />
            </div>

            <div className="sm:col-span-2">
              <TextArea
                label="Remarks / Receipt Notes"
                placeholder="Optional notes..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                disabled={!matchedLedger}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/payments')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              disabled={!matchedLedger || amount <= 0}
              leftIcon={<CreditCard className="w-4 h-4" />}
            >
              Record Payment Receipt
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};
