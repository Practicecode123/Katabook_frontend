import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ArrowLeft, Contact, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';

const clientSchema = z.object({
  name: z.string().trim().min(1, 'Client name is required'),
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
    setValue,
    setError,
    formState: { errors },
  } = useForm();

  const handlePickFromContacts = async () => {
    if (!('contacts' in navigator) || typeof navigator.contacts?.select !== 'function') {
      showToast('Direct contact picker is supported on mobile Chrome/Android browsers', 'error');
      return;
    }
    try {
      const results = await navigator.contacts.select(['name', 'tel', 'email'], {
        multiple: false,
      });
      if (!results || results.length === 0) return;
      const contact = results[0];
      if (contact.name?.[0]) {
        setValue('name', contact.name[0], { shouldValidate: true });
      }
      if (contact.tel?.[0]) {
        const cleanedPhone = contact.tel[0].replace(/[^\d+]/g, '');
        setValue('phone', cleanedPhone || contact.tel[0], { shouldValidate: true });
      }
      if (contact.email?.[0]) {
        setValue('email', contact.email[0], { shouldValidate: true });
      }
      showToast('Contact details filled');
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast('Could not access mobile contacts', 'error');
      }
    }
  };

  const submitClient = async (values, allowDuplicatePhone = false) => {
    setSubmitting(true);
    setApiError('');
    try {
      const res = await api.post('/api/clients', {
        ...values,
        allow_duplicate_phone: allowDuplicatePhone,
      });
      showToast(`Client ${res.data.name} (${res.data.client_code}) created`);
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
    <div className="max-w-2xl mx-auto space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            className="rounded-lg border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50 shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">
              Create Client
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Client ID and created date are generated automatically.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <span className="text-xs text-slate-500">
            Import directly from your phone contacts
          </span>
          <button
            type="button"
            onClick={handlePickFromContacts}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 min-h-[38px] text-xs font-semibold text-slate-800 hover:bg-slate-100 active:scale-[0.98] shrink-0"
          >
            <Contact className="h-4 w-4 text-blue-600" />
            <span>Pick Contact</span>
          </button>
        </div>

        {apiError && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Client Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              autoComplete="name"
              {...register('name')}
              placeholder="e.g. Rahul Kumar"
              className="w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Phone <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                autoComplete="tel"
                {...register('phone')}
                placeholder="e.g. 9876543210"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email (Optional)
              </label>
              <input
                type="email"
                autoComplete="email"
                {...register('email')}
                placeholder="e.g. rahul@example.com"
                className="w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Address (Optional)
            </label>
            <input
              type="text"
              autoComplete="street-address"
              {...register('address')}
              placeholder="Enter address"
              className="w-full min-h-[42px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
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
