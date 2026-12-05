import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ordersApi, Order } from '@/api/orders.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Skeleton';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { useToast } from '@/context/ToastContext';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Printer,
  Package,
  Building2,
  MapPin,
  Clock,
  User,
  CreditCard,
  AlertCircle,
  Truck,
} from 'lucide-react';

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Status Change Modal
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDownloadingLabel, setIsDownloadingLabel] = useState(false);

  const fetchOrder = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await ordersApi.getById(id);
      setOrder(data);
      setSelectedStatus(data.orderStatus);
    } catch (err: any) {
      showError('Order Not Found', err.message);
      navigate('/orders');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleConfirmOrder = async () => {
    if (!id) return;
    setIsConfirming(true);
    try {
      await ordersApi.confirm(id);
      success('Order Confirmed', 'Order marked as CONFIRMED and inventory finalized.');
      fetchOrder();
    } catch (err: any) {
      showError('Confirmation Failed', err.message);
    } finally {
      setIsConfirming(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!id || !selectedStatus) return;
    setIsUpdatingStatus(true);
    try {
      await ordersApi.updateStatus(id, selectedStatus);
      success('Status Updated', `Order status set to ${selectedStatus}`);
      setIsStatusModalOpen(false);
      fetchOrder();
    } catch (err: any) {
      showError('Update Failed', err.message);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDownloadLabel = async () => {
    if (!order) return;
    setIsDownloadingLabel(true);
    try {
      await ordersApi.downloadShippingLabel(order.id, order.orderNumber);
      success('Download Started', 'Generated shipping label PDF');
    } catch (err: any) {
      showError('Download Failed', err.message);
    } finally {
      setIsDownloadingLabel(false);
    }
  };

  if (isLoading || !order) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-3">
        <Spinner size="lg" />
        <p className="text-xs text-stone-500 font-medium">
          Loading order details...
        </p>
      </div>
    );
  }

  const timelineSteps = ['PENDING', 'PROCESSING', 'CONFIRMED', 'COMPLETED'];
  const currentStepIdx = timelineSteps.indexOf(order.orderStatus);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title={`Order #${order.orderNumber}`}
        description={`Placed on ${formatDate(order.createdAt)} • Payment Method: ${order.paymentMethod}`}
        badge={<StatusBadge status={order.orderStatus} />}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link to="/orders">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
                Orders List
              </Button>
            </Link>

            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadLabel}
              isLoading={isDownloadingLabel}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Shipping Label PDF
            </Button>

            {order.orderStatus === 'PENDING' && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmOrder}
                isLoading={isConfirming}
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
              >
                Confirm Order
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsStatusModalOpen(true)}
            >
              Update Status
            </Button>
          </div>
        }
      />

      {/* Fulfillment Pipeline Progress Bar */}
      {order.orderStatus !== 'CANCELLED' && (
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card">
          <div className="flex items-center justify-between relative">
            <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-stone-100 -z-0" />
            {timelineSteps.map((step, idx) => {
              const isPassed = currentStepIdx >= idx;
              const isCurrent = currentStepIdx === idx;
              return (
                <div key={step} className="flex flex-col items-center relative z-10">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                      isPassed
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-stone-100 text-stone-400 border border-stone-200'
                    }`}
                  >
                    {isPassed ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                  </div>
                  <span
                    className={`text-[11px] font-semibold uppercase mt-2 tracking-wider ${
                      isCurrent ? 'text-indigo-600' : isPassed ? 'text-stone-800' : 'text-stone-400'
                    }`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Customer & Store Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Customer Information */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-3">
          <h3 className="text-xs font-semibold text-stone-400 uppercase tracking-wider flex items-center gap-1.5">
            <User className="w-3.5 h-3.5" /> Buyer / Customer Details
          </h3>
          <div className="space-y-1 text-xs">
            <p className="text-sm font-bold text-stone-900">{order.customer?.name}</p>
            <p className="text-stone-500 font-mono">Code: {order.customer?.customerCode}</p>
            <p className="text-stone-600">Phone: {order.customer?.phone || '—'}</p>
            <p className="text-stone-600 pt-1">
              Address: {[order.customer?.address, order.customer?.city, order.customer?.state, order.customer?.pincode].filter(Boolean).join(', ') || '—'}
            </p>
          </div>
        </div>

        {/* Fulfillment Store */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-3">
          <h3 className="text-xs font-semibold text-stone-400 uppercase tracking-wider flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" /> Fulfillment Store
          </h3>
          <div className="space-y-1 text-xs">
            <p className="text-sm font-bold text-stone-900">{order.store?.name}</p>
            <p className="text-stone-500 font-mono">Code: {order.store?.code}</p>
            <p className="text-stone-600">Email: {order.store?.email || '—'}</p>
            <p className="text-stone-600">Phone: {order.store?.phone || '—'}</p>
          </div>
        </div>
      </div>

      {/* Line Items Breakdown Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-card overflow-hidden">
        <div className="p-5 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900">
            Order Items ({order.orderItems?.length || 0})
          </h3>
          <StatusBadge status={order.paymentStatus} />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
              <tr>
                <th className="py-3 px-4">Item & SKU</th>
                <th className="py-3 px-4 text-right">Unit Price</th>
                <th className="py-3 px-4 text-right">Quantity</th>
                <th className="py-3 px-4 text-right">Discount</th>
                <th className="py-3 px-4 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {order.orderItems?.map((item) => (
                <tr key={item.id} className="hover:bg-stone-50/50">
                  <td className="py-3 px-4 font-semibold text-stone-900">
                    <p>{item.product?.name || '—'}</p>
                    <p className="text-[11px] text-stone-400 font-mono font-normal">
                      SKU: {item.product?.sku}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-stone-700">
                    {formatCurrency(item.unitPrice)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-stone-900">
                    {item.quantity}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-emerald-600">
                    - {formatCurrency(item.discount)}
                  </td>
                  <td className="py-3 px-4 text-right font-bold font-mono text-stone-900">
                    {formatCurrency(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Summary */}
        <div className="p-6 bg-stone-50/60 border-t border-stone-200 flex flex-col items-end space-y-2 text-xs">
          <div className="flex justify-between w-64 text-stone-600">
            <span>Subtotal:</span>
            <span className="font-mono">{formatCurrency(order.subtotal)}</span>
          </div>

          <div className="flex justify-between w-64 text-stone-600">
            <span>Discounts:</span>
            <span className="font-mono text-emerald-600">
              - {formatCurrency(order.discount)}
            </span>
          </div>

          <div className="flex justify-between w-64 text-stone-600">
            <span>GST / Tax:</span>
            <span className="font-mono">{formatCurrency(order.tax)}</span>
          </div>

          <div className="flex justify-between w-64 pt-2 border-t border-stone-200 text-sm font-bold text-stone-900">
            <span>Total Payable:</span>
            <span className="font-mono text-indigo-600 text-base">
              {formatCurrency(order.totalAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* Status Modal */}
      <Modal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        title="Update Order Status"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <Select
            label="Fulfillment Status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="PENDING">PENDING</option>
            <option value="PROCESSING">PROCESSING</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED (Restores Inventory)</option>
          </Select>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsStatusModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleUpdateStatus}
              isLoading={isUpdatingStatus}
            >
              Commit Status
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
