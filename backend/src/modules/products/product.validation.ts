import { z } from 'zod';
import { ProductStatus } from '@prisma/client';

export const createProductSchema = z.object({
  body: z.object({
    categoryId: z.string().uuid('Invalid Category ID'),
    brandId: z.string().uuid('Invalid Brand ID'),
    manufacturerId: z.string().uuid('Invalid Manufacturer ID'),
    name: z.string().min(1, 'Name is required'),
    description: z.string().optional(),
    sku: z.string().min(1, 'SKU is required'),
    slug: z.string().min(1, 'Slug is required'),
    eanCode: z.string().min(1, 'EAN Code is required'),
    packForm: z.string().min(1, 'Pack form is required'),
    packSize: z.string().min(1, 'Pack size is required'),
    hsnCode: z.string().min(1, 'HSN Code is required'),
    gstPercentage: z.number().min(0, 'GST Percentage cannot be negative'),
    storeId: z.string().optional(),
    initialQuantity: z.number().optional(),
    mrp: z.number().optional(),
    sellingPrice: z.number().optional(),
  }),
});

export const updateProductSchema = z.object({
  body: z.object({
    categoryId: z.string().uuid().optional(),
    brandId: z.string().uuid().optional(),
    manufacturerId: z.string().uuid().optional(),
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    sku: z.string().min(1).optional(),
    slug: z.string().min(1).optional(),
    eanCode: z.string().min(1).optional(),
    packForm: z.string().min(1).optional(),
    packSize: z.string().min(1).optional(),
    hsnCode: z.string().min(1).optional(),
    gstPercentage: z.number().min(0).optional(),
    storeId: z.string().optional(),
    initialQuantity: z.number().optional(),
    mrp: z.number().optional(),
    sellingPrice: z.number().optional(),
  }),
});

export const updateProductStatusSchema = z.object({
  body: z.object({
    status: z.enum([
      ProductStatus.ACTIVE,
      ProductStatus.INACTIVE,
      ProductStatus.OUT_OF_STOCK,
      ProductStatus.DISCONTINUED,
    ]),
  }),
});

export const confirmProductImportSchema = z.object({
  body: z.object({
    data: z
      .array(
        z.object({
          name: z.string(),
          description: z.string().nullable().optional(),
          sku: z.string(),
          productCode: z.string().optional(),
          eanCode: z.string().optional(),
          brandId: z.string().uuid().optional(),
          categoryId: z.string().uuid().optional(),
          manufacturerId: z.string().uuid().optional(),
          packForm: z.string(),
          packSize: z.string(),
          hsnCode: z.string(),
          gstPercentage: z.number().min(0),
          status: z.nativeEnum(ProductStatus),
          willCreateBrand: z.boolean().optional(),
          brandName: z.string().optional(),
          willCreateCategory: z.boolean().optional(),
          categoryName: z.string().optional(),
          willCreateManufacturer: z.boolean().optional(),
          manufacturerName: z.string().optional(),
          initialQuantity: z.number().optional(),
          mrp: z.number().optional(),
          sellingPrice: z.number().optional(),
        }).passthrough(),
      )
      .min(1, 'Import data cannot be empty'),
  }),
});
