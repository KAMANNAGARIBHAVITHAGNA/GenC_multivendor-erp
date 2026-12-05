import { PricingStatus, Product } from '@prisma/client';
import { processImportPreview } from '../../utils/import.util';
import {
  RawPricingExcelRow,
  ValidatedPricingRecord,
  ConfirmPricingImportInput,
} from './customer-pricing.types';
import { prisma } from '../../lib/prisma';

export const generatePricingPreview = async (fileBuffer: Buffer, userStoreId?: string | null) => {
  // Optimization: Fetch into memory maps for fast lookup
  const stores = await prisma.store.findMany({ select: { id: true, name: true, code: true } });
  const storeMap = new Map<string, string>();
  stores.forEach((s) => {
    storeMap.set(s.name.toLowerCase(), s.id);
    if (s.code) storeMap.set(s.code.toLowerCase(), s.id);
  });

  const products = await prisma.product.findMany({ select: { id: true, name: true, sku: true, eanCode: true } });
  const productMap = new Map<string, string>();
  products.forEach((p) => {
    productMap.set(p.name.toLowerCase(), p.id);
    if (p.sku) productMap.set(`sku:${p.sku.toLowerCase()}`, p.id);
    if (p.eanCode) productMap.set(`ean:${p.eanCode.toLowerCase()}`, p.id);
  });

  let lastSeenStoreName = '';
  let lastSeenStoreCode = '';
  return await processImportPreview<RawPricingExcelRow, ValidatedPricingRecord>(
    fileBuffer,
    async (row: any) => {
      const errors: string[] = [];

      // Helper to safely get values ignoring whitespace and special characters in headers
      const getVal = (key: string) => {
        const normalize = (k: string) => k.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const normKey = normalize(key);
        const matchingKey = Object.keys(row).find(k => normalize(k) === normKey);
        return matchingKey ? row[matchingKey] : undefined;
      };

      const eanCode = getVal('EAN Code') ? String(getVal('EAN Code')).trim() : '';
      const productCode = getVal('Product ID') ? String(getVal('Product ID')).trim() : '';
      const productName = getVal('Product Name') ? String(getVal('Product Name')).trim() : '';
      
      let storeName = getVal('Store Name') ? String(getVal('Store Name')).trim() : '';
      let storeCode = getVal('Store ID') ? String(getVal('Store ID')).trim() : '';
      const brandName = getVal('Brand Name') ? String(getVal('Brand Name')).trim() : '';
      const categoryName = getVal('Category') ? String(getVal('Category')).trim() : '';
      const hsnCode = getVal('HSN Code') ? String(getVal('HSN Code')).trim() : '';
      const gst = Number(getVal('GST')) || 0;
      const grammage = getVal('Grammge - ml/g') || getVal('Grammage') || getVal('Grammage -ml/g') ? String(getVal('Grammge - ml/g') || getVal('Grammage') || getVal('Grammage -ml/g')).trim() : '';
      
      // Fallback to previous row if merged/blank in Excel
      if (!storeName && lastSeenStoreName) storeName = lastSeenStoreName;
      if (!storeCode && lastSeenStoreCode) storeCode = lastSeenStoreCode;
      
      if (storeName) lastSeenStoreName = storeName;
      if (storeCode) lastSeenStoreCode = storeCode;
      
      const mrp = Number(getVal('MRP'));
      const sellingPrice = Number(getVal('Sales Price') || getVal('Selling Price') || getVal('Sale Price') || getVal('Price'));

      if (isNaN(mrp) || mrp <= 0) {
         errors.push('MRP missing. Found headers: ' + Object.keys(row).join(', '));
      }
      if (isNaN(sellingPrice) || sellingPrice <= 0)
        errors.push('Sales Price must be greater than 0');
      if (sellingPrice > mrp) errors.push('Sales Price cannot exceed MRP');

      // 1. Locate Store
      let storeId = '';
      if (userStoreId) {
        storeId = userStoreId;
        const foundStoreId = storeName ? storeMap.get(storeName.toLowerCase()) : (storeCode ? storeMap.get(storeCode.toLowerCase()) : null);
        if (foundStoreId && foundStoreId !== userStoreId) {
          errors.push('Store managers can only import pricing for their assigned store');
        }
      } else if (!storeName && !storeCode) {
        errors.push('Store Name or Store ID is missing');
      } else {
        let foundStoreId = storeName ? storeMap.get(storeName.toLowerCase()) : null;
        if (!foundStoreId && storeCode) {
          foundStoreId = storeMap.get(storeCode.toLowerCase());
        }

        if (!foundStoreId) {
          errors.push(`Store '${storeName || storeCode}' not found in system`);
        } else {
          storeId = foundStoreId;
        }
      }

      // 4. Locate Product
      let productId = '';
      let willCreateProduct = false;
      
      if (!productName && !productCode && !eanCode) {
        errors.push('Product Name, Product ID, or EAN Code is required');
      } else {
        let foundProductId = '';
        
        if (eanCode && productMap.has(`ean:${eanCode.toLowerCase()}`)) {
          foundProductId = productMap.get(`ean:${eanCode.toLowerCase()}`)!;
        }
        
        if (!foundProductId && productCode && productMap.has(`sku:${productCode.toLowerCase()}`)) {
          foundProductId = productMap.get(`sku:${productCode.toLowerCase()}`)!;
        }
        
        if (!foundProductId && productName && productMap.has(productName.toLowerCase())) {
          foundProductId = productMap.get(productName.toLowerCase())!;
        }
        
        if (!foundProductId) {
          willCreateProduct = true;
          if (!productCode && !eanCode) {
            errors.push('Cannot create product without Product ID or EAN Code');
          }
          if (!productName) {
            errors.push('Cannot create product without Product Name');
          }
        } else {
          productId = foundProductId;
        }
      }

      return {
        data: {
          storeName,
          storeId,
          productId,
          productCode,
          productName,
          eanCode,
          mrp,
          sellingPrice,
          willCreateProduct,
          brandName,
          categoryName,
          hsnCode,
          gst,
          grammage
        },
        errors,
      };
    }
  );
};

export const confirmPricingImport = async (data: ConfirmPricingImportInput, userStoreId?: string | null) => {
    let createdCount = 0;
    let updatedCount = 0;
    let failedCount = 0;
    const errors: any[] = [];

    // We may need a fallback manufacturer
    let fallbackManufacturerId = '';
    const fallbackMfr = await prisma.manufacturer.findFirst({
      where: { name: 'Unknown Manufacturer' }
    });
    if (fallbackMfr) {
      fallbackManufacturerId = fallbackMfr.id;
    } else {
      const newMfr = await prisma.manufacturer.create({
        data: { name: 'Unknown Manufacturer', description: 'Auto-created during pricing import' }
      });
      fallbackManufacturerId = newMfr.id;
    }

    for (const record of data.records) {
      try {
        if (userStoreId) {
          record.storeId = userStoreId;
        }
        let currentProductId = record.productId;

        // Automatically create product, category, and brand if needed
        if (record.willCreateProduct) {
          // Find or create category
          let category = await prisma.category.findFirst({
            where: { name: { equals: record.categoryName!, mode: 'insensitive' } }
          });
          if (!category) {
            category = await prisma.category.create({
              data: { name: record.categoryName! }
            });
          }

          // Find or create brand
          let brand = await prisma.brand.findFirst({
            where: { name: { equals: record.brandName!, mode: 'insensitive' } }
          });
          if (!brand) {
            brand = await prisma.brand.create({
              data: { name: record.brandName! }
            });
          }

          // Create product
          const newProduct = await prisma.product.create({
            data: {
              name: record.productName,
              sku: record.productCode || record.eanCode || `SKU-${Date.now()}`,
              slug: `${record.productName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
              eanCode: record.eanCode || record.productCode || `EAN-${Date.now()}`,
              categoryId: category.id,
              brandId: brand.id,
              manufacturerId: fallbackManufacturerId,
              hsnCode: record.hsnCode || '0000',
              gstPercentage: record.gst || 0,
              packSize: record.grammage || '1',
              packForm: 'unit'
            }
          });
          
          currentProductId = newProduct.id;
        }

        const existing = await prisma.pricing.findUnique({
          where: {
            storeId_productId: {
              storeId: record.storeId,
              productId: currentProductId,
            },
          },
        });

        if (existing) {
          await prisma.pricing.update({
            where: { id: existing.id },
            data: {
              mrp: record.mrp,
              sellingPrice: record.sellingPrice,
              effectiveFrom: new Date(),
              status: PricingStatus.ACTIVE,
            },
          });
          updatedCount++;
        } else {
          await prisma.pricing.create({
            data: {
              storeId: record.storeId,
              productId: currentProductId,
              mrp: record.mrp,
              sellingPrice: record.sellingPrice,
              effectiveFrom: new Date(),
              status: PricingStatus.ACTIVE,
            },
          });
          createdCount++;
        }
      } catch (err: any) {
        console.error(`Failed to process pricing record:`, err);
        failedCount++;
        errors.push({
           sku: record.productCode || record.eanCode,
           error: err.message || 'Unknown error'
        });
      }
    }

    return { createdCount, updatedCount, failedCount, errors };
};

export const getPricingList = async () => {
  return await prisma.pricing.findMany({
    include: {
      product: {
        include: { brand: true, category: true },
      },
      store: true,
    },
  });
};

export const getPricingByProduct = async (productId: string) => {
  return await prisma.pricing.findMany({
    where: { productId },
    include: { store: true, product: true },
  });
};

export const getPricingByStore = async (storeId: string) => {
  return await prisma.pricing.findMany({
    where: { storeId },
    include: { product: true, store: true },
  });
};

export const comparePricing = async (productId: string) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new Error('Product not found');

  const prices = await prisma.pricing.findMany({
    where: { productId, status: PricingStatus.ACTIVE },
    include: { store: true },
  });

  if (prices.length === 0) {
    return {
      product,
      storePrices: [],
      lowestPrice: null,
      highestPrice: null,
      priceDifference: 0,
      priceMismatch: false,
    };
  }

  const sellingPrices = prices.map((p) => p.sellingPrice);
  const lowestPrice = Math.min(...sellingPrices);
  const highestPrice = Math.max(...sellingPrices);
  const priceDifference = highestPrice - lowestPrice;
  const priceMismatch = priceDifference > 0;

  return {
    product,
    storePrices: prices,
    lowestPrice,
    highestPrice,
    priceDifference,
    priceMismatch,
  };
};
