import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ArrowLeft, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';

const clientSchema = z.object({
  name: z.string().trim().min(1, 'Contact person / client name is required'),
  company: z.string().optional(),
  phone: z.string().trim().min(5, 'Valid mobile number is required'),
  email: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
});

export default function CreateClient() {
  const navigate = useNavigate();
  const { showToast } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [duplicatePrompt, setDuplicatePrompt] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm();

  const submitClient = async (values, allowDuplicatePhone = false) => {
    setSubmitting(true);
    setApiError('');
    try {
      const res = await api.post('/api/clients', {
        ...values,
        allow_duplicate_phone: allowDuplicatePhone,
      });
      showToast(`Client ${res.data.company || res.data.name} (${res.data.client_code}) created`);
      navigate(`/clients/${res.data.client_code}`);
    } catch (err) {
      if (err?.response?.status === 409 && !allowDuplicatePhone) {
        setDuplicatePrompt({
          values,
          message: err.response.data.detail,
        });
      } else {
        setApiError(err?.response?.data?.detail || 'Failed to create client');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = (data) => {
    const parsed = clientSchema.safeParse(data);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        setError(issue.path[0], { message: issue.message });
      });
      return;
    }
    submitClient(parsed.data, false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/"
          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Create Client</h1>
          <p className="text-sm text-slate-500">
            Client ID and created date are generated automatically.
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-xs">
        {apiError && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Contact Person / Client Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                {...register('name')}
                placeholder="e.g. Rahul Kumar"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Company / Organization
              </label>
              <input
                type="text"
                {...register('company')}
                placeholder="e.g. ABC Technologies"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Phone <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                {...register('phone')}
                placeholder="e.g. 9876543210"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email (Optional)
              </label>
              <input
                type="email"
                {...register('email')}
                placeholder="e.g. rahul@example.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Address (Optional)
            </label>
            <input
              type="text"
              {...register('address')}
              placeholder="Enter address"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notes (Optional)
            </label>
            <textarea
              rows={3}
              {...register('notes')}
              placeholder="Additional information about the client..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3">
            <Link
              to="/"
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Create Client</span>
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={Boolean(duplicatePrompt)}
        title="Duplicate Mobile Number"
        message={duplicatePrompt?.message}
        confirmLabel="Register Anyway"
        danger={false}
        loading={submitting}
        onCancel={() => setDuplicatePrompt(null)}
        onConfirm={() => {
          const vals = duplicatePrompt.values;
          setDuplicatePrompt(null);
          submitClient(vals, true);
        }}
      />
    </div>
  );
}
