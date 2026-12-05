import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';

// Pages
import { LoginPage } from '@/pages/auth/LoginPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';

import { OrdersListPage } from '@/pages/orders/OrdersListPage';
import { CreateOrderPage } from '@/pages/orders/CreateOrderPage';
import { OrderDetailPage } from '@/pages/orders/OrderDetailPage';

import { ProductsListPage } from '@/pages/products/ProductsListPage';
import { CreateProductPage } from '@/pages/products/CreateProductPage';
import { ProductDetailPage } from '@/pages/products/ProductDetailPage';
import { ProductCatalogPage } from '@/pages/products/ProductCatalogPage';
import { ProductImportPage } from '@/pages/products/ProductImportPage';

import { CategoriesPage } from '@/pages/categories/CategoriesPage';
import { BrandsPage } from '@/pages/brands/BrandsPage';
import { ManufacturersPage } from '@/pages/manufacturers/ManufacturersPage';

import { InventoryListPage } from '@/pages/inventory/InventoryListPage';
import { LowStockPage } from '@/pages/inventory/LowStockPage';
import { TransactionsPage } from '@/pages/inventory/TransactionsPage';

import { PricingListPage } from '@/pages/pricing/PricingListPage';
import { PricingImportPage } from '@/pages/pricing/PricingImportPage';

import { CustomersListPage } from '@/pages/customers/CustomersListPage';
import { CreateCustomerPage } from '@/pages/customers/CreateCustomerPage';
import { CustomerImportPage } from '@/pages/customers/CustomerImportPage';
import { CustomerDashboardPage } from '@/pages/customers/CustomerDashboardPage';
import { CustomerDataSyncPage } from '@/pages/customers/CustomerDataSyncPage';

import { OutstandingListPage } from '@/pages/outstanding/OutstandingListPage';

import { PaymentsListPage } from '@/pages/payments/PaymentsListPage';
import { RecordPaymentPage } from '@/pages/payments/RecordPaymentPage';

import { VendorsListPage } from '@/pages/vendors/VendorsListPage';
import { StoresListPage } from '@/pages/stores/StoresListPage';
import { ReportsPage } from '@/pages/reports/ReportsPage';

import { TicketsListPage } from '@/pages/support/TicketsListPage';
import { TicketDetailPage } from '@/pages/support/TicketDetailPage';
import { CreateTicketPage } from '@/pages/support/CreateTicketPage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Auth Route */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected Layout Routes */}
      <Route path="/" element={<AppLayout />}>
        <Route index element={<DashboardPage />} />

        {/* Orders */}
        <Route path="orders" element={<OrdersListPage />} />
        <Route path="orders/new" element={<CreateOrderPage />} />
        <Route path="orders/:id" element={<OrderDetailPage />} />

        {/* Products & Catalog */}
        <Route path="products" element={<ProductsListPage />} />
        <Route path="products/new" element={<CreateProductPage />} />
        <Route path="products/catalog" element={<ProductCatalogPage />} />
        <Route path="products/import" element={<ProductImportPage />} />
        <Route path="products/:id" element={<ProductDetailPage />} />

        {/* Classifications */}
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="brands" element={<BrandsPage />} />
        <Route path="manufacturers" element={<ManufacturersPage />} />

        {/* Inventory */}
        <Route path="inventory" element={<InventoryListPage />} />
        <Route path="inventory/low-stock" element={<LowStockPage />} />
        <Route path="inventory/transactions" element={<TransactionsPage />} />

        {/* Pricing */}
        <Route path="pricing" element={<PricingListPage />} />
        <Route path="pricing/import" element={<PricingImportPage />} />

        {/* Customers */}
        <Route path="customers" element={<CustomersListPage />} />
        <Route path="customers/new" element={<CreateCustomerPage />} />
        <Route path="customers/import" element={<CustomerImportPage />} />
        <Route path="customers/sync" element={<CustomerDataSyncPage />} />
        <Route path="customers/:id/dashboard" element={<CustomerDashboardPage />} />

        {/* Outstanding */}
        <Route path="outstanding" element={<OutstandingListPage />} />

        {/* Payments */}
        <Route path="payments" element={<PaymentsListPage />} />
        <Route path="payments/new" element={<RecordPaymentPage />} />

        {/* Vendors & Stores */}
        <Route path="vendors" element={<VendorsListPage />} />
        <Route path="stores" element={<StoresListPage />} />

        {/* Analytics & Reports */}
        <Route path="reports" element={<ReportsPage />} />

        {/* Support Tickets */}
        <Route path="support" element={<TicketsListPage />} />
        <Route path="support/new" element={<CreateTicketPage />} />
        <Route path="support/:id" element={<TicketDetailPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
