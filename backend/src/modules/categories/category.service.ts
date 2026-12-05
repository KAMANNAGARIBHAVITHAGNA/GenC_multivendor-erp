import { CategoryStatus, Prisma } from '@prisma/client';
import { AppError } from '../../utils/AppError';
import { GetCategoriesQuery } from './category.types';
import { prisma } from '../../lib/prisma';

const verifyUniqueNameUnderParent = async (
  name: string,
  parentId: string | null,
  excludeId?: string,
) => {
  const existing = await prisma.category.findFirst({
    where: {
      name: { equals: name, mode: 'insensitive' },
      parentId,
      id: excludeId ? { not: excludeId } : undefined,
    },
  });
  if (existing) {
    throw new AppError(`Category '${name}' already exists under this parent`, 409);
  }
};

const checkCircularHierarchy = async (categoryId: string, newParentId: string | null) => {
  if (!newParentId) return;
  if (categoryId === newParentId) throw new AppError('A category cannot be its own parent', 400);

  let currentParentId = newParentId;
  while (currentParentId) {
    const parent = await prisma.category.findUnique({
      where: { id: currentParentId },
      select: { parentId: true },
    });
    if (!parent) break;
    if (parent.parentId === categoryId) {
      throw new AppError(
        'Circular hierarchy detected. The new parent is a descendant of this category.',
        400,
      );
    }
    currentParentId = parent.parentId as string;
  }
};

export const createCategory = async (data: any) => {
  const { name, description, parentId } = data;

  if (parentId) {
    const parent = await prisma.category.findUnique({ where: { id: parentId } });
    if (!parent || parent.status === CategoryStatus.DELETED) {
      throw new AppError('Invalid Parent Category', 400);
    }
  }

  await verifyUniqueNameUnderParent(name, parentId || null);

  const category = await prisma.category.create({
    data: {
      name,
      description,
      parentId: parentId || null,
    },
  });

  return category;
};

export const getAllCategories = async (query: GetCategoriesQuery) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const where: Prisma.CategoryWhereInput = {
    status: { not: CategoryStatus.DELETED },
  };

  if (query.status) where.status = query.status;

  if (query.parentId !== undefined) {
    where.parentId = query.parentId === 'null' ? null : query.parentId;
  }

  if (query.search) {
    where.name = { contains: query.search, mode: 'insensitive' };
  }

  const orderBy: Prisma.CategoryOrderByWithRelationInput = {};
  if (query.sortBy) {
    orderBy[query.sortBy] = query.sortOrder === 'asc' ? 'asc' : 'desc';
  } else {
    orderBy.createdAt = 'desc';
  }

  const [categories, total] = await Promise.all([
    prisma.category.findMany({
      where,
      skip,
      take: limit,
      orderBy,
    }),
    prisma.category.count({ where }),
  ]);

  return {
    categories,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getCategoryById = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      parent: { select: { id: true, name: true } },
      children: {
        where: { status: { not: CategoryStatus.DELETED } },
        select: { id: true, name: true, status: true },
      },
    },
  });

  if (!category || category.status === CategoryStatus.DELETED) {
    throw new AppError('Category Not Found', 404);
  }

  return category;
};

export const updateCategory = async (id: string, data: any) => {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category || category.status === CategoryStatus.DELETED) {
    throw new AppError('Category Not Found', 404);
  }

  let finalParentId = category.parentId;

  if (data.parentId !== undefined && data.parentId !== category.parentId) {
    if (data.parentId) {
      const parent = await prisma.category.findUnique({ where: { id: data.parentId } });
      if (!parent || parent.status === CategoryStatus.DELETED) {
        throw new AppError('Invalid Parent Category', 400);
      }
      await checkCircularHierarchy(id, data.parentId);
    }
    finalParentId = data.parentId || null;
  }

  const newName = data.name || category.name;
  if (newName !== category.name || finalParentId !== category.parentId) {
    await verifyUniqueNameUnderParent(newName, finalParentId, id);
  }

  const updatedCategory = await prisma.category.update({
    where: { id },
    data: {
      name: data.name,
      description: data.description,
      parentId: finalParentId,
    },
  });

  return updatedCategory;
};

export const updateCategoryStatus = async (id: string, status: CategoryStatus) => {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category || category.status === CategoryStatus.DELETED) {
    throw new AppError('Category Not Found', 404);
  }

  const updatedCategory = await prisma.category.update({
    where: { id },
    data: { status },
  });

  return updatedCategory;
};

export const softDeleteCategory = async (id: string) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { children: { where: { status: { not: CategoryStatus.DELETED } } } },
  });

  if (!category || category.status === CategoryStatus.DELETED) {
    throw new AppError('Category Not Found', 404);
  }

  if (category.children.length > 0) {
    throw new AppError('Cannot Delete Category With Active Children', 400);
  }

  await prisma.category.update({
    where: { id },
    data: { status: CategoryStatus.DELETED },
  });
};

export const getCategoryTree = async () => {
  const allCategories = await prisma.category.findMany({
    where: { status: { not: CategoryStatus.DELETED } },
    orderBy: { name: 'asc' },
  });

  const categoryMap = new Map();
  allCategories.forEach((cat) => {
    categoryMap.set(cat.id, { ...cat, children: [] });
  });

  const tree: any[] = [];
  categoryMap.forEach((cat) => {
    if (cat.parentId) {
      const parent = categoryMap.get(cat.parentId);
      if (parent) {
        parent.children.push(cat);
      }
    } else {
      tree.push(cat);
    }
  });

  return tree;
};
