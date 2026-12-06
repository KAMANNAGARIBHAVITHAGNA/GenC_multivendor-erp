import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env.config';
import { logger } from './config/logger.config';
import { errorHandler } from './middleware/error.middleware';
import { AppError } from './utils/AppError';
import { setupSwagger } from './docs/swagger';

const app = express();

// Security Middlewares
app.use(helmet());

const allowedOrigins = (env.FRONTEND_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, Postman)
      if (!origin) return callback(null, true);
      if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS: origin ${origin} not allowed`), false);
    },
    credentials: true,
  }),
);

// Logging
app.use(
  morgan('combined', {
    stream: {
      write: (message) => logger.info(message.trim()),
    },
  }),
);

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', timestamp: new Date() });
});

// Routes
import authRoutes from './modules/auth/auth.routes';
import vendorRoutes from './modules/vendors/vendor.routes';
import storeRoutes from './modules/stores/store.routes';
import categoryRoutes from './modules/categories/category.routes';
import brandRoutes from './modules/brands/brand.routes';
import manufacturerRoutes from './modules/manufacturers/manufacturer.routes';
import productRoutes from './modules/products/product.routes';
import { inventoryRoutes } from './modules/inventory/inventory.routes';
import { inventoryTransactionRoutes } from './modules/inventory-transactions/inventory-transaction.routes';
import { pricingRoutes } from './modules/pricing/pricing.routes';
import { customerRoutes } from './modules/customers/customer.routes';
import { outstandingRoutes } from './modules/outstanding/outstanding.routes';
import { orderRoutes } from './modules/orders/order.routes';
import { paymentRoutes } from './modules/payments/payment.routes';
import { customerDashboardRoutes } from './modules/customer-dashboard/customer-dashboard.routes';
import { customerPricingRoutes } from './modules/customer-pricing/customer-pricing.routes';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes';
import { reportsRoutes } from './modules/reports/reports.routes';
import { exportRoutes } from './modules/export/export.routes';
import { supportRoutes } from './modules/support/support-ticket.routes';
import { buyerTrustRoutes } from './modules/buyer-trust/buyer-trust.routes';

// Setup Swagger Documentation
setupSwagger(app);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/vendors', vendorRoutes);
app.use('/api/v1/stores', storeRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/brands', brandRoutes);
app.use('/api/v1/manufacturers', manufacturerRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/inventory-transactions', inventoryTransactionRoutes);
app.use('/api/v1/pricing', pricingRoutes);
app.use('/api/v1/customers', customerRoutes);
app.use('/api/v1/customer-dashboard', customerDashboardRoutes);
app.use('/api/v1/customer-pricing', customerPricingRoutes);
app.use('/api/v1/outstanding', outstandingRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/reports', reportsRoutes);
app.use('/api/v1/export', exportRoutes);
app.use('/api/v1/support', supportRoutes);
app.use('/api/v1/buyer-trust', buyerTrustRoutes);

// 404 Handler
app.use((req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Global Error Handler
app.use(errorHandler);

export default app;
