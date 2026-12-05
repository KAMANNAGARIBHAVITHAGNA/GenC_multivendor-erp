import React, { useState, useEffect } from 'react';
import { reportsApi } from '@/api/reports.api';
import { storesApi, Store } from '@/api/stores.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { Tabs, TabItem } from '@/components/ui/Tabs';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Skeleton';
import { ExportButton } from '@/components/data/ExportButton';
import { formatCurrency, formatNumber, formatDate } from '@/utils/formatters';
import { useToast } from '@/context/ToastContext';
import {
  BarChart3,
  Calendar,
  CreditCard,
  Building2,
  Package,
  Boxes,
  TrendingUp,
  Layers,
  Users,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  Zap,
  Filter,
  ArrowRight,
} from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const { error: showError } = useToast();

  const [activeTab, setActiveTab] = useState('sales');
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [salesReport, setSalesReport] = useState<any | null>(null);
  const [paymentsReport, setPaymentsReport] = useState<any | null>(null);
  const [outstandingReport, setOutstandingReport] = useState<any | null>(null);
  const [inventoryReport, setInventoryReport] = useState<any | null>(null);
  const [productsReport, setProductsReport] = useState<any | null>(null);
  const [storesReport, setStoresReport] = useState<any | null>(null);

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

  const fetchReport = async () => {
    setIsLoading(true);
    const query = {
      storeId: selectedStoreId || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    };

    try {
      if (activeTab === 'growth') {
        setIsLoading(false);
        return;
      }

      if (activeTab === 'sales') {
        const res = await reportsApi.getSales(query);
        setSalesReport(res);
      } else if (activeTab === 'payments') {
        const res = await reportsApi.getPayments(query);
        setPaymentsReport(res);
      } else if (activeTab === 'outstanding') {
        const res = await reportsApi.getOutstanding(query);
        setOutstandingReport(res);
      } else if (activeTab === 'inventory') {
        const res = await reportsApi.getInventory(query);
        setInventoryReport(res);
      } else if (activeTab === 'products') {
        const res = await reportsApi.getProducts(query);
        setProductsReport(res);
      } else if (activeTab === 'stores') {
        const res = await reportsApi.getStores(query);
        setStoresReport(res);
      }
    } catch (err: any) {
      showError('Report Query Failed', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [activeTab, selectedStoreId, startDate, endDate]);

  const tabs: TabItem[] = [
    { id: 'sales', label: 'Sales & Revenue' },
    { id: 'payments', label: 'Collections' },
    { id: 'outstanding', label: 'Aging Outstanding' },
    { id: 'inventory', label: 'Inventory Valuation' },
    { id: 'products', label: 'Product Sales' },
    { id: 'stores', label: 'Store Performance' },
    { id: 'growth', label: 'Product Analytics & Funnel' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enterprise Analytics & Reports"
        description="Comprehensive accounting, dispatch analytics, store performance rankings, and exportable ledger statements."
        actions={
          <div className="flex items-center gap-2">
            <ExportButton
              endpoint={
                activeTab === 'sales'
                  ? 'sales-report'
                  : activeTab === 'payments'
                    ? 'payment-report'
                    : activeTab === 'outstanding'
                      ? 'outstanding-report'
                      : activeTab === 'inventory'
                        ? 'inventory-report'
                        : 'orders'
              }
              filename={`genc-${activeTab}-report`}
              queryParams={{ storeId: selectedStoreId, startDate, endDate }}
            />
          </div>
        }
      />

      {/* Global Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-card flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={selectedStoreId}
            onChange={(e) => setSelectedStoreId(e.target.value)}
            className="rounded-xl border border-stone-200 py-2 px-3 bg-white text-stone-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Stores (Consolidated)</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <span className="text-stone-500 font-medium">From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-xl border border-stone-200 py-1.5 px-3 bg-white text-stone-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-stone-500 font-medium">To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-xl border border-stone-200 py-1.5 px-3 bg-white text-stone-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {(selectedStoreId || startDate || endDate) && (
          <Button
            variant="ghost"
            size="xs"
            onClick={() => {
              setSelectedStoreId('');
              setStartDate('');
              setEndDate('');
            }}
          >
            Clear Filters
          </Button>
        )}
      </div>

      {/* Report Tabs */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-card overflow-hidden">
        <div className="px-6 pt-4">
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        </div>

        <div className="p-6">
          {isLoading ? (
            <div className="h-64 flex flex-col items-center justify-center gap-3">
              <Spinner size="lg" />
              <p className="text-xs text-stone-500">Querying database aggregation models...</p>
            </div>
          ) : (
            <>
              {/* 1. Sales Report Tab */}
              {activeTab === 'sales' && salesReport && (
                <div className="space-y-6">
                  {/* Financial Summary Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                      <p className="text-[10px] uppercase font-semibold text-stone-400">
                        Total Orders
                      </p>
                      <h4 className="text-xl font-bold text-stone-900 mt-1">
                        {formatNumber(salesReport.summary?.totalOrders)}
                      </h4>
                    </div>

                    <div className="p-4 bg-indigo-50/60 rounded-xl border border-indigo-100">
                      <p className="text-[10px] uppercase font-semibold text-indigo-500">
                        Gross Sales
                      </p>
                      <h4 className="text-xl font-bold text-indigo-700 mt-1 font-mono">
                        {formatCurrency(salesReport.summary?.totalSales)}
                      </h4>
                    </div>

                    <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-100">
                      <p className="text-[10px] uppercase font-semibold text-emerald-600">
                        Net Sales
                      </p>
                      <h4 className="text-xl font-bold text-emerald-700 mt-1 font-mono">
                        {formatCurrency(salesReport.summary?.netSales)}
                      </h4>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                      <p className="text-[10px] uppercase font-semibold text-stone-400">
                        Total Discounts
                      </p>
                      <h4 className="text-xl font-bold text-stone-700 mt-1 font-mono">
                        {formatCurrency(salesReport.summary?.totalDiscount)}
                      </h4>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80">
                      <p className="text-[10px] uppercase font-semibold text-stone-400">
                        GST / Taxes
                      </p>
                      <h4 className="text-xl font-bold text-stone-700 mt-1 font-mono">
                        {formatCurrency(salesReport.summary?.totalTax)}
                      </h4>
                    </div>
                  </div>

                  {/* Breakdown Table */}
                  <div className="overflow-x-auto rounded-xl border border-stone-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
                        <tr>
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3 text-right">Orders</th>
                          <th className="py-2.5 px-3 text-right">Gross Sales</th>
                          <th className="py-2.5 px-3 text-right">Discount</th>
                          <th className="py-2.5 px-3 text-right">Tax</th>
                          <th className="py-2.5 px-3 text-right">Net Sales</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {salesReport.daily &&
                          Object.entries(salesReport.daily).map(([day, val]: any) => (
                            <tr key={day} className="hover:bg-stone-50">
                              <td className="py-2 px-3 font-medium text-stone-900">{day}</td>
                              <td className="py-2 px-3 text-right font-mono">{val.orders}</td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-stone-900">
                                {formatCurrency(val.sales)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-stone-500">
                                {formatCurrency(val.discount)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-stone-500">
                                {formatCurrency(val.tax)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                                {formatCurrency(val.netSales)}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 2. Payments Report Tab */}
              {activeTab === 'payments' && paymentsReport && (
                <div className="overflow-x-auto rounded-xl border border-stone-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
                      <tr>
                        <th className="py-2.5 px-3">Payment #</th>
                        <th className="py-2.5 px-3">Customer</th>
                        <th className="py-2.5 px-3">Store</th>
                        <th className="py-2.5 px-3">Method</th>
                        <th className="py-2.5 px-3 text-right">Amount</th>
                        <th className="py-2.5 px-3">Reference</th>
                        <th className="py-2.5 px-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {paymentsReport.data?.map((p: any) => (
                        <tr key={p.paymentNumber} className="hover:bg-stone-50">
                          <td className="py-2 px-3 font-mono font-semibold text-indigo-600">
                            {p.paymentNumber}
                          </td>
                          <td className="py-2 px-3 font-medium text-stone-900">{p.customer}</td>
                          <td className="py-2 px-3 text-stone-700">{p.store}</td>
                          <td className="py-2 px-3 text-stone-600">{p.paymentMethod}</td>
                          <td className="py-2 px-3 text-right font-bold font-mono text-emerald-700">
                            {formatCurrency(p.amount)}
                          </td>
                          <td className="py-2 px-3 font-mono text-stone-400">
                            {p.referenceNumber || '—'}
                          </td>
                          <td className="py-2 px-3 text-stone-500">
                            {formatDate(p.paymentDate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 3. Outstanding Report Tab */}
              {activeTab === 'outstanding' && outstandingReport && (
                <div className="overflow-x-auto rounded-xl border border-stone-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
                      <tr>
                        <th className="py-2.5 px-3">Customer</th>
                        <th className="py-2.5 px-3">Store Location</th>
                        <th className="py-2.5 px-3 text-right">Total Outstanding</th>
                        <th className="py-2.5 px-3 text-right">Total Settled</th>
                        <th className="py-2.5 px-3 text-right">Credit Used</th>
                        <th className="py-2.5 px-3">Last Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {outstandingReport.data?.map((o: any, idx: number) => (
                        <tr key={idx} className="hover:bg-stone-50">
                          <td className="py-2 px-3 font-semibold text-stone-900">
                            {o.customer} ({o.customerCode})
                          </td>
                          <td className="py-2 px-3 text-stone-700">{o.store}</td>
                          <td className="py-2 px-3 text-right font-bold font-mono text-amber-700">
                            {formatCurrency(o.totalOutstanding)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-emerald-700">
                            {formatCurrency(o.totalPaid)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-stone-600">
                            {formatCurrency(o.creditLimitUsed)}
                          </td>
                          <td className="py-2 px-3 text-stone-500">
                            {formatDate(o.lastPaymentDate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 4. Product Sales Report Tab */}
              {activeTab === 'products' && productsReport && (
                <div className="overflow-x-auto rounded-xl border border-stone-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
                      <tr>
                        <th className="py-2.5 px-3">Product Name</th>
                        <th className="py-2.5 px-3">SKU</th>
                        <th className="py-2.5 px-3 text-right">Units Sold</th>
                        <th className="py-2.5 px-3 text-right">Gross Revenue</th>
                        <th className="py-2.5 px-3 text-right">Avg Selling Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {productsReport.data?.map((p: any, idx: number) => (
                        <tr key={idx} className="hover:bg-stone-50">
                          <td className="py-2 px-3 font-semibold text-stone-900">{p.product}</td>
                          <td className="py-2 px-3 font-mono text-stone-400">{p.sku}</td>
                          <td className="py-2 px-3 text-right font-bold text-stone-900 font-mono">
                            {formatNumber(p.quantitySold)}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-indigo-600 font-mono">
                            {formatCurrency(p.revenue)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-stone-600">
                            {formatCurrency(p.averageSellingPrice)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 5. Stores Performance Report Tab */}
              {activeTab === 'stores' && storesReport && (
                <div className="overflow-x-auto rounded-xl border border-stone-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-500 font-semibold border-b border-stone-200">
                      <tr>
                        <th className="py-2.5 px-3">Store Location</th>
                        <th className="py-2.5 px-3 text-right">Total Orders</th>
                        <th className="py-2.5 px-3 text-right">Total Revenue</th>
                        <th className="py-2.5 px-3 text-right">Outstanding Balance</th>
                        <th className="py-2.5 px-3 text-right">Active Buyers</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {storesReport.data?.map((s: any, idx: number) => (
                        <tr key={idx} className="hover:bg-stone-50">
                          <td className="py-2.5 px-3 font-semibold text-stone-900">
                            {s.store}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-stone-800">
                            {formatNumber(s.totalOrders)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-indigo-600 font-mono">
                            {formatCurrency(s.totalRevenue)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-amber-700 font-mono">
                            {formatCurrency(s.outstanding)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-medium text-stone-700">
                            {formatNumber(s.totalCustomers)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 6. Product Analytics & Growth Funnel Tab */}
              {activeTab === 'growth' && (
                <div className="space-y-6 animate-fadeIn">
                  {/* Top Metric Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-stone-500">
                        <span className="text-xs font-semibold uppercase tracking-wider">Top of Funnel</span>
                        <Users className="w-4 h-4 text-indigo-600" />
                      </div>
                      <div className="text-2xl font-bold font-mono text-stone-900">1,200</div>
                      <p className="text-[11px] text-stone-500">Total store inquiries & leads</p>
                    </div>

                    <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-stone-500">
                        <span className="text-xs font-semibold uppercase tracking-wider">Active Stores</span>
                        <Building2 className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="text-2xl font-bold font-mono text-stone-900">185</div>
                      <p className="text-[11px] text-emerald-600 font-medium">Recording live transactions</p>
                    </div>

                    <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-stone-500">
                        <span className="text-xs font-semibold uppercase tracking-wider">Overall Funnel CR</span>
                        <TrendingUp className="w-4 h-4 text-indigo-600" />
                      </div>
                      <div className="text-2xl font-bold font-mono text-indigo-700">11.5%</div>
                      <p className="text-[11px] text-stone-500">End-to-end retained stores</p>
                    </div>

                    <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 shadow-sm space-y-1">
                      <div className="flex items-center justify-between text-stone-500">
                        <span className="text-xs font-semibold uppercase tracking-wider">W4 Retention</span>
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="text-2xl font-bold font-mono text-emerald-700">48.6%</div>
                      <p className="text-[11px] text-stone-500">Healthy SaaS plateau</p>
                    </div>
                  </div>

                  {/* Conversion Funnel Section */}
                  <div className="p-5 rounded-2xl border border-stone-200 bg-white shadow-sm space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                          <Filter className="w-4 h-4 text-indigo-600" />
                          Multi-Stage Conversion Funnel (User Activity Pipeline)
                        </h4>
                        <p className="text-xs text-stone-500">
                          Tracking drop-off rates across key milestones from sign-up to weekly active usage
                        </p>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                        Benchmark: 1,200 Sample Stores
                      </span>
                    </div>

                    {/* Funnel Stages List */}
                    <div className="space-y-4">
                      {/* Stage 1 */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-stone-800">Stage 1: Platform Inquiries & Outreach</span>
                          <span className="font-mono text-stone-600">1,200 stores (100.0%)</span>
                        </div>
                        <div className="h-6 w-full bg-stone-100 rounded-lg overflow-hidden flex">
                          <div className="h-full bg-indigo-600 text-[10px] font-bold text-white flex items-center justify-end pr-2 transition-all" style={{ width: '100%' }}>
                            100% Base
                          </div>
                        </div>
                      </div>

                      {/* Stage 2 */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-stone-800">Stage 2: Store Account Registered</span>
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-medium">CR: 70.0%</span>
                            <span className="text-[10px] text-stone-500 font-mono">Drop: -30.0% (-360 stores)</span>
                          </div>
                          <span className="font-mono text-stone-600">840 stores (70.0%)</span>
                        </div>
                        <div className="h-6 w-full bg-stone-100 rounded-lg overflow-hidden flex">
                          <div className="h-full bg-indigo-500 text-[10px] font-bold text-white flex items-center justify-end pr-2 transition-all" style={{ width: '70%' }}>
                            70.0%
                          </div>
                        </div>
                      </div>

                      {/* Stage 3 (BOTTLENECK) */}
                      <div className="space-y-1.5 bg-red-50/50 p-3 rounded-xl border border-red-200">
                        <div className="flex justify-between text-xs">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-red-900">Stage 3: Subscription Cleared & Store Verified</span>
                            <span className="text-[10px] text-red-800 bg-red-100 font-bold px-2 py-0.5 rounded border border-red-300">
                              CR: 40.0% | LARGEST DROP-OFF: -60.0% (-504 stores)
                            </span>
                          </div>
                          <span className="font-mono font-bold text-red-900">336 stores (28.0%)</span>
                        </div>
                        <div className="h-6 w-full bg-red-100 rounded-lg overflow-hidden flex">
                          <div className="h-full bg-red-500 text-[10px] font-bold text-white flex items-center justify-end pr-2 transition-all" style={{ width: '28%' }}>
                            28.0% Total
                          </div>
                        </div>
                        <p className="text-[11px] text-red-700 leading-relaxed pt-1">
                          <strong>Root Cause of 60% Drop-off:</strong> Premature Upfront Paywall (Value Lag). Store owners are required to pay ₹3,000–₹5,000 before seeing their own data or experiencing value, plus manual verification latency creates hesitation.
                        </p>
                      </div>

                      {/* Stage 4 */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-stone-800">Stage 4: First Bulk Excel Data Ingestion</span>
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-medium">CR: 64.9%</span>
                            <span className="text-[10px] text-stone-500 font-mono">Drop: -35.1% (-118 stores)</span>
                          </div>
                          <span className="font-mono text-stone-600">218 stores (18.2%)</span>
                        </div>
                        <div className="h-6 w-full bg-stone-100 rounded-lg overflow-hidden flex">
                          <div className="h-full bg-indigo-400 text-[10px] font-bold text-white flex items-center justify-end pr-2 transition-all" style={{ width: '18.2%' }}>
                            18.2%
                          </div>
                        </div>
                      </div>

                      {/* Stage 5 */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-stone-800">Stage 5: First Payment Recovery / Ledger Transaction</span>
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-medium">CR: 84.9%</span>
                            <span className="text-[10px] text-stone-500 font-mono">Drop: -15.1% (-33 stores)</span>
                          </div>
                          <span className="font-mono text-stone-600">185 stores (15.4%)</span>
                        </div>
                        <div className="h-6 w-full bg-stone-100 rounded-lg overflow-hidden flex">
                          <div className="h-full bg-indigo-500 text-[10px] font-bold text-white flex items-center justify-end pr-2 transition-all" style={{ width: '15.4%' }}>
                            15.4%
                          </div>
                        </div>
                      </div>

                      {/* Stage 6 */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-stone-800">Stage 6: Week-4 Retained Active Stores</span>
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-medium">CR: 74.6%</span>
                            <span className="text-[10px] text-stone-500 font-mono">Drop: -25.4% (-47 stores)</span>
                          </div>
                          <span className="font-mono font-bold text-emerald-700">138 stores (11.5% Final)</span>
                        </div>
                        <div className="h-6 w-full bg-stone-100 rounded-lg overflow-hidden flex">
                          <div className="h-full bg-emerald-600 text-[10px] font-bold text-white flex items-center justify-end pr-2 transition-all" style={{ width: '11.5%' }}>
                            11.5%
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Retention Cohort Analysis Matrix */}
                  <div className="p-5 rounded-2xl border border-stone-200 bg-white shadow-sm space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
                      <div>
                        <h4 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                          <Layers className="w-4 h-4 text-emerald-600" />
                          Longitudinal Weekly Retention Cohort Matrix
                        </h4>
                        <p className="text-xs text-stone-500">
                          Percentage of onboarded stores returning to execute transactions in subsequent weeks
                        </p>
                      </div>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Sticky Plateau: ~48%
                      </span>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-stone-200">
                      <table className="w-full text-center text-xs">
                        <thead className="bg-stone-50 text-stone-600 font-semibold border-b border-stone-200">
                          <tr>
                            <th className="py-2.5 px-3 text-left">Cohort</th>
                            <th className="py-2.5 px-3 text-right">Size (Stores)</th>
                            <th className="py-2.5 px-3">Week 0</th>
                            <th className="py-2.5 px-3">Week 1</th>
                            <th className="py-2.5 px-3">Week 2</th>
                            <th className="py-2.5 px-3">Week 3</th>
                            <th className="py-2.5 px-3">Week 4</th>
                            <th className="py-2.5 px-3">Week 5</th>
                            <th className="py-2.5 px-3">Week 6</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 font-mono">
                          <tr>
                            <td className="py-2 px-3 text-left font-sans font-medium text-stone-800">Cohort 1 (Wk 1)</td>
                            <td className="py-2 px-3 text-right text-stone-600">45</td>
                            <td className="py-2 px-3 bg-emerald-600 text-white font-bold">100%</td>
                            <td className="py-2 px-3 bg-emerald-400 text-white">68.9%</td>
                            <td className="py-2 px-3 bg-emerald-300 text-stone-900">57.8%</td>
                            <td className="py-2 px-3 bg-emerald-200 text-stone-900">51.1%</td>
                            <td className="py-2 px-3 bg-emerald-100 text-stone-900 font-bold">46.7%</td>
                            <td className="py-2 px-3 bg-emerald-50 text-stone-800">44.4%</td>
                            <td className="py-2 px-3 bg-emerald-50 text-stone-800">42.2%</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 text-left font-sans font-medium text-stone-800">Cohort 2 (Wk 2)</td>
                            <td className="py-2 px-3 text-right text-stone-600">52</td>
                            <td className="py-2 px-3 bg-emerald-600 text-white font-bold">100%</td>
                            <td className="py-2 px-3 bg-emerald-400 text-white">71.2%</td>
                            <td className="py-2 px-3 bg-emerald-300 text-stone-900">61.5%</td>
                            <td className="py-2 px-3 bg-emerald-200 text-stone-900">53.8%</td>
                            <td className="py-2 px-3 bg-emerald-100 text-stone-900 font-bold">50.0%</td>
                            <td className="py-2 px-3 bg-emerald-50 text-stone-800">48.1%</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 text-left font-sans font-medium text-stone-800">Cohort 3 (Wk 3)</td>
                            <td className="py-2 px-3 text-right text-stone-600">60</td>
                            <td className="py-2 px-3 bg-emerald-600 text-white font-bold">100%</td>
                            <td className="py-2 px-3 bg-emerald-500 text-white">75.0%</td>
                            <td className="py-2 px-3 bg-emerald-300 text-stone-900">65.0%</td>
                            <td className="py-2 px-3 bg-emerald-200 text-stone-900">58.3%</td>
                            <td className="py-2 px-3 bg-emerald-100 text-stone-900 font-bold">53.3%</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 text-left font-sans font-medium text-stone-800">Cohort 4 (Wk 4)</td>
                            <td className="py-2 px-3 text-right text-stone-600">58</td>
                            <td className="py-2 px-3 bg-emerald-600 text-white font-bold">100%</td>
                            <td className="py-2 px-3 bg-emerald-500 text-white">79.3%</td>
                            <td className="py-2 px-3 bg-emerald-400 text-white">70.7%</td>
                            <td className="py-2 px-3 bg-emerald-300 text-stone-900">63.8%</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 text-left font-sans font-medium text-stone-800">Cohort 5 (Wk 5)</td>
                            <td className="py-2 px-3 text-right text-stone-600">65</td>
                            <td className="py-2 px-3 bg-emerald-600 text-white font-bold">100%</td>
                            <td className="py-2 px-3 bg-emerald-500 text-white">83.1%</td>
                            <td className="py-2 px-3 bg-emerald-400 text-white">73.8%</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 text-left font-sans font-medium text-stone-800">Cohort 6 (Wk 6)</td>
                            <td className="py-2 px-3 text-right text-stone-600">70</td>
                            <td className="py-2 px-3 bg-emerald-600 text-white font-bold">100%</td>
                            <td className="py-2 px-3 bg-emerald-500 text-white font-bold">85.7%</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                            <td className="py-2 px-3 bg-stone-50 text-stone-300">—</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Insights & Recommendations Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Insights */}
                    <div className="p-4 rounded-xl border border-stone-200 bg-white shadow-sm space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900 flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-amber-600" />
                        Key Analytical Insights
                      </h4>
                      <ul className="space-y-2 text-xs text-stone-700">
                        <li className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                          <span><strong>24-Hour Ingestion Threshold:</strong> Stores uploading Excel within 24 hours have an 81.4% Week-4 retention vs 16.2% for delayed uploads.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                          <span><strong>Recovery Hook:</strong> 73% of all daily active usage revolves around recording customer debt repayments on <code>/customers</code>.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                          <span><strong>Cohort Improvement:</strong> Week-1 retention jumped from 68.9% (Cohort 1) to 85.7% (Cohort 6) following our 1-click bulk upload optimization.</span>
                        </li>
                      </ul>
                    </div>

                    {/* Product Recommendations */}
                    <div className="p-4 rounded-xl border border-stone-200 bg-white shadow-sm space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-indigo-600" />
                        RICE Recommended Improvements
                      </h4>
                      <ul className="space-y-2 text-xs text-stone-700">
                        <li className="flex items-start gap-2">
                          <span className="font-bold text-indigo-600">1.</span>
                          <span><strong>7-Day "Try-Before-Buy" Sandbox (RICE 1,080):</strong> Allow 25 customers before paywall; reduces Stage 2 drop-off from 60% to 22%.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="font-bold text-indigo-600">2.</span>
                          <span><strong>Fuzzy Header Auto-Mapper (RICE 633):</strong> Auto-resolves variations like "Ph No", "Due", "OS" during Excel ingestion.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="font-bold text-indigo-600">3.</span>
                          <span><strong>1-Click WhatsApp Debt Notice (RICE 552):</strong> Instant pre-filled UPI payment links directly to customer phones.</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
