import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supportApi, SupportTicket, SupportSummary } from '@/api/support.api';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable, ColumnDef } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/context/ToastContext';
import { formatDate } from '@/utils/formatters';
import {
  Plus,
  LifeBuoy,
  Eye,
  AlertCircle,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const TicketsListPage: React.FC = () => {
  const navigate = useNavigate();
  const { error: showError } = useToast();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<SupportSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [params, setParams] = useState({
    page: 1,
    limit: 10,
    search: '',
    status: '',
    priority: '',
  });

  const fetchTickets = async () => {
    setIsLoading(true);
    try {
      const [ticketsRes, sumRes] = await Promise.all([
        supportApi.getAll(params),
        supportApi.getSummary().catch(() => null),
      ]);
      setTickets(ticketsRes?.data || []);
      setTotal(ticketsRes?.meta?.total || 0);
      setSummary(sumRes);
    } catch (err: any) {
      showError('Failed to load tickets', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [params]);

  const columns: ColumnDef<SupportTicket>[] = [
    {
      key: 'ticketNumber',
      header: 'Ticket # / Date',
      render: (item) => (
        <div>
          <p className="font-mono font-semibold text-indigo-600 leading-tight">
            {item.ticketNumber}
          </p>
          <p className="text-[11px] text-stone-400 mt-0.5">
            {formatDate(item.createdAt)}
          </p>
        </div>
      ),
    },
    {
      key: 'subject',
      header: 'Subject / Description',
      render: (item) => (
        <div className="max-w-xs">
          <p className="font-semibold text-stone-900 truncate">{item.subject}</p>
          <p className="text-[11px] text-stone-500 truncate">{item.description}</p>
        </div>
      ),
    },
    {
      key: 'user',
      header: 'Requester',
      render: (item) => (
        <div>
          <p className="font-medium text-stone-900 leading-tight">
            {item.user?.firstName} {item.user?.lastName}
          </p>
          <p className="text-[11px] text-stone-400 truncate">{item.user?.email}</p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      align: 'center',
      render: (item) => <StatusBadge status={item.priority} />,
    },
    {
      key: 'status',
      header: 'Ticket Status',
      align: 'center',
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: 'assignedAdmin',
      header: 'Assigned Agent',
      render: (item) => (
        <span className="text-stone-600">
          {item.assignedAdmin ? `${item.assignedAdmin.firstName} ${item.assignedAdmin.lastName}` : (
            <span className="text-stone-400 italic">Unassigned</span>
          )}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (item) => (
        <Link
          to={`/support/${item.id}`}
          onClick={(e) => e.stopPropagation()}
        >
          <Button variant="ghost" size="xs" className="p-1.5">
            <Eye className="w-3.5 h-3.5" />
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Tickets & Inquiries"
        description="Customer support helpdesk with threaded messaging, severity prioritization and state machine workflows."
        actions={
          <Link to="/support/new">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Open Ticket
            </Button>
          </Link>
        }
      />

      {/* Summary Stat Pills */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-card flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase font-semibold text-stone-400">Open Tickets</p>
              <h4 className="text-xl font-bold text-blue-600 mt-0.5">{summary.openTickets}</h4>
            </div>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-card flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase font-semibold text-stone-400">In Progress</p>
              <h4 className="text-xl font-bold text-indigo-600 mt-0.5">{summary.inProgressTickets}</h4>
            </div>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-card flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase font-semibold text-stone-400">Urgent Severity</p>
              <h4 className="text-xl font-bold text-rose-600 mt-0.5">{summary.urgentTickets}</h4>
            </div>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-card flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase font-semibold text-stone-400">Resolved</p>
              <h4 className="text-xl font-bold text-emerald-600 mt-0.5">{summary.resolvedTickets}</h4>
            </div>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={tickets}
        isLoading={isLoading}
        searchPlaceholder="Search tickets by number or subject..."
        searchValue={params.search}
        onSearchChange={(search) => setParams((prev) => ({ ...prev, search, page: 1 }))}
        currentPage={params.page}
        pageSize={params.limit}
        totalItems={total}
        onPageChange={(page) => setParams((prev) => ({ ...prev, page }))}
        onPageSizeChange={(limit) => setParams((prev) => ({ ...prev, limit, page: 1 }))}
        onRowClick={(item) => navigate(`/support/${item.id}`)}
        filters={
          <select
            value={params.status}
            onChange={(e) => setParams((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
            className="rounded-xl border border-stone-200 py-2 px-3 text-xs bg-white text-stone-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Statuses</option>
            <option value="OPEN">OPEN</option>
            <option value="IN_PROGRESS">IN PROGRESS</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="CLOSED">CLOSED</option>
            <option value="REOPENED">REOPENED</option>
          </select>
        }
        emptyTitle="No support tickets"
        emptyDescription="There are currently no tickets matching your query."
        emptyActionLabel="Open New Ticket"
        onEmptyAction={() => navigate('/support/new')}
      />
    </div>
  );
};
