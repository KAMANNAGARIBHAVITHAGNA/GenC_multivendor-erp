import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { productsApi, Product, ProductQueryParams } from '@/api/products.api';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/layout/PageHeader';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { Plus, Upload, Eye, LayoutGrid, Package } from 'lucide-react';

export const ProductsListPage: React.FC = () => {
  const navigate = useNavigate();
  const { error } = useToast();
  const { user } = useAuth();
  const isStoreManager = user?.role === 'STORE_MANAGER';

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const [params, setParams] = useState<ProductQueryParams>({
    page: 1,
    limit: 10,
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const res = await productsApi.getAll(params);
      setProducts(res?.products || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      error('Failed to load products', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [params]);

  const handleSearch = (search: string) => {
    setParams((prev) => ({ ...prev, search, page: 1 }));
  };

  const handleSort = (columnKey: string) => {
    setParams((prev) => ({
      ...prev,
      sortBy: columnKey,
      sortOrder: prev.sortBy === columnKey && prev.sortOrder === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const columns: ColumnDef<Product>[] = [
    {
      key: 'name',
      header: 'Product',
      sortable: true,
      render: (item) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-400 flex-shrink-0 overflow-hidden">
            {item.images?.[0]?.url ? (
              <img
                src={item.images[0].url}
                alt={item.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <Package className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-stone-900 truncate max-w-xs">{item.name}</p>
            <p className="text-[11px] text-stone-500 font-mono">SKU: {item.sku}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (item) => (
        <span className="px-2.5 py-1 rounded-md bg-stone-100 text-stone-700 font-medium text-[11px]">
          {item.category?.name || '—'}
        </span>
      ),
    },
    {
      key: 'brand',
      header: 'Brand',
      render: (item) => (
        <span className="text-stone-700 font-medium">{item.brand?.name || '—'}</span>
      ),
    },
    {
      key: 'pack',
      header: 'Pack Form/Size',
      render: (item) => (
        <span className="text-stone-600">
          {item.packForm} ({item.packSize})
        </span>
      ),
    },
    {
      key: 'gstPercentage',
      header: 'GST Rate',
      align: 'right',
      render: (item) => (
        <span className="font-mono text-stone-700">{item.gstPercentage}%</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (item) => (
        <div
          className="flex items-center justify-end gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <Link to={`/products/${item.id}`}>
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
        title={isStoreManager ? `${user?.storeName || 'Store'} Products` : 'Products Catalog'}
        description={
          isStoreManager
            ? `Product inventory and catalog items managed by ${user?.storeName || 'your store'}.`
            : 'Master inventory of all products, SKUs, brand assignments and pack formulations.'
        }
        actions={
          <>
            <Link to="/products/catalog">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<LayoutGrid className="w-3.5 h-3.5" />}
              >
                Catalog View
              </Button>
            </Link>
            <Link to="/products/import">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Upload className="w-3.5 h-3.5" />}
              >
                Import Excel
              </Button>
            </Link>
            <Link to="/products/new">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Add Product
              </Button>
            </Link>
          </>
        }
      />

      <DataTable
        columns={columns}
        data={products}
        isLoading={isLoading}
        searchPlaceholder="Search by product name, SKU, or EAN..."
        searchValue={params.search}
        onSearchChange={handleSearch}
        sortBy={params.sortBy}
        sortOrder={params.sortOrder}
        onSort={handleSort}
        currentPage={params.page}
        pageSize={params.limit}
        totalItems={total}
        onPageChange={(page) => setParams((prev) => ({ ...prev, page }))}
        onPageSizeChange={(limit) => setParams((prev) => ({ ...prev, limit, page: 1 }))}
        onRowClick={(item) => navigate(`/products/${item.id}`)}
        exportEndpoint="products"
        exportFilename="genc-products"
        emptyTitle="No products in catalog"
        emptyDescription="Get started by creating your first product or uploading an Excel batch."
        emptyActionLabel="Create New Product"
        onEmptyAction={() => navigate('/products/new')}
      />
    </div>
  );
};
