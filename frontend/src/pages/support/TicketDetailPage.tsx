import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supportApi, SupportTicket } from '@/api/support.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Skeleton';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { formatDate } from '@/utils/formatters';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowLeft,
  Send,
  LifeBuoy,
  Clock,
  User,
  History,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const TicketDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { success, error: showError } = useToast();

  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Message Reply
  const [replyMessage, setReplyMessage] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // Status Change Modal
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState('');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const fetchTicket = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const res = await supportApi.getById(id);
      setTicket(res);
      setTargetStatus(res.status);
    } catch (err: any) {
      showError('Ticket Not Found', err.message);
      navigate('/support');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTicket();
  }, [id]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !replyMessage.trim()) return;

    setIsSendingMessage(true);
    try {
      await supportApi.addMessage(id, replyMessage);
      success('Message Sent', 'Reply posted to ticket thread.');
      setReplyMessage('');
      fetchTicket();
    } catch (err: any) {
      showError('Reply Failed', err.message);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !targetStatus) return;

    setIsUpdatingStatus(true);
    try {
      await supportApi.updateStatus(id, targetStatus, statusRemarks || undefined);
      success('Status Changed', `Ticket marked as ${targetStatus}.`);
      setIsStatusModalOpen(false);
      fetchTicket();
    } catch (err: any) {
      showError('Transition Invalid', err.message);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading || !ticket) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-3">
        <Spinner size="lg" />
        <p className="text-xs text-stone-500 font-medium">
          Loading ticket thread...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title={`Ticket #${ticket.ticketNumber}`}
        description={ticket.subject}
        badge={
          <div className="flex items-center gap-2">
            <StatusBadge status={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </div>
        }
        actions={
          <div className="flex items-center gap-2">
            <Link to="/support">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
                All Tickets
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsStatusModalOpen(true)}
            >
              Transition Status
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Description & Chat Thread */}
        <div className="lg:col-span-2 space-y-6">
          {/* Initial Ticket Description Card */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-card space-y-3">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2.5 text-xs text-stone-400">
              <span className="font-semibold text-stone-700">Initial Inquiry</span>
              <span>Opened {formatDate(ticket.createdAt)}</span>
            </div>
            <p className="text-xs text-stone-800 leading-relaxed whitespace-pre-wrap">
              {ticket.description}
            </p>
          </div>

          {/* Conversation Thread */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-card p-6 space-y-4">
            <h3 className="text-sm font-semibold text-stone-900 border-b border-stone-100 pb-3">
              Conversation Thread ({ticket.messages?.length || 0})
            </h3>

            <div className="space-y-4 max-h-[420px] overflow-y-auto pr-2">
              {ticket.messages && ticket.messages.length > 0 ? (
                ticket.messages.map((msg) => {
                  const isAdmin = msg.sender?.role === 'ADMIN';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-stone-400 mb-1 px-1">
                        <span className="font-semibold text-stone-700">
                          {msg.sender?.firstName} {msg.sender?.lastName}
                        </span>
                        {isAdmin && (
                          <span className="px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 font-bold text-[9px]">
                            AGENT
                          </span>
                        )}
                        <span>•</span>
                        <span>{formatDate(msg.createdAt)}</span>
                      </div>
                      <div
                        className={`p-3.5 rounded-2xl text-xs max-w-lg leading-relaxed shadow-xs ${
                          isAdmin
                            ? 'bg-indigo-600 text-white rounded-tr-none'
                            : 'bg-stone-100 text-stone-900 rounded-tl-none border border-stone-200/70'
                        }`}
                      >
                        {msg.message}
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-stone-400 py-6 text-center italic">
                  No replies posted yet. Send a response below.
                </p>
              )}
            </div>

            {/* Reply Input Form */}
            <form onSubmit={handleSendMessage} className="pt-4 border-t border-stone-100 space-y-3">
              <TextArea
                placeholder="Type your response or update..."
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                required
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSendingMessage}
                  rightIcon={<Send className="w-3.5 h-3.5" />}
                >
                  Post Reply
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* Right 1 Col: Metadata & Status History */}
        <div className="space-y-6">
          {/* Metadata Card */}
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-card space-y-3.5 text-xs">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Ticket Details
            </h4>

            <div>
              <p className="text-stone-400 text-[10px] uppercase font-semibold">Requester</p>
              <p className="font-semibold text-stone-900 mt-0.5">
                {ticket.user?.firstName} {ticket.user?.lastName}
              </p>
              <p className="text-stone-500 text-[11px]">{ticket.user?.email}</p>
            </div>

            <div>
              <p className="text-stone-400 text-[10px] uppercase font-semibold">Store Context</p>
              <p className="font-medium text-stone-800 mt-0.5">
                {ticket.store?.name || 'Global / Not specific'}
              </p>
            </div>

            <div>
              <p className="text-stone-400 text-[10px] uppercase font-semibold">Assigned Agent</p>
              <p className="font-medium text-stone-800 mt-0.5">
                {ticket.assignedAdmin ? `${ticket.assignedAdmin.firstName} ${ticket.assignedAdmin.lastName}` : 'Unassigned'}
              </p>
            </div>
          </div>

          {/* Transition Audit History */}
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-card space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" /> State Audit History
            </h4>

            <div className="space-y-3 max-h-64 overflow-y-auto text-xs">
              {ticket.history?.map((h) => (
                <div key={h.id} className="p-2.5 rounded-xl border border-stone-100 bg-stone-50/50 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-stone-800">{h.action}</span>
                    <span className="text-stone-400">{formatDate(h.createdAt)}</span>
                  </div>
                  {h.newStatus && (
                    <p className="text-[11px] text-stone-600 font-mono">
                      Status ➔ <span className="font-bold text-stone-900">{h.newStatus}</span>
                    </p>
                  )}
                  {h.remarks && <p className="text-[11px] text-stone-500 italic">{h.remarks}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* State Machine Transition Modal */}
      <Modal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        title="Transition Ticket State"
        description="Enforces support workflow state transitions."
        maxWidth="sm"
      >
        <form onSubmit={handleUpdateStatus} className="space-y-4">
          <Select
            label="Next State Target *"
            value={targetStatus}
            onChange={(e) => setTargetStatus(e.target.value)}
          >
            <option value="OPEN">OPEN</option>
            <option value="IN_PROGRESS">IN PROGRESS</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="CLOSED">CLOSED</option>
            <option value="REOPENED">REOPENED</option>
          </Select>

          <Input
            label="Remarks / Transition Reason"
            placeholder="e.g. Issue resolved after replacement dispatch"
            value={statusRemarks}
            onChange={(e) => setStatusRemarks(e.target.value)}
          />

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsStatusModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isUpdatingStatus}
            >
              Commit Transition
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
