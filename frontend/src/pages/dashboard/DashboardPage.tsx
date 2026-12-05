import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  dashboardApi,
  DashboardSummary,
  SalesData,
  OrderTrends,
  PaymentStat,
  OutstandingStats,
  TopProduct,
} from '@/api/dashboard.api';
import { StatCard } from '@/components/data/StatCard';
import { AreaChartCard } from '@/components/charts/AreaChartCard';
import { BarChartCard } from '@/components/charts/BarChartCard';
import { DonutChartCard } from '@/components/charts/DonutChartCard';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Skeleton';
import { formatCurrency, formatNumber } from '@/utils/formatters';
import { useAuth } from '@/context/AuthContext';
import {
  IndianRupee,
  ShoppingCart,
  Package,
  Users,
  AlertTriangle,
  CreditCard,
  Plus,
  ArrowRight,
  Building2,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [salesData, setSalesData] = useState<SalesData | null>(null);
  const [orderTrends, setOrderTrends] = useState<OrderTrends | null>(null);
  const [payments, setPayments] = useState<PaymentStat[]>([]);
  const [outstanding, setOutstanding] = useState<OutstandingStats | null>(null);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setIsLoading(true);
      try {
        const [
          sumRes,
          salesRes,
          ordersRes,
          paymentsRes,
          outstandingRes,
          topProductsRes,
        ] = await Promise.all([
          dashboardApi.getSummary().catch(() => null),
          dashboardApi.getSales().catch(() => null),
          dashboardApi.getOrders().catch(() => null),
          dashboardApi.getPayments().catch(() => []),
          dashboardApi.getOutstanding().catch(() => null),
          dashboardApi.getTopProducts().catch(() => []),
        ]);

        setSummary(sumRes);
        setSalesData(salesRes);
        setOrderTrends(ordersRes);
        setPayments(paymentsRes || []);
        setOutstanding(outstandingRes);
        setTopProducts(topProductsRes || []);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (isLoading) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-3">
        <Spinner size="lg" />
        <p className="text-xs text-stone-500 font-medium">
          Loading business overview...
        </p>
      </div>
    );
  }

  // Transform sales data for AreaChart (last 14 days)
  const salesChartData = salesData?.daily
    ? Object.entries(salesData.daily)
        .slice(-14)
        .map(([date, val]) => ({
          label: date.split('-').slice(1).join('/'),
          value: val,
        }))
    : [];

  // Transform order volume for BarChart
  const ordersChartData = orderTrends?.dailyTrends
    ? Object.entries(orderTrends.dailyTrends)
        .slice(-14)
        .map(([date, count]) => ({
          label: date.split('-').slice(1).join('/'),
          value: count,
        }))
    : [];

  // Transform payment methods for DonutChart
  const paymentDonutData = payments.map((p) => ({
    name: p.method,
    value: p.totalAmount,
  }));

  const isStoreManager = user?.role === 'STORE_MANAGER';

  return (
    <div className="space-y-7">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-6 bg-gradient-to-r from-stone-900 to-stone-800 text-white rounded-3xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-[11px] font-semibold text-indigo-200">
              {isStoreManager ? `Store Dashboard: ${user?.storeName || 'Assigned Branch'}` : 'Admin Overview'}
            </span>
            <span className="text-xs text-stone-400">
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Welcome back, {user?.firstName || 'Manager'} 👋
          </h2>
          <p className="text-xs sm:text-sm text-stone-300">
            {isStoreManager
              ? `Operational metrics and live sales for ${user?.storeName || 'your store'}.`
              : "Here's what is happening across all distribution stores today."}
          </p>
        </div>

        {/* Quick action buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <Link to="/orders/new">
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              New Order
            </Button>
          </Link>
          <Link to="/products/new">
            <Button
              size="sm"
              variant="outline"
              className="bg-stone-800 text-white border-stone-700 hover:bg-stone-700 hover:text-white"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Product
            </Button>
          </Link>
          <Link to="/payments/new">
            <Button
              size="sm"
              variant="outline"
              className="bg-stone-800 text-white border-stone-700 hover:bg-stone-700 hover:text-white"
              leftIcon={<CreditCard className="w-3.5 h-3.5" />}
            >
              Record Payment
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Today's Sales"
          value={formatCurrency(summary?.todaysSales)}
          subtitle="Orders placed today"
          icon={IndianRupee}
          variant="indigo"
        />

        <StatCard
          title="Today's Orders"
          value={formatNumber(summary?.todaysOrders)}
          subtitle="Pending fulfillment"
          icon={ShoppingCart}
          variant="sky"
        />

        <StatCard
          title="Total Products"
          value={formatNumber(summary?.totalProducts)}
          subtitle="Active in catalog"
          icon={Package}
          variant="default"
        />

        <StatCard
          title="Total Customers"
          value={formatNumber(summary?.totalCustomers)}
          subtitle="Registered accounts"
          icon={Users}
          variant="default"
        />

        <StatCard
          title="Total Outstanding"
          value={formatCurrency(summary?.totalOutstanding)}
          subtitle="Store credits ledger"
          icon={CreditCard}
          variant="amber"
        />

        <StatCard
          title="Low Stock Alert"
          value={formatNumber(summary?.lowStockProducts)}
          subtitle="At or below minimum"
          icon={AlertTriangle}
          variant={summary?.lowStockProducts ? 'rose' : 'emerald'}
        />
      </div>

      {/* Primary Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AreaChartCard
          title="Revenue Trend (Last 14 Days)"
          subtitle="Daily sales value across all stores in INR"
          data={salesChartData}
          isCurrency={true}
          color="#4F46E5"
        />

        <BarChartCard
          title="Daily Order Volume"
          subtitle="Number of orders generated per day"
          data={ordersChartData}
          color="#6366F1"
        />
      </div>

      {/* Secondary Row: Payment Breakdown & Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Payment Breakdown Donut */}
        <DonutChartCard
          title="Payment Methods Breakdown"
          subtitle="Total volume settled by each channel"
          data={paymentDonutData}
          isCurrency={true}
          height={320}
        />

        {/* Top Selling Products Leaderboard */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 sm:p-6 border border-stone-200 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-sm font-semibold text-stone-900 tracking-tight">
                  Top Selling Products
                </h4>
                <p className="text-xs text-stone-500">
                  Best performing SKUs by quantity and total gross revenue
                </p>
              </div>
              <Link
                to="/products"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {topProducts.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-stone-400">
                No product sales recorded yet
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-100 text-stone-400 uppercase font-semibold">
                      <th className="pb-2.5">Product</th>
                      <th className="pb-2.5">SKU</th>
                      <th className="pb-2.5">Category</th>
                      <th className="pb-2.5 text-right">Units Sold</th>
                      <th className="pb-2.5 text-right">Gross Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {topProducts.slice(0, 5).map((prod) => (
                      <tr key={prod.productId} className="hover:bg-stone-50/70 transition-colors">
                        <td className="py-2.5 font-medium text-stone-900 max-w-[200px] truncate">
                          {prod.name}
                        </td>
                        <td className="py-2.5 text-stone-500 font-mono text-[11px]">
                          {prod.sku}
                        </td>
                        <td className="py-2.5 text-stone-600">
                          <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 font-medium text-[10px]">
                            {prod.category || 'General'}
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-semibold text-stone-900">
                          {formatNumber(prod.quantitySold)}
                        </td>
                        <td className="py-2.5 text-right font-bold text-emerald-600">
                          {formatCurrency(prod.totalRevenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tertiary Row: Outstanding Balances per Store & Top Debtors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Customer Outstanding */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-sm font-semibold text-stone-900 tracking-tight">
                Top Outstanding Customers
              </h4>
              <p className="text-xs text-stone-500">
                Highest ledger balances awaiting recovery
              </p>
            </div>
            <Link
              to="/outstanding"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              All Ledgers <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!outstanding?.topCustomers || outstanding.topCustomers.length === 0 ? (
            <div className="h-32 flex items-center justify-center text-xs text-stone-400">
              No outstanding records found
            </div>
          ) : (
            <div className="space-y-2.5">
              {outstanding.topCustomers.slice(0, 5).map((cust) => (
                <div
                  key={cust.code}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-stone-100 bg-stone-50/50 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-900 truncate">
                      {cust.name}
                    </p>
                    <p className="text-[10px] text-stone-400 font-mono">
                      {cust.code}
                    </p>
                  </div>
                  <span className="font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/50">
                    {formatCurrency(cust.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Store-wise Outstanding */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-sm font-semibold text-stone-900 tracking-tight">
                Store-Wise Outstanding Ledger
              </h4>
              <p className="text-xs text-stone-500">
                Distribution of pending receivables per store location
              </p>
            </div>
            {isStoreManager ? (
              <Link
                to="/outstanding"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                View Ledgers <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <Link
                to="/stores"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                Stores list <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {!outstanding?.storeWise || outstanding.storeWise.length === 0 ? (
            <div className="h-32 flex items-center justify-center text-xs text-stone-400">
              No store ledgers available
            </div>
          ) : (
            <div className="space-y-2.5">
              {outstanding.storeWise.slice(0, 5).map((store) => (
                <div
                  key={store.storeId}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-stone-100 bg-stone-50/50 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-3.5 h-3.5" />
                    </div>
                    <p className="font-semibold text-stone-900 truncate">
                      {store.storeName}
                    </p>
                  </div>
                  <span className="font-bold text-stone-900">
                    {formatCurrency(store.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
