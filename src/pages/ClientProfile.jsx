import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCheck,
  Edit2,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate, formatINR, nowTimeHHMM, todayISO } from '../utils/format';

const PAYMENT_METHODS = ['UPI', 'Bank Transfer', 'Cash', 'Card', 'Other'];

export default function ClientProfile() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editClientOpen, setEditClientOpen] = useState(false);
  const [clientForm, setClientForm] = useState({
    name: '',
    company: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
  });

  const [dueModal, setDueModal] = useState(null);
  const [dueForm, setDueForm] = useState({
    purpose: '',
    description: '',
    due_date: todayISO(),
    due_time: nowTimeHHMM(),
    due_amount: '',
    note: '',
  });

  const [paymentModal, setPaymentModal] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    due_id: '',
    amount: '',
    payment_date: todayISO(),
    payment_method: 'UPI',
    reference_no: '',
    note: '',
  });

  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/api/clients/${clientId}`);
      setProfile(res.data);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to load client profile');
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 text-sm gap-2">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span>Loading client profile...</span>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="rounded-xl bg-white border border-red-200 p-8 text-center">
        <p className="text-red-600 font-medium">{error || 'Client not found'}</p>
        <Link to="/" className="mt-4 inline-block text-sm text-blue-600 hover:underline">
          ← Back to all clients
        </Link>
      </div>
    );
  }

  const { client, dues, payments } = profile;
  const openDues = dues.filter((d) => Number(d.balance) > 0);
  const displayName = client.company || client.name;

  const openEditClient = () => {
    setClientForm({
      name: client.name,
      company: client.company || '',
      phone: client.phone,
      email: client.email || '',
      address: client.address || '',
      notes: client.notes || '',
    });
    setEditClientOpen(true);
  };

  const handleSaveClient = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.put(`/api/clients/${client.id}`, clientForm);
      setEditClientOpen(false);
      showToast('Client updated');
      loadProfile();
    } catch (err) {
      showToast(err?.response?.data?.detail || 'Failed to update client', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const openCreateDue = () => {
    setDueForm({
      purpose: '',
      description: '',
      due_date: todayISO(),
      due_time: nowTimeHHMM(),
      due_amount: '',
      note: '',
    });
    setDueModal({ mode: 'create' });
  };

  const openEditDue = (due) => {
    setDueForm({
      purpose: due.purpose,
      description: due.description || '',
      due_date: due.due_date,
      due_time: (due.due_time || '12:00:00').slice(0, 5),
      due_amount: due.due_amount,
      note: due.note || '',
    });
    setDueModal({ mode: 'edit', due });
  };

  const handleSaveDue = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      if (dueModal.mode === 'create') {
        await api.post('/api/dues', {
          client_id: client.id,
          purpose: dueForm.purpose,
          description: dueForm.description,
          bill_date: dueForm.due_date,
          due_date: dueForm.due_date,
          due_time: `${dueForm.due_time}:00`,
          due_amount: Number(dueForm.due_amount),
          note: dueForm.note,
        });
        showToast('New due created');
      } else {
        await api.put(`/api/dues/${dueModal.due.id}`, {
          purpose: dueForm.purpose,
          description: dueForm.description,
          due_date: dueForm.due_date,
          due_time: `${dueForm.due_time}:00`,
          due_amount: Number(dueForm.due_amount),
          note: dueForm.note,
        });
        showToast('Due updated');
      }
      setDueModal(null);
      loadProfile();
    } catch (err) {
      showToast(err?.response?.data?.detail || 'Failed to save due', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const openCreatePayment = (due = null) => {
    const defaultDue = due || openDues[0];
    setPaymentForm({
      due_id: defaultDue ? defaultDue.id : '',
      amount: defaultDue ? String(defaultDue.balance) : '',
      payment_date: todayISO(),
      payment_method: 'UPI',
      reference_no: '',
      note: '',
    });
    setPaymentModal({ mode: 'create' });
  };

  const openEditPayment = (payment) => {
    setPaymentForm({
      due_id: payment.due_id,
      amount: String(payment.amount),
      payment_date: payment.payment_date,
      payment_method: payment.payment_method || 'UPI',
      reference_no: payment.reference_no || '',
      note: payment.note || '',
    });
    setPaymentModal({ mode: 'edit', payment });
  };

  const handleSavePayment = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      if (paymentModal.mode === 'create') {
        await api.post('/api/payments', {
          due_id: paymentForm.due_id,
          amount: Number(paymentForm.amount),
          payment_date: paymentForm.payment_date,
          payment_time: `${nowTimeHHMM()}:00`,
          payment_method: paymentForm.payment_method,
          reference_no: paymentForm.reference_no || null,
          note: paymentForm.note || null,
        });
        showToast('Payment recorded');
      } else {
        await api.put(`/api/payments/${paymentModal.payment.id}`, {
          amount: Number(paymentForm.amount),
          payment_date: paymentForm.payment_date,
          payment_method: paymentForm.payment_method,
          reference_no: paymentForm.reference_no || null,
          note: paymentForm.note || null,
        });
        showToast('Payment updated');
      }
      setPaymentModal(null);
      loadProfile();
    } catch (err) {
      showToast(err?.response?.data?.detail || 'Failed to save payment', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const runConfirmedAction = async () => {
    if (!confirmState) return;
    setActionLoading(true);
    try {
      if (confirmState.type === 'delete_client') {
        await api.delete(`/api/clients/${client.id}`);
        showToast('Client deleted');
        navigate('/', { replace: true });
        return;
      }
      if (confirmState.type === 'clear_all') {
        const res = await api.post(`/api/clients/${client.id}/clear`);
        showToast(res.data.message);
      }
      if (confirmState.type === 'delete_due') {
        await api.delete(`/api/dues/${confirmState.id}`);
        showToast('Due entry deleted');
      }
      if (confirmState.type === 'delete_payment') {
        await api.delete(`/api/payments/${confirmState.id}`);
        showToast('Payment deleted');
      }
      setConfirmState(null);
      loadProfile();
    } catch (err) {
      showToast(err?.response?.data?.detail || 'Action failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to all clients
        </Link>
      </div>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <StatusBadge status={client.status} />
            <span className="text-xs font-mono text-slate-500">Client ID: {client.client_code}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{displayName}</h1>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateDue}
            className="col-span-2 sm:col-span-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 shrink-0" /> Create New Due
          </button>
          <button
            type="button"
            disabled={openDues.length === 0}
            onClick={() => openCreatePayment()}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 shrink-0" /> Record Payment
          </button>
          {Number(client.outstanding) > 0 && (
            <button
              type="button"
              onClick={() =>
                setConfirmState({
                  type: 'clear_all',
                  title: 'Clear All Outstanding Dues',
                  message: `Mark all remaining dues (${formatINR(client.outstanding)}) as paid for ${displayName}?`,
                  confirmLabel: 'Clear All',
                  danger: false,
                })
              }
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 active:scale-[0.98]"
            >
              <CheckCheck className="h-4 w-4 shrink-0" /> Clear All
            </button>
          )}
          <button
            type="button"
            onClick={openEditClient}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 active:scale-[0.98]"
          >
            <Edit2 className="h-4 w-4 shrink-0" /> Edit
          </button>
          <button
            type="button"
            onClick={() =>
              setConfirmState({
                type: 'delete_client',
                title: 'Delete Client',
                message: `Delete ${displayName} and all associated dues and payments?`,
                confirmLabel: 'Delete Client',
                danger: true,
              })
            }
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 active:scale-[0.98]"
          >
            <Trash2 className="h-4 w-4 shrink-0" /> Delete
          </button>
        </div>
      </div>

      {/* Client Information & Financial Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Client Information</h2>
          </div>
          <dl className="divide-y divide-slate-100 text-sm">
            <div className="px-5 py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Contact person</dt>
              <dd className="font-medium text-slate-900 text-right">{client.name}</dd>
            </div>
            <div className="px-5 py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Phone</dt>
              <dd className="font-medium text-slate-900 text-right">{client.phone}</dd>
            </div>
            <div className="px-5 py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900 text-right">{client.email || '—'}</dd>
            </div>
            <div className="px-5 py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Company</dt>
              <dd className="font-medium text-slate-900 text-right">{client.company || '—'}</dd>
            </div>
            <div className="px-5 py-2.5 flex justify-between gap-4">
              <dt className="text-slate-500">Created date</dt>
              <dd className="font-medium text-slate-900 text-right">{formatDate(client.created_at)}</dd>
            </div>
            {client.notes && (
              <div className="px-5 py-2.5">
                <dt className="text-slate-500 text-xs mb-1">Notes</dt>
                <dd className="text-slate-700 text-xs">{client.notes}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4 content-start">
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-xs font-medium text-slate-500">Total bill</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{formatINR(client.total_due)}</p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-xs font-medium text-slate-500">Received</p>
            <p className="mt-1 text-xl font-bold text-emerald-600">{formatINR(client.total_paid)}</p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-xs font-medium text-slate-500">Pending</p>
            <p className="mt-1 text-xl font-bold text-orange-600">{formatINR(client.outstanding)}</p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <p className="text-xs font-medium text-slate-500">Total entries</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{dues.length}</p>
          </div>
        </div>
      </div>

      {/* Due & Payment History */}
      <div className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Due &amp; Payment History</h2>
            <p className="text-xs text-slate-500">{dues.length} entries</p>
          </div>
          <button
            type="button"
            onClick={openCreateDue}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" /> Create New Due
          </button>
        </div>

        {dues.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No due entries yet. Click <strong>Create New Due</strong> to record the first bill.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {dues.map((due) => (
              <div key={due.id} className="p-5 space-y-3">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-base font-semibold text-slate-900">{due.purpose}</h3>
                      <StatusBadge status={due.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Bill: {formatDate(due.bill_date || due.due_date)} · Due: {formatDate(due.due_date)}
                      {due.description && ` · ${due.description}`}
                    </p>
                    {due.note && <p className="mt-1 text-xs text-slate-600">Note: {due.note}</p>}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                    <div className="grid grid-cols-3 gap-2 sm:gap-4 rounded-lg bg-slate-50 sm:bg-transparent p-2.5 sm:p-0 text-left sm:text-right text-xs">
                      <div>
                        <p className="text-slate-500">Bill amount</p>
                        <p className="font-semibold text-slate-900">{formatINR(due.due_amount)}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Received</p>
                        <p className="font-semibold text-emerald-700">{formatINR(due.paid_amount)}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Remaining</p>
                        <p className="font-bold text-orange-600">{formatINR(due.balance)}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      {Number(due.balance) > 0 && (
                        <button
                          type="button"
                          onClick={() => openCreatePayment(due)}
                          className="flex-1 sm:flex-none min-h-[38px] rounded-md bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                        >
                          + Pay
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditDue(due)}
                        aria-label="Edit due"
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-md border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            type: 'delete_due',
                            id: due.id,
                            title: 'Delete Due Entry',
                            message: `Delete "${due.purpose}" (${formatINR(due.due_amount)}) and its payments?`,
                            confirmLabel: 'Delete Due',
                            danger: true,
                          })
                        }
                        aria-label="Delete due"
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-md border border-red-200 p-2 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Nested payment records */}
                {due.payments && due.payments.length > 0 && (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Payments ({due.payments.length})
                    </p>
                    <div className="divide-y divide-slate-200">
                      {due.payments.map((p) => (
                        <div
                          key={p.id}
                          className="py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 text-slate-600">
                            <span className="font-mono text-slate-700">{p.reference_no || '—'}</span>
                            <span>·</span>
                            <span>{formatDate(p.payment_date)}</span>
                            <span>·</span>
                            <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[11px]">
                              {p.payment_method}
                            </span>
                            {p.note && <span className="text-slate-500">· {p.note}</span>}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-emerald-700">
                              {formatINR(p.amount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditPayment(p)}
                              className="text-slate-500 hover:text-slate-900"
                              title="Edit payment"
                            >
                              <Edit2 className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  type: 'delete_payment',
                                  id: p.id,
                                  title: 'Delete Payment',
                                  message: `Delete payment ${p.reference_no || ''} (${formatINR(p.amount)})?`,
                                  confirmLabel: 'Delete Payment',
                                  danger: true,
                                })
                              }
                              className="text-red-500 hover:text-red-700"
                              title="Delete payment"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* All Payments summary table */}
      {payments.length > 0 && (
        <div className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              All Payment Receipts ({payments.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Receipt #</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Due Title</th>
                  <th className="px-4 py-2.5">Method</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-700">{p.reference_no || '—'}</td>
                    <td className="px-4 py-2.5 text-slate-600">{formatDate(p.payment_date)}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{p.due_purpose}</td>
                    <td className="px-4 py-2.5 text-slate-600">{p.payment_method}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                      {formatINR(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Client Modal */}
      {editClientOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Edit Client</h3>
            <form onSubmit={handleSaveClient} className="space-y-3">
              <input
                type="text"
                required
                value={clientForm.name}
                onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                placeholder="Contact Person Name *"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={clientForm.company}
                onChange={(e) => setClientForm({ ...clientForm, company: e.target.value })}
                placeholder="Company (Optional)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={clientForm.phone}
                onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                placeholder="Phone *"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="email"
                value={clientForm.email}
                onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                placeholder="Email (Optional)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={clientForm.notes}
                onChange={(e) => setClientForm({ ...clientForm, notes: e.target.value })}
                placeholder="Notes (Optional)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditClientOpen(false)}
                  className="w-full sm:w-auto min-h-[42px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full sm:w-auto min-h-[42px] rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Due Modal */}
      {dueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl my-8">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              {dueModal.mode === 'create' ? 'Create New Due' : 'Edit Due'}
            </h3>
            <form onSubmit={handleSaveDue} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Due Title *
                </label>
                <input
                  type="text"
                  required
                  value={dueForm.purpose}
                  onChange={(e) => setDueForm({ ...dueForm, purpose: e.target.value })}
                  placeholder="e.g. Website Development, Hosting Renewal"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Reason *
                </label>
                <input
                  type="text"
                  required
                  value={dueForm.description}
                  onChange={(e) => setDueForm({ ...dueForm, description: e.target.value })}
                  placeholder="Reason for payment"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={dueForm.due_date}
                    onChange={(e) => setDueForm({ ...dueForm, due_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Due Time *
                  </label>
                  <input
                    type="time"
                    required
                    value={dueForm.due_time}
                    onChange={(e) => setDueForm({ ...dueForm, due_time: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Total Amount (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={dueForm.due_amount}
                  onChange={(e) => setDueForm({ ...dueForm, due_amount: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Notes *
                </label>
                <input
                  type="text"
                  required
                  value={dueForm.note}
                  onChange={(e) => setDueForm({ ...dueForm, note: e.target.value })}
                  placeholder="Additional information"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDueModal(null)}
                  className="w-full sm:w-auto min-h-[42px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full sm:w-auto min-h-[42px] rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
                >
                  Save Due
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {paymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              {paymentModal.mode === 'create' ? 'Record Payment' : 'Edit Payment'}
            </h3>
            <form onSubmit={handleSavePayment} className="space-y-3">
              {paymentModal.mode === 'create' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Due Bill *
                  </label>
                  <select
                    required
                    value={paymentForm.due_id}
                    onChange={(e) => {
                      const chosen = openDues.find((d) => d.id === e.target.value);
                      setPaymentForm({
                        ...paymentForm,
                        due_id: e.target.value,
                        amount: chosen ? String(chosen.balance) : paymentForm.amount,
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {openDues.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.purpose} (Remaining: {formatINR(d.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Payment Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentForm.payment_date}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, payment_date: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Payment Method *
                  </label>
                  <select
                    value={paymentForm.payment_method}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, payment_method: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Receipt / Ref #
                  </label>
                  <input
                    type="text"
                    placeholder="Auto-generated if blank"
                    value={paymentForm.reference_no}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, reference_no: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Note</label>
                <input
                  type="text"
                  value={paymentForm.note}
                  onChange={(e) => setPaymentForm({ ...paymentForm, note: e.target.value })}
                  placeholder="Optional note"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentModal(null)}
                  className="w-full sm:w-auto min-h-[42px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full sm:w-auto min-h-[42px] rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger}
        loading={actionLoading}
        onCancel={() => setConfirmState(null)}
        onConfirm={runConfirmedAction}
      />
    </div>
  );
}
