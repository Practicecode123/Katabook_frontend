import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import api from '../services/api';
import { formatINR } from '../utils/format';

export default function Reports() {
  const [report, setReport] = useState(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/reports', {
        params: {
          ...(dateFrom ? { date_from: dateFrom } : {}),
          ...(dateTo ? { date_to: dateTo } : {}),
        },
      });
      setReport(res.data);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="text-sm text-slate-500">Financial summaries and client-wise balances</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <span className="text-slate-400 text-sm">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      {loading || !report ? (
        <div className="flex items-center justify-center py-16 text-slate-500 text-sm gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Generating financial report...</span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <p className="text-xs uppercase text-slate-500 font-medium">Total Clients</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{report.total_clients}</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <p className="text-xs uppercase text-slate-500 font-medium">Total Billed</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{formatINR(report.total_due)}</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <p className="text-xs uppercase text-slate-500 font-medium">Total Received</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">
                {formatINR(report.total_payments_received)}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-5">
              <p className="text-xs uppercase text-slate-500 font-medium">Total Outstanding</p>
              <p className="mt-1 text-2xl font-bold text-orange-600">
                {formatINR(report.total_outstanding)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
              <p className="text-xs font-medium text-emerald-700 uppercase">Fully Paid Dues</p>
              <p className="mt-1 text-xl font-bold text-emerald-900">{report.due_counts.paid}</p>
            </div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
              <p className="text-xs font-medium text-amber-700 uppercase">Partially Paid Dues</p>
              <p className="mt-1 text-xl font-bold text-amber-900">{report.due_counts.partial}</p>
            </div>
            <div className="rounded-xl bg-orange-50 border border-orange-200 p-4">
              <p className="text-xs font-medium text-orange-700 uppercase">Pending Dues</p>
              <p className="mt-1 text-xl font-bold text-orange-900">{report.due_counts.pending}</p>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Client-wise Outstanding Summary
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3 text-right">Total Due</th>
                    <th className="px-4 py-3 text-right">Paid</th>
                    <th className="px-4 py-3 text-right">Outstanding</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.client_summaries.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <Link
                          to={`/clients/${c.client_code}`}
                          className="font-semibold text-slate-900 hover:text-blue-700"
                        >
                          {c.name}
                        </Link>
                        <div className="text-xs font-mono text-slate-500">{c.client_code}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{c.phone}</td>
                      <td className="px-4 py-3 text-right">{formatINR(c.total_due)}</td>
                      <td className="px-4 py-3 text-right text-emerald-700">
                        {formatINR(c.total_paid)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatINR(c.outstanding)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
