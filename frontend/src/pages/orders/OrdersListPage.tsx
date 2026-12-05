import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ordersApi, Order } from '@/api/orders.api';
import { storesApi, Store } from '@/api/stores.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { Plus, ShoppingCart, Eye, FileText, CheckCircle2 } from 'lucide-react';

export const OrdersListPage: React.FC = () => {
  const navigate = useNavigate();
  const { error: showError } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stores, setStores] = useState<Store[]>([]);

  const [params, setParams] = useState({
    page: 1,
    limit: 10,
    search: '',
    storeId: '',
    orderStatus: '',
    paymentStatus: '',
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const res = await ordersApi.getAll(params);
      setOrders(res?.data || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load orders', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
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

  const columns: ColumnDef<Order>[] = [
    {
      key: 'orderNumber',
      header: 'Order # / Date',
      render: (item) => (
        <div>
          <p className="font-mono font-semibold text-indigo-600 leading-tight">
            {item.orderNumber}
          </p>
          <p className="text-[11px] text-stone-400 mt-0.5">
            {formatDate(item.createdAt)}
          </p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer / Buyer',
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
      header: 'Fulfillment Store',
      render: (item) => (
        <span className="font-medium text-stone-700">
          {item.store?.name || '—'}
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Payment Method',
      render: (item) => (
        <span className="px-2 py-0.5 rounded-md bg-stone-100 font-medium text-[11px] text-stone-700">
          {item.paymentMethod}
        </span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Order Total',
      align: 'right',
      render: (item) => (
        <span className="font-bold text-sm text-stone-900 font-mono">
          {formatCurrency(item.totalAmount)}
        </span>
      ),
    },
    {
      key: 'paymentStatus',
      header: 'Payment',
      align: 'center',
      render: (item) => <StatusBadge status={item.paymentStatus} />,
    },
    {
      key: 'orderStatus',
      header: 'Fulfillment',
      align: 'center',
      render: (item) => <StatusBadge status={item.orderStatus} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (item) => (
        <div
          className="flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Link to={`/orders/${item.id}`}>
            <Button variant="ghost" size="xs" className="p-1.5" title="View details">
              <Eye className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders & Invoices"
        description="Process buyer dispatch orders, track real-time fulfillment stages, and manage credit allocations."
        actions={
          <Link to="/orders/new">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Create New Order
            </Button>
          </Link>
        }
      />

      <DataTable
        columns={columns}
        data={orders}
        isLoading={isLoading}
        searchPlaceholder="Search by order number or customer..."
        searchValue={params.search}
        onSearchChange={(search) => setParams((prev) => ({ ...prev, search, page: 1 }))}
        currentPage={params.page}
        pageSize={params.limit}
        totalItems={total}
        onPageChange={(page) => setParams((prev) => ({ ...prev, page }))}
        onPageSizeChange={(limit) => setParams((prev) => ({ ...prev, limit, page: 1 }))}
        onRowClick={(item) => navigate(`/orders/${item.id}`)}
        exportEndpoint="orders"
        exportFilename="genc-orders"
        filters={
          <div className="flex items-center gap-2">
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

            <select
              value={params.orderStatus}
              onChange={(e) =>
                setParams((prev) => ({ ...prev, orderStatus: e.target.value, page: 1 }))
              }
              className="rounded-xl border border-stone-200 py-2 px-3 text-xs bg-white text-stone-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="PROCESSING">PROCESSING</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
        }
        emptyTitle="No orders placed yet"
        emptyDescription="Create your first dispatch order to allocate stock and update accounts."
        emptyActionLabel="Create First Order"
        onEmptyAction={() => navigate('/orders/new')}
      />
    </div>
  );
};
