import {
  ProductStatus,
  Prisma,
  CategoryStatus,
  BrandStatus,
  ManufacturerStatus,
} from '@prisma/client';
import { AppError } from '../../utils/AppError';
import {
  GetProductsQuery,
  ProductCatalogQuery,
  ProductImportRawRow,
  ProductImportValidatedRow,
} from './product.types';
import { processImportPreview } from '../../utils/import.util';
import { createStorageService } from '../../services/storage.service';
import { logger } from '../../config/logger.config';
import { prisma } from '../../lib/prisma';

const storageService = createStorageService('product-images');

const verifyRelations = async (categoryId?: string, brandId?: string, manufacturerId?: string) => {
  if (categoryId) {
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category || category.status === CategoryStatus.DELETED)
      throw new AppError('Invalid Category', 400);
  }
  if (brandId) {
    const brand = await prisma.brand.findUnique({ where: { id: brandId } });
    if (!brand || brand.status === BrandStatus.DELETED) throw new AppError('Invalid Brand', 400);
  }
  if (manufacturerId) {
    const manufacturer = await prisma.manufacturer.findUnique({ where: { id: manufacturerId } });
    if (!manufacturer || manufacturer.status === ManufacturerStatus.DELETED)
      throw new AppError('Invalid Manufacturer', 400);
  }
};

const verifyUniqueness = async (
  sku?: string,
  slug?: string,
  eanCode?: string,
  excludeId?: string,
) => {
  if (sku) {
    const existingSku = await prisma.product.findFirst({
      where: { sku, id: excludeId ? { not: excludeId } : undefined },
    });
    if (existingSku) throw new AppError(`SKU '${sku}' is already in use`, 409);
  }
  if (slug) {
    const existingSlug = await prisma.product.findFirst({
      where: { slug, id: excludeId ? { not: excludeId } : undefined },
    });
    if (existingSlug) throw new AppError(`Slug '${slug}' is already in use`, 409);
  }
  if (eanCode) {
    const existingEan = await prisma.product.findFirst({
      where: { eanCode, id: excludeId ? { not: excludeId } : undefined },
    });
    if (existingEan) throw new AppError(`EAN Code '${eanCode}' is already in use`, 409);
  }
};

export const createProduct = async (data: any, user?: any) => {
  const { storeId: bodyStoreId, initialQuantity, mrp, sellingPrice, ...productData } = data;

  let effectiveStoreId: string | undefined = undefined;
  if (user?.role === 'STORE_MANAGER' && user.storeId) {
    effectiveStoreId = user.storeId;
  } else if (bodyStoreId) {
    effectiveStoreId = bodyStoreId;
  }

  await verifyRelations(
    productData.categoryId as string | undefined,
    productData.brandId as string | undefined,
    productData.manufacturerId as string | undefined,
  );
  await verifyUniqueness(
    productData.sku as string | undefined,
    productData.slug as string | undefined,
    productData.eanCode as string | undefined,
  );

  const product = await prisma.product.create({
    data: {
      ...productData,
      storeId: effectiveStoreId,
    },
    include: {
      category: { select: { id: true, name: true } },
      brand: { select: { id: true, name: true } },
      manufacturer: { select: { id: true, name: true } },
    },
  });

  // Automatically initialize stock and pricing for the store if specified
  if (effectiveStoreId) {
    await prisma.inventory.upsert({
      where: {
        storeId_productId: {
          storeId: effectiveStoreId,
          productId: product.id,
        },
      },
      create: {
        storeId: effectiveStoreId,
        productId: product.id,
        quantity: Number(initialQuantity) || 0,
        minimumStock: 5,
      },
      update: {
        quantity: Number(initialQuantity) || 0,
      },
    });

    if (mrp && sellingPrice) {
      await prisma.pricing.upsert({
        where: {
          storeId_productId: {
            storeId: effectiveStoreId,
            productId: product.id,
          },
        },
        create: {
          storeId: effectiveStoreId,
          productId: product.id,
          mrp: Number(mrp),
          sellingPrice: Number(sellingPrice),
        },
        update: {
          mrp: Number(mrp),
          sellingPrice: Number(sellingPrice),
        },
      });
    }
  }

  return product;
};

export const getAllProducts = async (query: GetProductsQuery, user?: any) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = {
    status: { not: ProductStatus.DELETED },
  };

  // If Store Manager, strictly isolate to products belonging to their store
  if (user?.role === 'STORE_MANAGER' && user.storeId) {
    where.OR = [
      { storeId: user.storeId },
      { inventory: { some: { storeId: user.storeId } } },
      { pricing: { some: { storeId: user.storeId } } },
    ];
  } else if ((query as any).storeId) {
    const sId = (query as any).storeId;
    where.OR = [
      { storeId: sId },
      { inventory: { some: { storeId: sId } } },
      { pricing: { some: { storeId: sId } } },
    ];
  }

  if (query.status) where.status = query.status;
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.brandId) where.brandId = query.brandId;
  if (query.manufacturerId) where.manufacturerId = query.manufacturerId;

  if (query.search) {
    const searchFilter = [
      { name: { contains: query.search, mode: 'insensitive' as Prisma.QueryMode } },
      { sku: { contains: query.search, mode: 'insensitive' as Prisma.QueryMode } },
      { eanCode: { contains: query.search, mode: 'insensitive' as Prisma.QueryMode } },
    ];

    if (where.OR) {
      // Must satisfy store boundary AND search
      where.AND = [
        { OR: where.OR },
        { OR: searchFilter },
      ];
      delete where.OR;
    } else {
      where.OR = searchFilter;
    }
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput = {};
  if (query.sortBy) {
    orderBy[query.sortBy] = query.sortOrder === 'asc' ? 'asc' : 'desc';
  } else {
    orderBy.createdAt = 'desc';
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        manufacturer: { select: { id: true, name: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return { products, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getProductById = async (id: string) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true } },
      brand: { select: { id: true, name: true } },
      manufacturer: { select: { id: true, name: true } },
    },
  });

  if (!product || product.status === ProductStatus.DELETED) {
    throw new AppError('Product Not Found', 404);
  }
  return product;
};

export const updateProduct = async (id: string, data: any, user?: any) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: { inventory: true, pricing: true },
  });
  if (!product || product.status === ProductStatus.DELETED) {
    throw new AppError('Product Not Found', 404);
  }

  if (user?.role === 'STORE_MANAGER' && user.storeId) {
    const isOwner =
      product.storeId === user.storeId ||
      product.inventory.some((i) => i.storeId === user.storeId) ||
      product.pricing.some((p) => p.storeId === user.storeId);
    if (!isOwner) {
      throw new AppError('Forbidden: You can only edit products belonging to your store', 403);
    }
  }

  const { storeId, initialQuantity, mrp, sellingPrice, ...productData } = data;

  await verifyRelations(
    productData.categoryId as string | undefined,
    productData.brandId as string | undefined,
    productData.manufacturerId as string | undefined,
  );
  await verifyUniqueness(
    productData.sku as string | undefined,
    productData.slug as string | undefined,
    productData.eanCode as string | undefined,
    id,
  );

  return prisma.product.update({ where: { id }, data: productData });
};

export const updateProductStatus = async (id: string, status: ProductStatus) => {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product || product.status === ProductStatus.DELETED) {
    throw new AppError('Product Not Found', 404);
  }

  return prisma.product.update({ where: { id }, data: { status } });
};

export const softDeleteProduct = async (id: string) => {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product || product.status === ProductStatus.DELETED) {
    throw new AppError('Product Not Found', 404);
  }

  await prisma.product.update({ where: { id }, data: { status: ProductStatus.DELETED } });
};

// ==========================================
// Catalog & Import Methods
// ==========================================

export const getCatalog = async (query: ProductCatalogQuery) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = {
    status: { not: ProductStatus.DELETED },
  };

  if (query.status) where.status = query.status;
  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.brandId) where.brandId = query.brandId;

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { sku: { contains: query.search, mode: 'insensitive' } },
      { eanCode: { contains: query.search, mode: 'insensitive' } },
      { brand: { name: { contains: query.search, mode: 'insensitive' } } },
      { category: { name: { contains: query.search, mode: 'insensitive' } } },
    ];
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput = {};
  if (query.sortBy) {
    orderBy[query.sortBy] = query.sortOrder === 'asc' ? 'asc' : 'desc';
  } else {
    orderBy.createdAt = 'desc';
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        manufacturer: { select: { id: true, name: true } },
        inventory: { where: { status: 'ACTIVE' } },
        images: {
          orderBy: { displayOrder: 'asc' },
        },
        videos: {
          orderBy: { displayOrder: 'asc' },
        },
        pricing: {
          where: { status: 'ACTIVE' },
          select: { mrp: true, sellingPrice: true, storeId: true },
        },
        _count: {
          select: { images: true, videos: true },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  // Restructure the response for rich catalog
  const enrichedProducts = products.map((p) => {
    const primaryImage = p.images.find((img) => img.isPrimary) || p.images[0] || null;
    const inventorySummary = p.inventory?.reduce((acc, curr) => acc + curr.quantity, 0) || 0;
    const availableStores = new Set(
      p.inventory?.filter((i) => i.quantity > 0).map((i) => i.storeId),
    ).size;

    return {
      ...p,
      primaryImage,
      totalImageCount: p._count.images,
      totalVideoCount: p._count.videos,
      inventorySummary,
      availableStores,
      totalActivePricingRecords: p.pricing.length,
    };
  });

  return {
    products: enrichedProducts,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const previewCatalogImport = async (fileBuffer: Buffer) => {
  // Optimization: Pre-fetch into memory maps
  const brands = await prisma.brand.findMany({ select: { id: true, name: true } });
  const brandMap = new Map<string, string>();
  brands.forEach(b => brandMap.set(b.name.toLowerCase(), b.id));

  const categories = await prisma.category.findMany({ select: { id: true, name: true } });
  const categoryMap = new Map<string, string>();
  categories.forEach(c => categoryMap.set(c.name.toLowerCase(), c.id));

  const manufacturers = await prisma.manufacturer.findMany({ select: { id: true, name: true } });
  const mfgMap = new Map<string, string>();
  manufacturers.forEach(m => mfgMap.set(m.name.toLowerCase(), m.id));

  const products = await prisma.product.findMany({ select: { id: true, name: true, sku: true, eanCode: true } });
  const productMap = new Map<string, string>();
  products.forEach((p) => {
    productMap.set(p.name.toLowerCase(), p.id);
    if (p.sku) productMap.set(`sku:${p.sku.toLowerCase()}`, p.id);
    if (p.eanCode) productMap.set(`ean:${p.eanCode.toLowerCase()}`, p.id);
  });

  const result = await processImportPreview<any, any>(
    fileBuffer,
    async (row) => {
      const errors: string[] = [];
      const data: any = {};

      const getVal = (key: string) => {
        const normalize = (k: string) => k.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const normKey = normalize(key);
        const matchingKey = Object.keys(row).find(k => normalize(k) === normKey);
        return matchingKey ? row[matchingKey] : undefined;
      };

      const sku = getVal('SKU');
      const productCode = getVal('Product ID') || getVal('Product Code');
      const ean = getVal('EAN Code') || getVal('EAN');
      const name = getVal('Product Name') || getVal('Product_Name');
      const brand = getVal('Brand Name') || getVal('Brand');
      const category = getVal('Category');
      const manufacturer = getVal('Manufacturer') || getVal('Manufacturer Name') || getVal('Manifactured by');

      if (!name) errors.push('Product Name is missing');

      data.sku = sku ? String(sku).trim() : `SKU-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      data.productCode = productCode ? String(productCode).trim() : undefined;
      data.eanCode = ean ? String(ean).trim() : undefined;
      data.name = name ? String(name).trim() : undefined;
      data.description = getVal('Description') || getVal('About the product') ? String(getVal('Description') || getVal('About the product')) : null;
      data.packForm = getVal('Pack Form') ? String(getVal('Pack Form')) : 'Box';
      data.packSize = getVal('Pack Size') || getVal('Grammge - ml/g') || getVal('Grammge -ml/g') ? String(getVal('Pack Size') || getVal('Grammge - ml/g') || getVal('Grammge -ml/g')) : '1';
      data.hsnCode = getVal('HSN Code') || getVal('HSN') ? String(getVal('HSN Code') || getVal('HSN')) : '0000';
      data.gstPercentage = Number(getVal('GST') || getVal('GST Percentage')) || 0;
      data.status = ProductStatus.ACTIVE;

      const initQty = getVal('Quantity') || getVal('Initial Quantity') || getVal('Stock');
      const mrpVal = getVal('MRP') || getVal('Mrp');
      const spVal = getVal('Selling Price') || getVal('Selling_Price') || getVal('Price');
      if (initQty !== undefined && !isNaN(Number(initQty))) data.initialQuantity = Number(initQty);
      if (mrpVal !== undefined && !isNaN(Number(mrpVal))) data.mrp = Number(mrpVal);
      if (spVal !== undefined && !isNaN(Number(spVal))) data.sellingPrice = Number(spVal);

      data.willCreateBrand = false;
      data.willCreateCategory = false;
      data.willCreateManufacturer = false;

      if (brand) {
        const bStr = String(brand).trim();
        data.brandName = bStr;
        if (brandMap.has(bStr.toLowerCase())) {
          data.brandId = brandMap.get(bStr.toLowerCase());
        } else {
          data.willCreateBrand = true;
        }
      } else {
        data.brandName = 'Default Brand';
        data.willCreateBrand = true;
      }

      if (category) {
        const cStr = String(category).trim();
        data.categoryName = cStr;
        if (categoryMap.has(cStr.toLowerCase())) {
          data.categoryId = categoryMap.get(cStr.toLowerCase());
        } else {
          data.willCreateCategory = true;
        }
      } else {
        data.categoryName = 'Uncategorized';
        data.willCreateCategory = true;
      }

      if (manufacturer) {
        const mStr = String(manufacturer).trim();
        data.manufacturerName = mStr;
        if (mfgMap.has(mStr.toLowerCase())) {
          data.manufacturerId = mfgMap.get(mStr.toLowerCase());
        } else {
          data.willCreateManufacturer = true;
        }
      } else {
        data.manufacturerName = 'Unknown Manufacturer';
        data.willCreateManufacturer = true;
      }

      return { data, errors };
    },
  );

  let duplicateRows = 0;
  const seenSkus = new Set<string>();

  result.records.forEach((r) => {
    if (r.isValid && r.data.sku) {
      if (seenSkus.has(r.data.sku)) {
        duplicateRows++;
      } else {
        seenSkus.add(r.data.sku);
      }
    }
  });

  const validationErrors = result.records
    .filter((r) => !r.isValid)
    .map((r) => ({
      rowNumber: r.rowNumber,
      errors: r.errors,
    }));

  return {
    totalRows: result.totalRows,
    validRows: result.validRows,
    invalidRows: result.invalidRows,
    duplicateRows,
    skippedRows: 0,
    validationErrors,
    records: result.records,
  };
};

export const confirmCatalogImport = async (data: ProductImportValidatedRow[], user?: any) => {
  let effectiveStoreId: string | undefined = undefined;
  if (user?.role === 'STORE_MANAGER' && user.storeId) {
    effectiveStoreId = user.storeId;
  }

  let imported = 0;
  let updated = 0;
  const skipped = 0;
  let failed = 0;
  const rowErrors: Array<{ rowNumber: number; sku: string; error: string }> = [];

  const deduplicatedData = Object.values(
    data.reduce(
      (acc, row) => {
        acc[row.sku] = row;
        return acc;
      },
      {} as Record<string, ProductImportValidatedRow>,
    ),
  );

  try {
      for (let i = 0; i < deduplicatedData.length; i++) {
        const row = deduplicatedData[i];
        try {

        let product = await prisma.product.findUnique({ where: { sku: row.sku } });

        if (!product && row.eanCode) {
          product = await prisma.product.findUnique({ where: { eanCode: row.eanCode } });
        }

        if (!product) {
          const matches = await prisma.product.findMany({
            where: { name: { equals: row.name, mode: 'insensitive' } },
          });
          if (matches.length === 1) product = matches[0];
          if (matches.length > 1) throw new Error(`Ambiguous name match for ${row.name}`);
        }

        const slug =
          row.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') +
          '-' +
          Math.random().toString(36).substr(2, 5);
          
        let finalBrandId = row.brandId;
        if (row.willCreateBrand && row.brandName) {
          const existingBrand = await prisma.brand.findFirst({ where: { name: { equals: row.brandName, mode: 'insensitive' } } });
          if (existingBrand) {
             finalBrandId = existingBrand.id;
          } else {
             const newBrand = await prisma.brand.create({ data: { name: row.brandName } });
             finalBrandId = newBrand.id;
          }
        }
        
        let finalCategoryId = row.categoryId;
        if (row.willCreateCategory && row.categoryName) {
          const existingCat = await prisma.category.findFirst({ where: { name: { equals: row.categoryName, mode: 'insensitive' } } });
          if (existingCat) {
             finalCategoryId = existingCat.id;
          } else {
             const newCat = await prisma.category.create({ data: { name: row.categoryName } });
             finalCategoryId = newCat.id;
          }
        }
        
        let finalManufacturerId = row.manufacturerId;
        if (row.willCreateManufacturer && row.manufacturerName) {
          const existingMfg = await prisma.manufacturer.findFirst({ where: { name: { equals: row.manufacturerName, mode: 'insensitive' } } });
          if (existingMfg) {
             finalManufacturerId = existingMfg.id;
          } else {
             const newMfg = await prisma.manufacturer.create({ data: { name: row.manufacturerName } });
             finalManufacturerId = newMfg.id;
          }
        }

        if (product) {
          if (product.sku !== row.sku) {
            const collision = await prisma.product.findUnique({ where: { sku: row.sku } });
            if (collision) throw new Error(`SKU ${row.sku} already in use by another product`);
          }
          if (product.eanCode !== row.eanCode && row.eanCode) {
            const collision = await prisma.product.findUnique({ where: { eanCode: row.eanCode } });
            if (collision) throw new Error(`EAN ${row.eanCode} already in use by another product`);
          }

          await prisma.product.update({
            where: { id: product.id },
            data: {
              name: row.name,
              description: row.description,
              sku: row.sku,
              productCode: row.productCode,
              eanCode: row.eanCode,
              brandId: finalBrandId,
              categoryId: finalCategoryId,
              manufacturerId: finalManufacturerId,
              packForm: row.packForm,
              packSize: row.packSize,
              hsnCode: row.hsnCode,
              gstPercentage: row.gstPercentage,
              status: row.status,
            },
          });
          updated++;

          if (effectiveStoreId) {
            await prisma.inventory.upsert({
              where: {
                storeId_productId: {
                  storeId: effectiveStoreId,
                  productId: product.id,
                },
              },
              create: {
                storeId: effectiveStoreId,
                productId: product.id,
                quantity: Number(row.initialQuantity) || 0,
                minimumStock: 5,
              },
              update: row.initialQuantity !== undefined ? {
                quantity: Number(row.initialQuantity) || 0,
              } : {},
            });

            if (row.mrp && row.sellingPrice) {
              await prisma.pricing.upsert({
                where: {
                  storeId_productId: {
                    storeId: effectiveStoreId,
                    productId: product.id,
                  },
                },
                create: {
                  storeId: effectiveStoreId,
                  productId: product.id,
                  mrp: Number(row.mrp),
                  sellingPrice: Number(row.sellingPrice),
                },
                update: {
                  mrp: Number(row.mrp),
                  sellingPrice: Number(row.sellingPrice),
                },
              });
            }
          }
        } else {
          const createdProduct = await prisma.product.create({
            data: {
              name: row.name,
              slug,
              description: row.description,
              sku: row.sku,
              productCode: row.productCode || null,
              eanCode: row.eanCode || row.sku || `EAN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              brandId: finalBrandId,
              categoryId: finalCategoryId,
              manufacturerId: finalManufacturerId,
              packForm: row.packForm,
              packSize: row.packSize,
              hsnCode: row.hsnCode,
              gstPercentage: row.gstPercentage,
              status: row.status,
              storeId: effectiveStoreId || undefined,
            },
          });
          imported++;

          if (effectiveStoreId) {
            await prisma.inventory.upsert({
              where: {
                storeId_productId: {
                  storeId: effectiveStoreId,
                  productId: createdProduct.id,
                },
              },
              create: {
                storeId: effectiveStoreId,
                productId: createdProduct.id,
                quantity: Number(row.initialQuantity) || 0,
                minimumStock: 5,
              },
              update: row.initialQuantity !== undefined ? {
                quantity: Number(row.initialQuantity) || 0,
              } : {},
            });

            if (row.mrp && row.sellingPrice) {
              await prisma.pricing.upsert({
                where: {
                  storeId_productId: {
                    storeId: effectiveStoreId,
                    productId: createdProduct.id,
                  },
                },
                create: {
                  storeId: effectiveStoreId,
                  productId: createdProduct.id,
                  mrp: Number(row.mrp),
                  sellingPrice: Number(row.sellingPrice),
                },
                update: {
                  mrp: Number(row.mrp),
                  sellingPrice: Number(row.sellingPrice),
                },
              });
            }
          }
        }
        } catch (rowErr: any) {
          failed++;
          rowErrors.push({
            rowNumber: i + 1,
            sku: row.sku,
            error: rowErr.message || 'Error processing row'
          });
        }
      }

    logger.info(`Product catalog import finished`, { imported, updated, failed });
  } catch (error: unknown) {
    failed = deduplicatedData.length;
    const msg = error instanceof Error ? error.message : 'Unknown error during transaction';
    rowErrors.push({
      rowNumber: 0,
      sku: 'BATCH',
      error: msg,
    });
    throw new Error(`Import failed: ${msg}`);
  }

  return { totalRows: data.length, imported, updated, skipped, failed, rowErrors };
};

// ==========================================
// Media Methods
// ==========================================

export const uploadProductImages = async (productId: string, files: Express.Multer.File[]) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.status === ProductStatus.DELETED)
    throw new AppError('Product Not Found', 404);

  const existingImages = await prisma.productImage.findMany({ where: { productId } });
  const existingNames = new Set(existingImages.map((img) => img.fileName));

  let currentMaxOrder = existingImages.reduce((max, img) => Math.max(max, img.displayOrder), 0);
  let isFirst = existingImages.length === 0;

  const images = [];
  for (const file of files) {
    if (existingNames.has(file.originalname)) {
      throw new AppError(`File ${file.originalname} already exists for this product`, 409);
    }
    const fileUrl = await storageService.uploadFile(file);
    currentMaxOrder++;

    const image = await prisma.productImage.create({
      data: {
        productId,
        fileName: file.originalname,
        url: fileUrl,
        displayOrder: currentMaxOrder,
        isPrimary: isFirst,
      },
    });
    isFirst = false;
    images.push(image);
  }
  return images;
};

export const getProductImages = async (productId: string) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.status === ProductStatus.DELETED)
    throw new AppError('Product Not Found', 404);

  return prisma.productImage.findMany({
    where: { productId },
    orderBy: { displayOrder: 'asc' },
  });
};

export const deleteProductImage = async (imageId: string) => {
  const image = await prisma.productImage.findUnique({ where: { id: imageId } });
  if (!image) throw new AppError('Image Not Found', 404);

  await storageService.deleteFile(image.url);
  await prisma.$transaction(async (tx) => {
    await prisma.productImage.delete({ where: { id: imageId } });
    await prisma.productImage.updateMany({
      where: {
        productId: image.productId,
        displayOrder: { gt: image.displayOrder },
      },
      data: {
        displayOrder: { decrement: 1 },
      },
    });
    // If it was primary, make the first one primary
    if (image.isPrimary) {
      const nextImg = await prisma.productImage.findFirst({
        where: { productId: image.productId },
        orderBy: { displayOrder: 'asc' },
      });
      if (nextImg) {
        await prisma.productImage.update({
          where: { id: nextImg.id },
          data: { isPrimary: true },
        });
      }
    }
  });
};

export const setPrimaryImage = async (imageId: string) => {
  const image = await prisma.productImage.findUnique({ where: { id: imageId } });
  if (!image) throw new AppError('Image Not Found', 404);

  await prisma.$transaction(async (tx) => {
    await prisma.productImage.updateMany({
      where: { productId: image.productId },
      data: { isPrimary: false },
    });
    await prisma.productImage.update({
      where: { id: imageId },
      data: { isPrimary: true },
    });
  });
};

export const replaceProductImage = async (imageId: string, file: Express.Multer.File) => {
  const image = await prisma.productImage.findUnique({ where: { id: imageId } });
  if (!image) throw new AppError('Image Not Found', 404);

  const existingImages = await prisma.productImage.findMany({
    where: { productId: image.productId },
  });
  if (existingImages.some((img) => img.fileName === file.originalname && img.id !== imageId)) {
    throw new AppError(`File ${file.originalname} already exists for this product`, 409);
  }

  await storageService.deleteFile(image.url);
  const fileUrl = await storageService.uploadFile(file);

  return prisma.productImage.update({
    where: { id: imageId },
    data: {
      fileName: file.originalname,
      url: fileUrl,
    },
  });
};

export const uploadProductVideos = async (productId: string, files: Express.Multer.File[]) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.status === ProductStatus.DELETED)
    throw new AppError('Product Not Found', 404);

  const existingVideos = await prisma.productVideo.findMany({ where: { productId } });
  const existingNames = new Set(existingVideos.map((vid) => vid.fileName));

  let currentMaxOrder = existingVideos.reduce((max, vid) => Math.max(max, vid.displayOrder), 0);

  const videos = [];
  for (const file of files) {
    if (existingNames.has(file.originalname)) {
      throw new AppError(`File ${file.originalname} already exists for this product`, 409);
    }
    const fileUrl = await storageService.uploadFile(file);
    currentMaxOrder++;

    const video = await prisma.productVideo.create({
      data: {
        productId,
        fileName: file.originalname,
        videoUrl: fileUrl,
        displayOrder: currentMaxOrder,
      },
    });
    videos.push(video);
  }
  return videos;
};

export const getProductVideos = async (productId: string) => {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.status === ProductStatus.DELETED)
    throw new AppError('Product Not Found', 404);

  return prisma.productVideo.findMany({
    where: { productId },
    orderBy: { displayOrder: 'asc' },
  });
};

export const deleteProductVideo = async (videoId: string) => {
  const video = await prisma.productVideo.findUnique({ where: { id: videoId } });
  if (!video) throw new AppError('Video Not Found', 404);

  await storageService.deleteFile(video.videoUrl);
  await prisma.$transaction(async (tx) => {
    await prisma.productVideo.delete({ where: { id: videoId } });
    await prisma.productVideo.updateMany({
      where: {
        productId: video.productId,
        displayOrder: { gt: video.displayOrder },
      },
      data: {
        displayOrder: { decrement: 1 },
      },
    });
  });
};

export const replaceProductVideo = async (videoId: string, file: Express.Multer.File) => {
  const video = await prisma.productVideo.findUnique({ where: { id: videoId } });
  if (!video) throw new AppError('Video Not Found', 404);

  const existingVideos = await prisma.productVideo.findMany({
    where: { productId: video.productId },
  });
  if (existingVideos.some((vid) => vid.fileName === file.originalname && vid.id !== videoId)) {
    throw new AppError(`File ${file.originalname} already exists for this product`, 409);
  }

  await storageService.deleteFile(video.videoUrl);
  const fileUrl = await storageService.uploadFile(file);

  return prisma.productVideo.update({
    where: { id: videoId },
    data: {
      fileName: file.originalname,
      videoUrl: fileUrl,
    },
  });
};
