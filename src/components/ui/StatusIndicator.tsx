import React from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  MessageSquareWarning,
  Send,
  XCircle,
} from 'lucide-react';
import { QuoteDisplayStatus } from '../../types/faro';

const STATUS_STYLES: Record<
  QuoteDisplayStatus,
  {
    text: string;
    bg: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  Borrador: {
    text: 'text-slate-600',
    bg: 'bg-slate-100/90',
    icon: FileEdit,
  },
  Enviado: {
    text: 'text-sky-700',
    bg: 'bg-sky-50',
    icon: Send,
  },
  Visto: {
    text: 'text-indigo-700',
    bg: 'bg-indigo-50',
    icon: Eye,
  },
  'Por vencer': {
    text: 'text-amber-800',
    bg: 'bg-amber-50',
    icon: Clock,
  },
  'Ajuste pedido': {
    text: 'text-amber-800',
    bg: 'bg-amber-50',
    icon: MessageSquareWarning,
  },
  Aprobado: {
    text: 'text-emerald-700',
    bg: 'bg-emerald-50',
    icon: CheckCircle2,
  },
  Vencido: {
    text: 'text-rose-700',
    bg: 'bg-rose-50',
    icon: Clock,
  },
  Rechazado: {
    text: 'text-rose-700',
    bg: 'bg-rose-50',
    icon: XCircle,
  },
};

interface StatusIndicatorProps {
  status: QuoteDisplayStatus;
  compact?: boolean;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ status, compact = false }) => {
  const cfg = STATUS_STYLES[status];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded font-medium whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${
        compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
      }`}
    >
      <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{status}</span>
    </span>
  );
};
