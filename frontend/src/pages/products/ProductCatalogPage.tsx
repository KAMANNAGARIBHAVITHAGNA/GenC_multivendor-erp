import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { productsApi, Product } from '@/api/products.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/context/ToastContext';
import {
  Search,
  LayoutList,
  Package,
  Plus,
  Boxes,
  Store,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export const ProductCatalogPage: React.FC = () => {
  const { error: showError } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchCatalog = async () => {
    setIsLoading(true);
    try {
      const res = await productsApi.getCatalog({ page, limit: 12, search });
      setProducts(res?.products || []);
      setTotal(res?.meta?.total || 0);
    } catch (err: any) {
      showError('Failed to load catalog', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, [page, search]);

  const totalPages = Math.max(1, Math.ceil(total / 12));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visual Product Catalog"
        description="Browse items by visual imagery, available store locations, and aggregated inventory quantities."
        actions={
          <div className="flex items-center gap-2.5">
            <Link to="/products">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<LayoutList className="w-3.5 h-3.5" />}
              >
                Table View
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
          </div>
        }
      />

      {/* Search Toolbar */}
      <div className="flex items-center gap-3 max-w-md">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search catalog by name, brand, or SKU..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-xs"
          />
        </div>
      </div>

      {/* Catalog Card Grid */}
      {isLoading ? (
        <div className="h-72 flex items-center justify-center">
          <Spinner size="lg" />
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          title="No products in catalog"
          description="Try a different search query or add a new product."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {products.map((item) => {
            const primaryImg =
              item.primaryImage?.url ||
              item.images?.find((img) => img.isPrimary)?.url ||
              item.images?.[0]?.url;

            return (
              <Link
                key={item.id}
                to={`/products/${item.id}`}
                className="group bg-white rounded-2xl border border-stone-200 shadow-card hover:shadow-card-hover transition-all duration-200 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Thumbnail */}
                  <div className="aspect-square bg-stone-100 relative overflow-hidden flex items-center justify-center">
                    {primaryImg ? (
                      <img
                        src={primaryImg}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-stone-200/60 flex items-center justify-center text-stone-400">
                        <Package className="w-6 h-6" />
                      </div>
                    )}

                    <div className="absolute top-2.5 right-2.5">
                      <StatusBadge status={item.status} />
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                      <span className="font-semibold text-stone-700">
                        {item.brand?.name || 'Generic'}
                      </span>
                      <span>•</span>
                      <span>{item.category?.name || 'General'}</span>
                    </div>

                    <h4 className="text-xs font-semibold text-stone-900 group-hover:text-indigo-600 transition-colors line-clamp-2 leading-snug">
                      {item.name}
                    </h4>

                    <p className="text-[11px] text-stone-400 font-mono">
                      SKU: {item.sku}
                    </p>
                  </div>
                </div>

                {/* Footer Badges */}
                <div className="px-4 py-3 bg-stone-50/70 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-600">
                  <div className="flex items-center gap-1">
                    <Boxes className="w-3.5 h-3.5 text-stone-400" />
                    <span>Stock: {item.inventorySummary ?? 0}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Store className="w-3.5 h-3.5 text-stone-400" />
                    <span>{item.availableStores ?? 0} Stores</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            variant="outline"
            size="xs"
            disabled={page <= 1 || isLoading}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <span className="text-xs font-medium text-stone-700 px-2">
            Page {page} of {totalPages}
          </span>

          <Button
            variant="outline"
            size="xs"
            disabled={page >= totalPages || isLoading}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
};
