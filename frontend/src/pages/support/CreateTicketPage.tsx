import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supportApi } from '@/api/support.api';
import { storesApi, Store } from '@/api/stores.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { ArrowLeft, LifeBuoy, Save } from 'lucide-react';

export const CreateTicketPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [stores, setStores] = useState<Store[]>([]);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [storeId, setStoreId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadStores = async () => {
      try {
        const res = await storesApi.getAll({ limit: 100 });
        setStores(res.stores || []);
      } catch (err: any) {
        showError('Store Lookup Error', 'Failed to load store list: ' + (err.message || 'Network error'));
      }
    };
    loadStores();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) {
      showError('Please enter both subject and description.');
      return;
    }

    setIsSubmitting(true);
    try {
      const ticket = await supportApi.create({
        subject,
        description,
        priority,
        storeId: storeId || undefined,
      });
      success('Ticket Opened', `Support ticket #${ticket.ticketNumber} created.`);
      navigate(`/support/${ticket.id}`);
    } catch (err: any) {
      showError('Ticket Creation Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader
        title="Open Support Ticket"
        description="Submit an inquiry, billing dispute, or technical issue for administrative triage."
        actions={
          <Link to="/support">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back to Tickets
            </Button>
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-4">
          <Input
            label="Inquiry Subject *"
            placeholder="e.g. Delayed dispatch for Order #ORD-20260815-000001"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Urgency / Severity *"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="LOW">LOW — Routine question</option>
              <option value="MEDIUM">MEDIUM — Standard business inquiry</option>
              <option value="HIGH">HIGH — Critical order delay</option>
              <option value="URGENT">URGENT — Complete business block / outage</option>
            </Select>

            <Select
              label="Related Store Location (Optional)"
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
            >
              <option value="">None / System-wide</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </Select>
          </div>

          <TextArea
            label="Detailed Problem Description *"
            placeholder="Provide context, order numbers, affected SKUs or error codes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            required
          />

          <div className="flex justify-end gap-2.5 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/support')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              leftIcon={<Save className="w-4 h-4" />}
            >
              Submit Ticket
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};
