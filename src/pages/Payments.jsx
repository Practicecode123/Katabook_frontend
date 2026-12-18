import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Search, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate, formatINR, formatTime } from '../utils/format';

export default function Payments() {
  const { showToast } = useAuth();
  const [payments, setPayments] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/payments', { params: { q } });
      setPayments(res.data);
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    const t = setTimeout(loadPayments, 200);
    return () => clearTimeout(t);
  }, [loadPayments]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/payments/${deleteTarget.id}`);
      showToast('Payment deleted (audit log retained)');
      setDeleteTarget(null);
      loadPayments();
    } catch (err) {
      showToast(err?.response?.data?.detail || 'Failed to delete payment', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Payments</h1>
        <p className="text-sm text-slate-500">
          Complete payment transaction history across all clients
        </p>
      </div>

      <div className="relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by client name, code, or due purpose..."
          className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm"
        />
      </div>

      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-500 text-sm gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Loading payments...</span>
          </div>
        ) : payments.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No payments recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Due Purpose</th>
                  <th className="px-4 py-3">Note</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-600">
                      {formatDate(p.payment_date)} · {formatTime(p.payment_time)}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/clients/${p.client_code}`}
                        className="font-semibold text-slate-900 hover:text-blue-700"
                      >
                        {p.client_name}
                      </Link>
                      <div className="text-xs font-mono text-slate-500">{p.client_code}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-800">{p.due_purpose}</td>
                    <td className="px-4 py-3 text-slate-500">{p.note || '—'}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                      {formatINR(p.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        title="Delete payment"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Payment"
        message={
          deleteTarget
            ? `Delete payment of ${formatINR(deleteTarget.amount)} for ${deleteTarget.client_name}?`
            : ''
        }
        confirmLabel="Delete Payment"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
