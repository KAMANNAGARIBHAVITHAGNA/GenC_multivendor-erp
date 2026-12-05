import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { customersApi } from '@/api/customers.api';
import { storesApi, Store } from '@/api/stores.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { ArrowLeft, Save, Users, Phone, MapPin, Building2, Banknote, Calendar } from 'lucide-react';

export const CreateCustomerPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [stores, setStores] = useState<Store[]>([]);

  const [formData, setFormData] = useState({
    customerCode: '',
    name: '',
    phone: '',
    email: '',
    address: '',
    permanentAddress: '',
    city: '',
    state: '',
    pincode: '',
    creditLimit: 50000,
    type: 'RETAIL' as 'RETAIL' | 'WHOLESALE',
    lastBilledDate: '',
    isLinkedFinance: 'false',
    financeName: '',
    outstandingAmount: 0,
    lastRecoveryAmount: 0,
    storeId: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchStores = async () => {
      try {
        const response = await storesApi.getAll();
        setStores(response.stores);
      } catch (err) {
        console.error('Failed to fetch stores', err);
      }
    };
    fetchStores();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerCode || !formData.name || !formData.phone) {
      showError('Validation Error', 'Customer ID, Name, and Mobile No are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      await customersApi.create({
        ...formData,
        email: formData.email.trim() ? formData.email.trim() : undefined,
        creditLimit: Number(formData.creditLimit) || 0,
        isLinkedFinance: formData.isLinkedFinance === 'true',
        outstandingAmount: Number(formData.outstandingAmount) || 0,
        lastRecoveryAmount: Number(formData.lastRecoveryAmount) || 0,
      } as any);
      success('Customer Registered', `Account created for "${formData.name}".`);
      navigate('/customers');
    } catch (err: any) {
      showError('Registration Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title="Register New Customer"
        description="Create a buyer account and set up their ledger details."
        actions={
          <Link to="/customers">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back to Customers
            </Button>
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 space-y-8">
          {/* Identity Section */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4 pb-2 border-b">
              <Users className="w-4 h-4 text-indigo-500" />
              Customer Identity
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Input
                label="Customer ID (Manual) *"
                placeholder="e.g. CUST0001"
                value={formData.customerCode}
                onChange={(e) => setFormData({ ...formData, customerCode: e.target.value })}
                required
              />
              <Input
                label="Customer Name *"
                placeholder="Enter business or owner name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
              <Input
                label="Mobile No *"
                placeholder="10-digit number"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
              />
              <Select
                label="Account Classification *"
                value={formData.type}
                onChange={(e: any) => setFormData({ ...formData, type: e.target.value })}
              >
                <option value="RETAIL">Retail Pharmacy / Chemist</option>
                <option value="WHOLESALE">Wholesale Bulk Distributor</option>
              </Select>
              <p className="text-xs text-gray-500 mt-1">Required if entering an OS amount</p>
              <Input
                label="Last Billed Date"
                type="date"
                value={formData.lastBilledDate}
                onChange={(e) => setFormData({ ...formData, lastBilledDate: e.target.value })}
              />
            </div>
          </div>

          {/* Outstanding & Finance Section */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4 pb-2 border-b">
              <Banknote className="w-4 h-4 text-emerald-500" />
              Outstanding & Finance
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Select
                label="Target Store Name"
                value={formData.storeId}
                onChange={(e: any) => setFormData({ ...formData, storeId: e.target.value })}
              >
                <option value="">-- Select Store --</option>
                {stores.map(store => (
                  <option key={store.id} value={store.id}>{store.name}</option>
                ))}
              </Select>
              <Input
                label="OS Amount (Outstanding)"
                type="number"
                min="0"
                value={formData.outstandingAmount}
                onChange={(e) => setFormData({ ...formData, outstandingAmount: Number(e.target.value) })}
              />
              <Input
                label="Last Recovery Amount"
                type="number"
                min="0"
                value={formData.lastRecoveryAmount}
                onChange={(e) => setFormData({ ...formData, lastRecoveryAmount: Number(e.target.value) })}
              />
              <Select
                label="Linked Finance"
                value={formData.isLinkedFinance}
                onChange={(e: any) => setFormData({ ...formData, isLinkedFinance: e.target.value })}
              >
                <option value="false">No</option>
                <option value="true">Yes</option>
              </Select>
              {formData.isLinkedFinance === 'true' && (
                <Input
                  label="Finance Name"
                  placeholder="e.g. Bajaj Finserv"
                  value={formData.financeName}
                  onChange={(e) => setFormData({ ...formData, financeName: e.target.value })}
                />
              )}
            </div>
          </div>

          {/* Address Section */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4 pb-2 border-b">
              <MapPin className="w-4 h-4 text-rose-500" />
              Location Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <TextArea
                label="Communication Address"
                placeholder="Current operational address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                rows={2}
              />
              <TextArea
                label="Permanent Address"
                placeholder="Registered or permanent address"
                value={formData.permanentAddress}
                onChange={(e) => setFormData({ ...formData, permanentAddress: e.target.value })}
                rows={2}
              />
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-3">
          <Link to="/customers">
            <Button variant="outline" type="button">Cancel</Button>
          </Link>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Register Customer
          </Button>
        </div>
      </form>
    </div>
  );
};
