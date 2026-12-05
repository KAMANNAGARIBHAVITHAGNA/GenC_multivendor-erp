import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { productsApi } from '@/api/products.api';
import { categoriesApi, Category } from '@/api/categories.api';
import { brandsApi, Brand } from '@/api/brands.api';
import { manufacturersApi, Manufacturer } from '@/api/manufacturers.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { trackGAEvent } from '@/utils/analytics';
import { ArrowLeft, Save } from 'lucide-react';

export const CreateProductPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();
  const { user } = useAuth();
  const isStoreManager = user?.role === 'STORE_MANAGER';

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    slug: '',
    eanCode: '',
    categoryId: '',
    brandId: '',
    manufacturerId: '',
    packForm: 'Box',
    packSize: '1',
    hsnCode: '0000',
    gstPercentage: 18,
    description: '',
    initialQuantity: 10,
    mrp: 100,
    sellingPrice: 90,
  });

  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [catsRes, brandsRes, mfgsRes] = await Promise.all([
          categoriesApi.getAll({ limit: 100 }),
          brandsApi.getAll({ limit: 100 }),
          manufacturersApi.getAll({ limit: 100 }),
        ]);
        setCategories(catsRes.categories || []);
        setBrands(brandsRes.brands || []);
        setManufacturers(mfgsRes.manufacturers || []);

        if (catsRes.categories?.length) {
          setFormData((prev) => ({ ...prev, categoryId: catsRes.categories[0].id }));
        }
        if (brandsRes.brands?.length) {
          setFormData((prev) => ({ ...prev, brandId: brandsRes.brands[0].id }));
        }
        if (mfgsRes.manufacturers?.length) {
          setFormData((prev) => ({ ...prev, manufacturerId: mfgsRes.manufacturers[0].id }));
        }
      } catch (err: any) {
        showError('Could not load lookup data', err.message);
      }
    };
    loadLookups();
  }, []);

  const handleNameChange = (name: string) => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    setFormData((prev) => ({
      ...prev,
      name,
      slug: prev.slug === '' || prev.slug.startsWith(prev.name.toLowerCase().slice(0, 3)) ? slug : prev.slug,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.sku || !formData.eanCode) {
      showError('Please fill in all required fields (Name, SKU, EAN Code)');
      return;
    }

    setIsSubmitting(true);
    try {
      await productsApi.create({
        ...formData,
        gstPercentage: Number(formData.gstPercentage),
      });
      trackGAEvent('product_created', {
        name: formData.name,
        sku: formData.sku,
        storeName: user?.storeName || 'Store',
      });
      success('Product Created', `"${formData.name}" has been successfully added to catalog.`);
      navigate('/products');
    } catch (err: any) {
      showError('Creation Failed', err.message || 'Could not create product');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Add New Product"
        description="Define master product specifications, barcode identifiers, tax parameters, and categorization."
        actions={
          <Link to="/products">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back to Products
            </Button>
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core Info */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
          <h3 className="text-sm font-semibold text-stone-900 border-b border-stone-100 pb-3">
            1. Core Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Input
                label="Product Name *"
                placeholder="e.g. Paracetamol 500mg Tablets"
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                required
              />
            </div>

            <Input
              label="SKU Code *"
              placeholder="e.g. PARA-500-TAB"
              value={formData.sku}
              onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              required
            />

            <Input
              label="URL Slug *"
              placeholder="e.g. paracetamol-500mg-tablets"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              required
            />

            <Input
              label="EAN / Barcode *"
              placeholder="e.g. 8901234567890"
              value={formData.eanCode}
              onChange={(e) => setFormData({ ...formData, eanCode: e.target.value })}
              required
            />

            <Input
              label="HSN Code"
              placeholder="e.g. 3004"
              value={formData.hsnCode}
              onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })}
            />
          </div>
        </div>

        {/* Categorization */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
          <h3 className="text-sm font-semibold text-stone-900 border-b border-stone-100 pb-3">
            2. Categorization & Hierarchy
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Category *"
              value={formData.categoryId}
              onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              required
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Select
              label="Brand *"
              value={formData.brandId}
              onChange={(e) => setFormData({ ...formData, brandId: e.target.value })}
              required
            >
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>

            <Select
              label="Manufacturer *"
              value={formData.manufacturerId}
              onChange={(e) => setFormData({ ...formData, manufacturerId: e.target.value })}
              required
            >
              {manufacturers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Packaging & Tax */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
          <h3 className="text-sm font-semibold text-stone-900 border-b border-stone-100 pb-3">
            3. Packaging & Taxation
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Pack Form *"
              placeholder="e.g. Strip / Box / Bottle"
              value={formData.packForm}
              onChange={(e) => setFormData({ ...formData, packForm: e.target.value })}
              required
            />

            <Input
              label="Pack Size *"
              placeholder="e.g. 10x10 Tablets / 100ml"
              value={formData.packSize}
              onChange={(e) => setFormData({ ...formData, packSize: e.target.value })}
              required
            />

            <Input
              label="GST Rate (%) *"
              type="number"
              min="0"
              max="100"
              placeholder="18"
              value={formData.gstPercentage}
              onChange={(e) => setFormData({ ...formData, gstPercentage: Number(e.target.value) })}
              required
            />

            <div className="sm:col-span-3">
              <TextArea
                label="Product Description / Details"
                placeholder="Optional composition, indications or batch notes..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Store Initial Stock & Pricing */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
          <div className="border-b border-stone-100 pb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900">
              4. {isStoreManager ? `${user?.storeName || 'Store'} Stock & Pricing` : 'Store Stock & Pricing (Optional)'}
            </h3>
            {isStoreManager && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium border border-emerald-200">
                Auto-assigned to {user?.storeName}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Initial Stock (Units)"
              type="number"
              min="0"
              placeholder="e.g. 50"
              value={formData.initialQuantity}
              onChange={(e) => setFormData({ ...formData, initialQuantity: Number(e.target.value) })}
            />

            <Input
              label="Maximum Retail Price (MRP ₹)"
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 150"
              value={formData.mrp}
              onChange={(e) => setFormData({ ...formData, mrp: Number(e.target.value) })}
            />

            <Input
              label="Selling Price (SP ₹)"
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 135"
              value={formData.sellingPrice}
              onChange={(e) => setFormData({ ...formData, sellingPrice: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/products')}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Save Product
          </Button>
        </div>
      </form>
    </div>
  );
};
