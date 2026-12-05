import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { productsApi, Product } from '@/api/products.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Skeleton';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { FileUpload } from '@/components/ui/FileUpload';
import { formatCurrency, formatNumber, formatDate } from '@/utils/formatters';
import { useToast } from '@/context/ToastContext';
import {
  ArrowLeft,
  Package,
  Layers,
  Building2,
  Factory,
  Upload,
  Trash2,
  Star,
  CheckCircle2,
  Store,
  Tag,
  Boxes,
} from 'lucide-react';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Status modal
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Media upload
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  const fetchProduct = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await productsApi.getById(id);
      setProduct(data);
      setNewStatus(data.status);
    } catch (err: any) {
      showError('Product Not Found', err.message);
      navigate('/products');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const handleStatusUpdate = async () => {
    if (!id || !newStatus) return;
    setIsUpdatingStatus(true);
    try {
      await productsApi.updateStatus(id, newStatus);
      success('Status Updated', `Product status set to ${newStatus}`);
      setIsStatusModalOpen(false);
      fetchProduct();
    } catch (err: any) {
      showError('Update Failed', err.message);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleUploadImages = async () => {
    if (!id || uploadFiles.length === 0) return;
    setIsUploadingMedia(true);
    try {
      await productsApi.uploadImages(id, uploadFiles);
      success('Media Uploaded', `${uploadFiles.length} images added to product`);
      setUploadFiles([]);
      fetchProduct();
    } catch (err: any) {
      showError('Upload Failed', err.message);
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    try {
      await productsApi.deleteImage(imageId);
      success('Image Removed', 'Product image has been deleted');
      fetchProduct();
    } catch (err: any) {
      showError('Delete Failed', err.message);
    }
  };

  const handleSetPrimary = async (imageId: string) => {
    try {
      await productsApi.setPrimaryImage(imageId);
      success('Primary Updated', 'Selected image set as primary catalog thumbnail');
      fetchProduct();
    } catch (err: any) {
      showError('Action Failed', err.message);
    }
  };

  if (isLoading || !product) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-3">
        <Spinner size="lg" />
        <p className="text-xs text-stone-500 font-medium">
          Loading product specifications...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <PageHeader
        title={product.name}
        description={`SKU: ${product.sku} • Barcode / EAN: ${product.eanCode}`}
        badge={<StatusBadge status={product.status} />}
        actions={
          <div className="flex items-center gap-2">
            <Link to="/products">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
                Catalog
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsStatusModalOpen(true)}
            >
              Change Status
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Specifications Card */}
        <div className="lg:col-span-2 space-y-6">
          {/* Specifications Table */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card">
            <h3 className="text-sm font-semibold text-stone-900 border-b border-stone-100 pb-3 mb-4">
              Product Overview & Specifications
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 text-xs">
              <div>
                <p className="text-stone-400 font-medium uppercase text-[10px]">Category</p>
                <p className="font-semibold text-stone-800 mt-0.5">
                  {product.category?.name || '—'}
                </p>
              </div>

              <div>
                <p className="text-stone-400 font-medium uppercase text-[10px]">Brand</p>
                <p className="font-semibold text-stone-800 mt-0.5">
                  {product.brand?.name || '—'}
                </p>
              </div>

              <div>
                <p className="text-stone-400 font-medium uppercase text-[10px]">Manufacturer</p>
                <p className="font-semibold text-stone-800 mt-0.5">
                  {product.manufacturer?.name || '—'}
                </p>
              </div>

              <div>
                <p className="text-stone-400 font-medium uppercase text-[10px]">Pack Form</p>
                <p className="font-semibold text-stone-800 mt-0.5">{product.packForm}</p>
              </div>

              <div>
                <p className="text-stone-400 font-medium uppercase text-[10px]">Pack Size</p>
                <p className="font-semibold text-stone-800 mt-0.5">{product.packSize}</p>
              </div>

              <div>
                <p className="text-stone-400 font-medium uppercase text-[10px]">GST Rate</p>
                <p className="font-semibold text-stone-800 mt-0.5 font-mono">
                  {product.gstPercentage}%
                </p>
              </div>

              <div>
                <p className="text-stone-400 font-medium uppercase text-[10px]">HSN Code</p>
                <p className="font-semibold text-stone-800 mt-0.5 font-mono">
                  {product.hsnCode}
                </p>
              </div>

              <div>
                <p className="text-stone-400 font-medium uppercase text-[10px]">Slug</p>
                <p className="font-semibold text-stone-800 mt-0.5 font-mono truncate">
                  {product.slug}
                </p>
              </div>

              <div>
                <p className="text-stone-400 font-medium uppercase text-[10px]">Added On</p>
                <p className="font-semibold text-stone-800 mt-0.5">
                  {formatDate(product.createdAt)}
                </p>
              </div>
            </div>

            {product.description && (
              <div className="mt-5 pt-4 border-t border-stone-100 text-xs">
                <p className="text-stone-400 font-medium uppercase text-[10px] mb-1">
                  Description
                </p>
                <p className="text-stone-700 leading-relaxed bg-stone-50 p-3 rounded-xl">
                  {product.description}
                </p>
              </div>
            )}
          </div>

          {/* Media Management Section */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">
                  Product Gallery & Media ({product.images?.length || 0})
                </h3>
                <p className="text-xs text-stone-500">
                  Upload catalog product photos (PNG, JPG, WebP)
                </p>
              </div>
            </div>

            {/* Gallery Grid */}
            {product.images && product.images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {product.images.map((img) => (
                  <div
                    key={img.id}
                    className="relative group rounded-xl border border-stone-200 overflow-hidden bg-stone-50 aspect-square shadow-xs"
                  >
                    <img
                      src={img.url}
                      alt={img.fileName}
                      className="w-full h-full object-cover"
                    />

                    {/* Primary Badge */}
                    {img.isPrimary && (
                      <span className="absolute top-2 left-2 bg-indigo-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1">
                        <Star className="w-2.5 h-2.5 fill-current" /> Primary
                      </span>
                    )}

                    {/* Hover Actions Overlay */}
                    <div className="absolute inset-0 bg-stone-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      {!img.isPrimary && (
                        <button
                          onClick={() => handleSetPrimary(img.id)}
                          className="p-1.5 rounded-lg bg-white/90 text-stone-800 hover:bg-white text-xs font-semibold shadow-xs"
                          title="Set as Primary"
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteImage(img.id)}
                        className="p-1.5 rounded-lg bg-rose-600 text-white hover:bg-rose-700 text-xs shadow-xs"
                        title="Delete image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-stone-400 border border-dashed border-stone-200 rounded-xl">
                No images uploaded yet. Use the uploader below.
              </div>
            )}

            {/* Upload form */}
            <div className="pt-2">
              <FileUpload
                accept="image/jpeg, image/png, image/webp"
                maxSizeMB={10}
                fileTypeLabel="Image files (JPEG, PNG, WebP)"
                multiple={true}
                selectedFiles={uploadFiles}
                onFileSelect={(files) => setUploadFiles((prev) => [...prev, ...files])}
                onRemoveFile={(idx) =>
                  setUploadFiles((prev) => prev.filter((_, i) => i !== idx))
                }
              />

              {uploadFiles.length > 0 && (
                <div className="flex justify-end pt-3">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={handleUploadImages}
                    isLoading={isUploadingMedia}
                    leftIcon={<Upload className="w-3.5 h-3.5" />}
                  >
                    Upload {uploadFiles.length} Selected Image{uploadFiles.length > 1 ? 's' : ''}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Quick Stats & Navigation */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-card space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Quick Actions
            </h4>

            <div className="space-y-2">
              <Link to="/inventory">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                  leftIcon={<Boxes className="w-4 h-4 text-indigo-600" />}
                >
                  Manage Stock for SKU
                </Button>
              </Link>
              <Link to="/pricing">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                  leftIcon={<Tag className="w-4 h-4 text-emerald-600" />}
                >
                  View Store Pricing
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Change Status Modal */}
      <Modal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        title="Update Product Status"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <Select
            label="Product Status"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
          >
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="OUT_OF_STOCK">OUT OF STOCK</option>
            <option value="DISCONTINUED">DISCONTINUED</option>
          </Select>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsStatusModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleStatusUpdate}
              isLoading={isUpdatingStatus}
            >
              Save Status
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
