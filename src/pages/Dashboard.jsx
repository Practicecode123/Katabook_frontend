import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  IndianRupee,
  Loader2,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import api from '../services/api';
import SummaryCard from '../components/SummaryCard';
import ClientCard from '../components/ClientCard';
import { formatINR } from '../utils/format';

const FILTER_TABS = [
  { key: 'all', label: 'All Clients' },
  { key: 'pending', label: 'Pending' },
  { key: 'paid', label: 'Paid' },
  { key: 'overdue', label: 'Overdue' },
];

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sumRes, clientsRes] = await Promise.all([
        api.get('/api/dashboard'),
        api.get('/api/clients', { params: { q: search, status, sort } }),
      ]);
      setSummary(sumRes.data);
      setClients(clientsRes.data);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to load ClientDeck data');
    } finally {
      setLoading(false);
    }
  }, [search, status, sort]);

  useEffect(() => {
    const timer = setTimeout(loadDashboard, 200);
    return () => clearTimeout(timer);
  }, [loadDashboard]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Overview: Total Clients, Due Clients, Total Due Amount */}
      <section className="space-y-3 sm:space-y-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Client Overview</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <SummaryCard
            title="Total Clients"
            value={summary ? summary.total_clients : '—'}
            subtitle="All registered clients"
            icon={Users}
            accent="blue"
          />
          <SummaryCard
            title="Due Clients"
            value={summary ? summary.clients_with_pending_dues : '—'}
            subtitle="Clients with pending dues"
            icon={AlertCircle}
            accent="slate"
          />
          <SummaryCard
            title="Total Due Amount"
            value={summary ? formatINR(summary.total_outstanding) : '—'}
            subtitle="Total outstanding balance"
            icon={IndianRupee}
            accent="orange"
          />
        </div>
      </section>

      {/* Client Management */}
      <section className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">All Clients</h2>
            <p className="text-xs text-slate-500">{clients.length} record(s)</p>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-3 sm:p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client name, company, phone, ID..."
              className="w-full min-h-[42px] rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
            <div className="grid grid-cols-4 sm:flex gap-1.5 sm:gap-2">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatus(tab.key)}
                  className={`min-h-[38px] rounded-lg px-2 sm:px-3 py-1.5 text-xs font-medium text-center transition-colors truncate ${
                    status === tab.key
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort clients"
              className="w-full sm:w-auto min-h-[38px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white text-slate-700 focus:outline-none"
            >
              <option value="newest">Sort: Newest</option>
              <option value="highest_outstanding">Sort: Highest Pending</option>
              <option value="most_overdue">Sort: Most Overdue</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-14 text-slate-500 text-sm gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Loading clients...</span>
          </div>
        ) : clients.length === 0 ? (
          <div className="rounded-xl bg-white border border-dashed border-slate-300 p-8 sm:p-10 text-center">
            <Users className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900">No clients found</h3>
            <p className="text-sm text-slate-500 mt-1">
              {search || status !== 'all'
                ? 'Try adjusting your search or filter.'
                : 'Click Create Client in the top bar to register your first client.'}
            </p>
            <Link
              to="/clients/new"
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 min-h-[42px] text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" /> Create Client
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {clients.map((client) => (
              <ClientCard key={client.id} client={client} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
