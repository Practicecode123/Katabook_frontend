import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Plus, Search } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { formatDate, formatINR, formatTime } from '../utils/format';

export default function AllDues() {
  const [dues, setDues] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);

  const loadDues = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/dues/all', {
        params: {
          q,
          status,
          sort,
          ...(dateFrom ? { date_from: dateFrom } : {}),
          ...(dateTo ? { date_to: dateTo } : {}),
        },
      });
      setDues(res.data);
    } finally {
      setLoading(false);
    }
  }, [q, status, dateFrom, dateTo, sort]);

  useEffect(() => {
    const t = setTimeout(loadDues, 200);
    return () => clearTimeout(t);
  }, [loadDues]);

  const totalOutstanding = dues.reduce((acc, d) => acc + Number(d.balance), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">All Dues</h1>
          <p className="text-sm text-slate-500">
            Global outstanding records across all clients · Total filtered balance:{' '}
            <span className="font-semibold text-slate-900">{formatINR(totalOutstanding)}</span>
          </p>
        </div>
        <Link
          to="/dues/new"
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          <span>New Due</span>
        </Link>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
        <div className="relative md:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search client or purpose..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          title="From date"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          title="To date"
        />
        <div className="flex gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="highest_outstanding">Highest Bal</option>
            <option value="lowest_outstanding">Lowest Bal</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-500 text-sm gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Loading dues...</span>
          </div>
        ) : dues.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No due records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Purpose</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3 text-right">Due Amount</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dues.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link
                        to={`/clients/${d.client_code}`}
                        className="font-semibold text-slate-900 hover:text-blue-700"
                      >
                        {d.client_name}
                      </Link>
                      <div className="text-xs text-slate-500">{d.client_phone}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-800">{d.purpose}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {formatDate(d.due_date)} · {formatTime(d.due_time)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatINR(d.due_amount)}</td>
                    <td className="px-4 py-3 text-right text-emerald-700">{formatINR(d.paid_amount)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatINR(d.balance)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={d.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
