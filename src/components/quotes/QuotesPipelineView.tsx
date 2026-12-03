import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Columns3,
  Eye,
  MessageCircle,
  Plus,
  Search,
  Table2,
} from 'lucide-react';
import {
  formatDateShort,
  formatMoney,
  getCurrentVersion,
  getDaysUntilExpiry,
  getEffectiveStatus,
} from '../../lib/format';
import { useFaro } from '../../store/FaroContext';
import { Currency, QuoteDisplayStatus, QuoteStoredStatus } from '../../types/faro';
import { StatusIndicator } from '../ui/StatusIndicator';

interface QuotesPipelineViewProps {
  initialStatusFilter?: QuoteDisplayStatus | 'Todos';
  onOpenQuote: (quoteId: string) => void;
  onOpenFollowUp: (quoteId: string) => void;
  onNewQuote: () => void;
}

type SortKey = 'created_at' | 'code' | 'total' | 'expires_at';

const STATUS_FILTER_OPTIONS: Array<QuoteDisplayStatus | 'Todos'> = [
  'Todos',
  'Borrador',
  'Enviado',
  'Visto',
  'Por vencer',
  'Ajuste pedido',
  'Aprobado',
  'Vencido',
  'Rechazado',
];

const KANBAN_COLUMNS: Array<{
  id: QuoteStoredStatus;
  title: string;
  match: (effective: QuoteDisplayStatus) => boolean;
}> = [
  { id: 'Borrador', title: 'Borrador', match: (s) => s === 'Borrador' },
  { id: 'Enviado', title: 'Enviado', match: (s) => s === 'Enviado' },
  { id: 'Visto', title: 'Visto / Por vencer', match: (s) => s === 'Visto' || s === 'Por vencer' },
  { id: 'Ajuste pedido', title: 'Ajuste pedido', match: (s) => s === 'Ajuste pedido' },
  { id: 'Aprobado', title: 'Aprobado', match: (s) => s === 'Aprobado' },
  { id: 'Rechazado', title: 'Vencido / Rechazado', match: (s) => s === 'Vencido' || s === 'Rechazado' },
];

export const QuotesPipelineView: React.FC<QuotesPipelineViewProps> = ({
  initialStatusFilter = 'Todos',
  onOpenQuote,
  onOpenFollowUp,
  onNewQuote,
}) => {
  const { quotes, clients, events, updateQuoteStatus, pushToast } = useFaro();

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<QuoteDisplayStatus | 'Todos'>(
    initialStatusFilter
  );
  const [currencyFilter, setCurrencyFilter] = useState<Currency | 'Todas'>('Todas');
  const [sortKey, setSortKey] = useState<SortKey>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [dragQuoteId, setDragQuoteId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<QuoteStoredStatus | null>(null);

  const enrichedQuotes = useMemo(() => {
    const nowMs = Date.now();
    return quotes.map((quote) => {
      const client = clients.find((c) => c.id === quote.client_id);
      const version = getCurrentVersion(quote);
      const effectiveStatus = getEffectiveStatus(quote, nowMs);
      const viewsCount = events.filter(
        (e) => e.quote_id === quote.id && e.event_type === 'VIEWED'
      ).length;
      const daysLeft = getDaysUntilExpiry(quote.expires_at, nowMs);

      return {
        quote,
        client,
        version,
        effectiveStatus,
        viewsCount,
        daysLeft,
      };
    });
  }, [quotes, clients, events]);

  const filteredQuotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enrichedQuotes.filter((row) => {
      if (statusFilter !== 'Todos' && row.effectiveStatus !== statusFilter) return false;
      if (currencyFilter !== 'Todas' && row.quote.currency !== currencyFilter) return false;
      if (q) {
        const hay = `${row.quote.code} ${row.quote.title} ${row.client?.company_name ?? ''} ${
          row.client?.contact_name ?? ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'created_at') {
        cmp = new Date(a.quote.created_at).getTime() - new Date(b.quote.created_at).getTime();
      } else if (sortKey === 'code') {
        cmp = a.quote.code.localeCompare(b.quote.code);
      } else if (sortKey === 'total') {
        cmp = a.version.total_amount - b.version.total_amount;
      } else if (sortKey === 'expires_at') {
        cmp = new Date(a.quote.expires_at).getTime() - new Date(b.quote.expires_at).getTime();
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [enrichedQuotes, search, statusFilter, currencyFilter, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const handleDropOnColumn = (targetStatus: QuoteStoredStatus) => {
    if (!dragQuoteId) return;
    const target = quotes.find((q) => q.id === dragQuoteId);
    if (target && target.status !== targetStatus) {
      updateQuoteStatus(dragQuoteId, targetStatus);
      pushToast({
        title: `${target.code} movido a ${targetStatus}`,
        description: 'Estado actualizado manualmente desde el tablero.',
      });
    }
    setDragQuoteId(null);
    setDragOverCol(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">Presupuestos</h1>
          <p className="text-sm text-slate-600 mt-1">
            Seguimiento de aperturas, versiones y estados de cierre en tiempo real.
          </p>
        </div>

        {/* View Mode Switcher */}
        <div
          role="group"
          aria-label="Cambiar vista del pipeline"
          className="inline-flex items-center p-0.5 rounded-md bg-slate-200/70 border border-slate-200 self-start sm:self-auto"
        >
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'table'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Tabla</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'kanban'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            <Columns3 className="w-3.5 h-3.5" />
            <span>Tablero</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código (PR-048), cliente o título..."
            className="w-full h-9 pl-9 pr-3 rounded-md border border-slate-200 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as QuoteDisplayStatus | 'Todos')}
            className="h-9 px-3 rounded-md border border-slate-200 bg-white text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
          >
            {STATUS_FILTER_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st === 'Todos' ? 'Todos los estados' : st}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Filtrar por moneda"
            className="inline-flex items-center p-0.5 rounded-md bg-slate-100 border border-slate-200"
          >
            {(['Todas', 'USD', 'ARS'] as const).map((curr) => (
              <button
                key={curr}
                type="button"
                onClick={() => setCurrencyFilter(curr)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  currencyFilter === curr
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {curr}
              </button>
            ))}
          </div>

          {(search || statusFilter !== 'Todos' || currencyFilter !== 'Todas') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('Todos');
                setCurrencyFilter('Todas');
              }}
              className="text-xs font-medium text-[#1D4ED8] hover:text-blue-800 px-2 whitespace-nowrap"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filteredQuotes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
          <p className="text-sm font-semibold text-[#0F172A]">
            No encontramos presupuestos con los filtros aplicados
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Probá limpiar la búsqueda o creá una nueva propuesta interactiva.
          </p>
          <button
            type="button"
            onClick={onNewQuote}
            className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo presupuesto</span>
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* FR-09: High-Density Sortable DataTable */
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-5 pr-3 w-28">
                    <button
                      type="button"
                      onClick={() => toggleSort('code')}
                      className="inline-flex items-center gap-1 hover:text-[#0F172A]"
                    >
                      <span>Código</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3">Cliente y propuesta</th>
                  <th className="py-3 px-3 w-36">Estado</th>
                  <th className="py-3 px-3 text-right w-36">
                    <button
                      type="button"
                      onClick={() => toggleSort('total')}
                      className="inline-flex items-center gap-1 hover:text-[#0F172A] ml-auto"
                    >
                      <span>Monto</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right w-24">Lecturas</th>
                  <th className="py-3 px-3 text-right w-32">
                    <button
                      type="button"
                      onClick={() => toggleSort('expires_at')}
                      className="inline-flex items-center gap-1 hover:text-[#0F172A] ml-auto"
                    >
                      <span>Vencimiento</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 pl-3 pr-5 text-right w-28">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredQuotes.map(({ quote, client, version, effectiveStatus, viewsCount }) => (
                  <tr
                    key={quote.id}
                    onClick={() => onOpenQuote(quote.id)}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 pl-5 pr-3 align-middle">
                      <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                        {quote.code}
                      </span>
                      {quote.versions.length > 1 && (
                        <span className="ml-1.5 font-mono text-[11px] text-slate-400">
                          v{version.version_number}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 align-middle max-w-xs">
                      <p className="text-sm font-medium text-[#0F172A] truncate group-hover:text-[#1D4ED8] transition-colors">
                        {quote.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {client?.company_name ?? 'Sin cliente'} · {client?.contact_name}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 align-middle">
                      <StatusIndicator status={effectiveStatus} />
                    </td>
                    <td className="py-3.5 px-3 text-right align-middle font-mono text-xs font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {formatMoney(version.total_amount, quote.currency)}
                    </td>
                    <td className="py-3.5 px-3 text-right align-middle font-mono text-xs text-slate-600 tabular-nums">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <Eye className="w-3.5 h-3.5 text-slate-400" />
                        {viewsCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right align-middle font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateShort(quote.expires_at)}
                    </td>
                    <td
                      className="py-3.5 pl-3 pr-5 text-right align-middle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenFollowUp(quote.id)}
                        disabled={effectiveStatus === 'Borrador'}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap"
                        title="Enviar seguimiento en 1 clic"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Seguir</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* FR-09: Drag & Drop Kanban Board */
        <div className="overflow-x-auto pb-2">
          <p className="text-xs text-slate-500 mb-3">
            Arrastrá cualquier tarjeta entre columnas para actualizar su estado manualmente, o hacé
            clic para abrir su tracking completo.
          </p>
          <div className="grid grid-cols-6 gap-4 min-w-[1140px] items-start">
            {KANBAN_COLUMNS.map((col) => {
              const colItems = filteredQuotes.filter((r) => col.match(r.effectiveStatus));
              const isOver = dragOverCol === col.id;
              return (
                <div
                  key={col.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverCol(col.id);
                  }}
                  onDragLeave={() => setDragOverCol(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnColumn(col.id);
                  }}
                  className={`rounded-lg border p-3 min-h-[420px] transition-colors ${
                    isOver
                      ? 'bg-blue-50/70 border-[#1D4ED8]'
                      : 'bg-slate-100/70 border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-200/80">
                    <h2 className="text-xs font-semibold text-[#0F172A] truncate">{col.title}</h2>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {colItems.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {colItems.map(({ quote, client, version, effectiveStatus, viewsCount }) => (
                      <div
                        key={quote.id}
                        draggable
                        onDragStart={() => setDragQuoteId(quote.id)}
                        onDragEnd={() => {
                          setDragQuoteId(null);
                          setDragOverCol(null);
                        }}
                        onClick={() => onOpenQuote(quote.id)}
                        className="bg-white border border-slate-200 rounded-md p-3 cursor-grab active:cursor-grabbing hover:border-slate-300 transition-colors space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="font-mono font-semibold text-[#0F172A]">
                            {quote.code}
                            {quote.versions.length > 1 ? ` · v${version.version_number}` : ''}
                          </span>
                          <span className="font-mono tabular-nums inline-flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {viewsCount}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#0F172A] leading-snug line-clamp-2">
                          {quote.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {client?.company_name}
                        </p>
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                            {formatMoney(version.total_amount, quote.currency)}
                          </span>
                          {effectiveStatus === 'Por vencer' && (
                            <span className="text-[11px] font-medium text-amber-700">
                              Por vencer
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
