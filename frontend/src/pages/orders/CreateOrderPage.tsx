import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ordersApi, CreateOrderInput } from '@/api/orders.api';
import { customersApi, Customer } from '@/api/customers.api';
import { storesApi, Store } from '@/api/stores.api';
import { productsApi, Product } from '@/api/products.api';
import { pricingApi, PricingItem } from '@/api/pricing.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { formatCurrency } from '@/utils/formatters';
import {
  ArrowLeft,
  Plus,
  Trash2,
  ShoppingCart,
  IndianRupee,
  Building2,
  Users,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface OrderLineItem {
  productId: string;
  productName: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  discount: number;
  total: number;
}

export const CreateOrderPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [storePricing, setStorePricing] = useState<PricingItem[]>([]);

  // Selected header data
  const [customerId, setCustomerId] = useState('');
  const [storeId, setStoreId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [orderDiscount, setOrderDiscount] = useState(0);
  const [remarks, setRemarks] = useState('');

  // Line items
  const [items, setItems] = useState<OrderLineItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [custRes, storesRes, prodsRes] = await Promise.all([
          customersApi.getAll({ limit: 100 }),
          storesApi.getAll({ limit: 100 }),
          productsApi.getAll({ limit: 100 }),
        ]);
        setCustomers(custRes.data || []);
        setStores(storesRes.stores || []);
        setProducts(prodsRes.products || []);

        if (custRes.data?.length) setCustomerId(custRes.data[0].id);
        if (storesRes.stores?.length) setStoreId(storesRes.stores[0].id);
      } catch (err: any) {
        showError('Lookup Error', 'Failed to load customers, stores, or products: ' + (err.message || 'Network error'));
      }
    };
    loadLookups();
  }, []);

  // When store changes, load store pricing
  useEffect(() => {
    if (!storeId) return;
    const loadPricing = async () => {
      try {
        const res = await pricingApi.getAll({ storeId, limit: 100 });
        setStorePricing(res.data || []);
      } catch (err: any) {
        showError('Pricing Error', 'Failed to load store price list: ' + (err.message || 'Network error'));
      }
    };
    loadPricing();
  }, [storeId]);

  const selectedCustomer = customers.find((c) => c.id === customerId);

  const handleAddItem = () => {
    if (products.length === 0) return;
    const defaultProd = products[0];

    // Find price for this product in selected store
    const priceRecord = storePricing.find((p) => p.productId === defaultProd.id);
    const unitPrice = priceRecord?.sellingPrice || 100;

    const newItem: OrderLineItem = {
      productId: defaultProd.id,
      productName: defaultProd.name,
      sku: defaultProd.sku,
      unitPrice,
      quantity: 1,
      discount: 0,
      total: unitPrice,
    };

    setItems((prev) => [...prev, newItem]);
  };

  const handleProductChange = (index: number, newProductId: string) => {
    const prod = products.find((p) => p.id === newProductId);
    if (!prod) return;

    const priceRecord = storePricing.find((p) => p.productId === newProductId);
    const unitPrice = priceRecord?.sellingPrice || 100;

    setItems((prev) => {
      const copy = [...prev];
      const qty = copy[index].quantity || 1;
      const disc = copy[index].discount || 0;
      copy[index] = {
        ...copy[index],
        productId: newProductId,
        productName: prod.name,
        sku: prod.sku,
        unitPrice,
        total: Math.max(0, qty * unitPrice - disc),
      };
      return copy;
    });
  };

  const handleQtyChange = (index: number, quantity: number) => {
    setItems((prev) => {
      const copy = [...prev];
      const validQty = Math.max(1, quantity);
      const unitPrice = copy[index].unitPrice;
      const disc = copy[index].discount || 0;
      copy[index] = {
        ...copy[index],
        quantity: validQty,
        total: Math.max(0, validQty * unitPrice - disc),
      };
      return copy;
    });
  };

  const handleDiscountChange = (index: number, discount: number) => {
    setItems((prev) => {
      const copy = [...prev];
      const validDisc = Math.max(0, discount);
      const qty = copy[index].quantity;
      const unitPrice = copy[index].unitPrice;
      copy[index] = {
        ...copy[index],
        discount: validDisc,
        total: Math.max(0, qty * unitPrice - validDisc),
      };
      return copy;
    });
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Calculations
  const itemsSubtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const itemsDiscounts = items.reduce((sum, item) => sum + item.discount, 0);
  const grandTotal = Math.max(0, itemsSubtotal - itemsDiscounts - orderDiscount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId || !storeId) {
      showError('Please select customer and store.');
      return;
    }
    if (items.length === 0) {
      showError('Please add at least one line item to the order.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateOrderInput = {
        customerId,
        storeId,
        paymentMethod,
        discount: Number(orderDiscount) || 0,
        remarks: remarks || undefined,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: Number(i.quantity),
          discount: Number(i.discount) || 0,
        })),
      };

      const order = await ordersApi.create(payload);
      success('Order Created', `Order ${order.orderNumber} successfully generated.`);
      navigate(`/orders/${order.id}`);
    } catch (err: any) {
      showError('Order Creation Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title="Create New Dispatch Order"
        description="Select buyer, configure fulfillment warehouse, add line items and compute pricing."
        actions={
          <Link to="/orders">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back to Orders
            </Button>
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header: Customer & Store */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
          <h3 className="text-sm font-semibold text-stone-900 border-b border-stone-100 pb-3">
            1. Order Header Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Customer / Buyer *"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              required
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.customerCode})
                </option>
              ))}
            </Select>

            <Select
              label="Fulfillment Store *"
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              required
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </Select>

            <Select
              label="Payment Method *"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              required
            >
              <option value="CASH">Cash Payment</option>
              <option value="UPI">UPI / QR Transfer</option>
              <option value="CARD">Debit / Credit Card</option>
              <option value="CREDIT">Store Credit / Ledger (Outstanding)</option>
              <option value="BANK_TRANSFER">Direct Bank Transfer / NEFT</option>
            </Select>
          </div>

          {/* Customer Credit Notice */}
          {selectedCustomer && paymentMethod === 'CREDIT' && (
            <div className="p-3.5 bg-indigo-50/70 border border-indigo-200/60 rounded-xl text-xs flex items-center justify-between text-indigo-900">
              <span className="font-medium">
                Customer Credit Limit: {formatCurrency(selectedCustomer.creditLimit)}
              </span>
              <span className="text-[11px] text-indigo-700">
                Amount will be debited to store ledger upon fulfillment
              </span>
            </div>
          )}
        </div>

        {/* Line Items Section */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h3 className="text-sm font-semibold text-stone-900">
              2. Order Line Items ({items.length})
            </h3>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleAddItem}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Item
            </Button>
          </div>

          {items.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-stone-200 rounded-xl text-xs text-stone-400">
              No products added yet. Click &quot;Add Item&quot; to build the order.
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-3 p-3 rounded-xl border border-stone-200 bg-stone-50/40 items-center text-xs"
                >
                  <div className="col-span-12 sm:col-span-5">
                    <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">
                      Product SKU
                    </label>
                    <select
                      value={item.productId}
                      onChange={(e) => handleProductChange(idx, e.target.value)}
                      className="w-full rounded-lg border border-stone-200 p-2 text-xs bg-white text-stone-900"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-4 sm:col-span-2">
                    <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">
                      Unit Price
                    </label>
                    <input
                      type="number"
                      value={item.unitPrice}
                      readOnly
                      className="w-full rounded-lg border border-stone-200 p-2 text-xs bg-stone-100 text-stone-700 font-mono"
                    />
                  </div>

                  <div className="col-span-4 sm:col-span-2">
                    <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => handleQtyChange(idx, Number(e.target.value))}
                      className="w-full rounded-lg border border-stone-200 p-2 text-xs bg-white text-stone-900 font-mono"
                    />
                  </div>

                  <div className="col-span-3 sm:col-span-2">
                    <label className="block text-[10px] font-semibold text-stone-500 uppercase mb-1">
                      Line Total
                    </label>
                    <p className="font-bold text-stone-900 pt-2 font-mono">
                      {formatCurrency(item.total)}
                    </p>
                  </div>

                  <div className="col-span-1 sm:col-span-1 flex justify-end pt-5">
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-stone-100"
                      title="Remove line"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Calculations & Submission */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card">
            <TextArea
              label="Order Notes / Delivery Remarks"
              placeholder="e.g. Deliver before 5 PM to Gate #2"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-3 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Items Gross Subtotal:</span>
              <span className="font-mono">{formatCurrency(itemsSubtotal)}</span>
            </div>

            <div className="flex justify-between text-stone-600">
              <span>Line Item Discounts:</span>
              <span className="font-mono text-emerald-600">
                - {formatCurrency(itemsDiscounts)}
              </span>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-stone-600">Additional Order Discount (₹):</span>
              <input
                type="number"
                min="0"
                value={orderDiscount}
                onChange={(e) => setOrderDiscount(Number(e.target.value))}
                className="w-24 rounded-lg border border-stone-200 p-1 text-right text-xs font-mono"
              />
            </div>

            <div className="flex justify-between pt-3 border-t border-stone-200 text-base font-bold text-stone-900">
              <span>Grand Total Payable:</span>
              <span className="text-indigo-600 font-mono">{formatCurrency(grandTotal)}</span>
            </div>

            <div className="pt-3">
              <Button
                type="submit"
                variant="primary"
                className="w-full py-2.5"
                isLoading={isSubmitting}
                leftIcon={<ShoppingCart className="w-4 h-4" />}
              >
                Submit Order ({formatCurrency(grandTotal)})
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
