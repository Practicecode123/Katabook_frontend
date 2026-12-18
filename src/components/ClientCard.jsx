import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { formatINR } from '../utils/format';

export default function ClientCard({ client }) {
  const displayTitle = client.company || client.name;

  return (
    <Link
      to={`/clients/${client.client_code}`}
      className="group block rounded-xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs hover:border-slate-400 hover:shadow-md active:scale-[0.99] transition-all"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-slate-900 truncate group-hover:text-blue-700">
            {displayTitle}
          </h3>
          <p className="mt-0.5 text-xs font-mono text-slate-500 truncate">
            {client.client_code}
            {client.company ? ` · ${client.name}` : ` · ${client.phone}`}
          </p>
        </div>
        <div className="shrink-0">
          <StatusBadge status={client.status} />
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-slate-500">Total bill</p>
          <p className="text-sm font-semibold text-slate-900 mt-0.5">
            {formatINR(client.total_due)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Pending</p>
          <p
            className={`text-sm font-bold mt-0.5 ${
              Number(client.outstanding) > 0 ? 'text-orange-600' : 'text-emerald-600'
            }`}
          >
            {formatINR(client.outstanding)}
          </p>
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-slate-600 group-hover:text-blue-700">
        <span>{client.dues_count} bill(s)</span>
        <span className="inline-flex items-center gap-1">
          Open client profile{' '}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
