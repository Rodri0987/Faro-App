import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  Clock,
  Eye,
  FilePlus2,
  MessageSquareWarning,
  Send,
  X,
} from 'lucide-react';
import {
  computeSmartAlerts,
  formatMoney,
  formatMoneyCompact,
  formatRelativeTime,
  getCurrentVersion,
  getDaysUntilExpiry,
  getEffectiveStatus,
  isNegotiatingStatus,
} from '../../lib/format';
import { useFaro } from '../../store/FaroContext';
import { Currency, QuoteDisplayStatus, TrackingEventType } from '../../types/faro';

interface DashboardViewProps {
  onOpenQuote: (quoteId: string) => void;
  onOpenFollowUp: (quoteId: string) => void;
  onGoToPipelineWithFilter: (status?: QuoteDisplayStatus) => void;
  onNewQuote: () => void;
}

const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const EVENT_COPY: Record<
  TrackingEventType,
  { label: string; icon: React.ComponentType<{ className?: string }>; tone: string }
> = {
  SENT: { label: 'Enviado', icon: Send, tone: 'text-sky-700' },
  VIEWED: { label: 'Lectura del cliente', icon: Eye, tone: 'text-indigo-700' },
  ADJUSTMENT_REQUESTED: {
    label: 'Solicitó ajuste',
    icon: MessageSquareWarning,
    tone: 'text-amber-700',
  },
  APPROVED: { label: 'Aprobado', icon: CheckCircle2, tone: 'text-emerald-700' },
  VERSION_CREATED: { label: 'Nueva versión', icon: FilePlus2, tone: 'text-slate-700' },
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenQuote,
  onOpenFollowUp,
  onGoToPipelineWithFilter,
  onNewQuote,
}) => {
  const { workspace, quotes, clients, events, dismissedAlertIds, dismissAlert } = useFaro();
  const [currency, setCurrency] = useState<Currency>(workspace.default_currency);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const now = new Date();
  const nowMs = now.getTime();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const prevMonthDate = new Date(currentYear, currentMonth - 1, 1);
  const prevMonth = prevMonthDate.getMonth();
  const prevYear = prevMonthDate.getFullYear();

  const alerts = useMemo(
    () => computeSmartAlerts(quotes, clients, events, dismissedAlertIds, nowMs),
    [quotes, clients, events, dismissedAlertIds, nowMs]
  );

  // FR-01: KPIs strictly separated by selected currency
  const kpis = useMemo(() => {
    const currencyQuotes = quotes.filter((q) => q.currency === currency);
    const otherCurrency: Currency = currency === 'USD' ? 'ARS' : 'USD';
    const otherNegotiating = quotes
      .filter((q) => q.currency === otherCurrency && isNegotiatingStatus(getEffectiveStatus(q, nowMs)))
      .reduce((sum, q) => sum + getCurrentVersion(q).total_amount, 0);

    const negotiatingQuotes = currencyQuotes.filter((q) =>
      isNegotiatingStatus(getEffectiveStatus(q, nowMs))
    );
    const negotiatingTotal = negotiatingQuotes.reduce(
      (sum, q) => sum + getCurrentVersion(q).total_amount,
      0
    );

    const approvedThisMonth = currencyQuotes
      .filter((q) => {
        if (getEffectiveStatus(q, nowMs) !== 'Aprobado') return false;
        const d = new Date(q.approved_at || q.created_at);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .reduce((sum, q) => sum + getCurrentVersion(q).total_amount, 0);

    const approvedPrevMonth = currencyQuotes
      .filter((q) => {
        if (getEffectiveStatus(q, nowMs) !== 'Aprobado') return false;
        const d = new Date(q.approved_at || q.created_at);
        return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
      })
      .reduce((sum, q) => sum + getCurrentVersion(q).total_amount, 0);

    let approvedDeltaPct: number | null = null;
    if (approvedPrevMonth > 0) {
      approvedDeltaPct = Math.round(
        ((approvedThisMonth - approvedPrevMonth) / approvedPrevMonth) * 100
      );
    } else if (approvedThisMonth > 0) {
      approvedDeltaPct = 100;
    }

    // Close rate: last 90 days across all sent/closed quotes in selected currency (or overall if empty)
    const ninetyDaysAgo = nowMs - 90 * 24 * 60 * 60 * 1000;
    const recentSent = currencyQuotes.filter((q) => {
      const st = getEffectiveStatus(q, nowMs);
      return st !== 'Borrador' && new Date(q.created_at).getTime() >= ninetyDaysAgo;
    });
    const recentApproved = recentSent.filter((q) => getEffectiveStatus(q, nowMs) === 'Aprobado');
    const closeRate =
      recentSent.length > 0 ? Math.round((recentApproved.length / recentSent.length) * 100) : 0;

    // Expiring soon (next 3 days) across all currencies so issuer doesn't miss urgent renewals
    const expiringQuotes = quotes.filter((q) => {
      const st = getEffectiveStatus(q, nowMs);
      const days = getDaysUntilExpiry(q.expires_at, nowMs);
      return st === 'Por vencer' || (isNegotiatingStatus(st) && days >= 0 && days <= 3);
    });

    return {
      negotiatingTotal,
      negotiatingCount: negotiatingQuotes.length,
      otherCurrency,
      otherNegotiating,
      approvedThisMonth,
      approvedDeltaPct,
      closeRate,
      recentApprovedCount: recentApproved.length,
      recentSentCount: recentSent.length,
      expiringCount: expiringQuotes.length,
    };
  }, [quotes, currency, nowMs, currentMonth, currentYear, prevMonth, prevYear]);

  // FR-03: 6-month bar chart data (Presupuestado vs. Aprobado)
  const chartData = useMemo(() => {
    const months: Array<{
      key: string;
      label: string;
      year: number;
      month: number;
      quoted: number;
      approved: number;
    }> = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: MONTH_LABELS[d.getMonth()],
        year: d.getFullYear(),
        month: d.getMonth(),
        quoted: 0,
        approved: 0,
      });
    }

    for (const q of quotes) {
      if (q.currency !== currency) continue;
      const st = getEffectiveStatus(q, nowMs);
      if (st === 'Borrador') continue;

      const ver = getCurrentVersion(q);
      const created = new Date(q.created_at);
      const createdBucket = months.find(
        (m) => m.year === created.getFullYear() && m.month === created.getMonth()
      );
      if (createdBucket) {
        createdBucket.quoted += ver.total_amount;
      }

      if (st === 'Aprobado') {
        const approvedDate = new Date(q.approved_at || q.created_at);
        const approvedBucket = months.find(
          (m) => m.year === approvedDate.getFullYear() && m.month === approvedDate.getMonth()
        );
        if (approvedBucket) {
          approvedBucket.approved += ver.total_amount;
        }
      }
    }

    const maxVal = Math.max(
      ...months.map((m) => Math.max(m.quoted, m.approved)),
      currency === 'USD' ? 2000 : 1_000_000
    );

    return { months, maxVal };
  }, [quotes, currency, currentYear, currentMonth, nowMs]);

  // Last 10 tracking events
  const recentFeed = useMemo(() => {
    return [...events]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 10)
      .map((ev) => {
        const quote = quotes.find((q) => q.id === ev.quote_id);
        const client = quote ? clients.find((c) => c.id === quote.client_id) : undefined;
        return { event: ev, quote, client };
      })
      .filter((item) => item.quote);
  }, [events, quotes, clients]);

  const activeAlert = alerts[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Header & Currency Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            Visibilidad comercial
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Resumen de presupuestos activos, aperturas recientes y cierres del mes.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <span className="text-xs text-slate-500">Moneda de métricas</span>
          <div
            role="group"
            aria-label="Seleccionar moneda del tablero"
            className="inline-flex items-center p-0.5 rounded-md bg-slate-200/70 border border-slate-200"
          >
            {(['USD', 'ARS'] as Currency[]).map((curr) => (
              <button
                key={curr}
                type="button"
                onClick={() => setCurrency(curr)}
                className={`px-3 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap ${
                  currency === curr
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {curr}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* FR-02: Smart Action Alert Banner */}
      {activeAlert && (
        <section
          aria-label="Acción sugerida"
          className="bg-white border border-slate-200 rounded-lg p-4 sm:px-5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-9 h-9 rounded-md bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0 mt-0.5">
              <BellRing className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                <span className="font-medium text-[#1D4ED8]">Acción sugerida</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{activeAlert.quoteCode}</span>
                {alerts.length > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>+{alerts.length - 1} alerta más</span>
                  </>
                )}
              </div>
              <p className="text-sm font-semibold text-[#0F172A] mt-0.5 leading-snug">
                {activeAlert.message}
              </p>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{activeAlert.detail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
            <button
              type="button"
              onClick={() => dismissAlert(activeAlert.id)}
              className="inline-flex items-center gap-1 h-9 px-3 rounded-md text-xs font-medium text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>Descartar</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenFollowUp(activeAlert.quoteId)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              <span>Enviar seguimiento</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* FR-01: 4 Monthly KPIs Strip */}
      <section
        aria-label="Indicadores mensuales"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden"
      >
        {/* KPI 1: Total en negociación */}
        <div className="p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">Total en negociación</span>
          <div className="text-2xl font-semibold tracking-tight text-[#0F172A] font-mono tabular-nums">
            {formatMoney(kpis.negotiatingTotal, currency)}
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            {kpis.negotiatingCount}{' '}
            {kpis.negotiatingCount === 1 ? 'propuesta activa' : 'propuestas activas'}
            {kpis.otherNegotiating > 0 && (
              <>
                {' '}
                · También {formatMoney(kpis.otherNegotiating, kpis.otherCurrency)}
              </>
            )}
          </p>
        </div>

        {/* KPI 2: Aprobado este mes */}
        <div className="p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">Aprobado este mes</span>
          <div className="text-2xl font-semibold tracking-tight text-[#0F172A] font-mono tabular-nums">
            {formatMoney(kpis.approvedThisMonth, currency)}
          </div>
          <p className="text-xs text-slate-500">
            {kpis.approvedDeltaPct !== null ? (
              <span
                className={
                  kpis.approvedDeltaPct >= 0
                    ? 'text-emerald-700 font-medium tabular-nums'
                    : 'text-rose-700 font-medium tabular-nums'
                }
              >
                {kpis.approvedDeltaPct >= 0 ? `+${kpis.approvedDeltaPct}%` : `${kpis.approvedDeltaPct}%`}
              </span>
            ) : (
              <span className="text-slate-500">Sin base previa</span>
            )}{' '}
            vs. mes anterior
          </p>
        </div>

        {/* KPI 3: Tasa de cierre */}
        <div className="p-5 flex flex-col justify-between gap-2 border-t sm:border-t xl:border-t-0 border-slate-200">
          <span className="text-xs font-medium text-slate-500">Tasa de cierre (90 días)</span>
          <div className="text-2xl font-semibold tracking-tight text-[#0F172A] font-mono tabular-nums">
            {kpis.closeRate}%
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            {kpis.recentApprovedCount} aprobados de {kpis.recentSentCount} enviados ({currency})
          </p>
        </div>

        {/* KPI 4: Presupuestos por vencer */}
        <div className="p-5 flex flex-col justify-between gap-2 border-t sm:border-t xl:border-t-0 border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Por vencer (próximos 3 días)</span>
            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          </div>
          <div className="text-2xl font-semibold tracking-tight text-[#0F172A] font-mono tabular-nums">
            {kpis.expiringCount}
          </div>
          <button
            type="button"
            onClick={() => onGoToPipelineWithFilter('Por vencer')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-blue-800 w-fit"
          >
            <span>Revisar en pipeline</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* FR-03: Evolution Chart + Chronological Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Comparative Bar Chart (8 cols) */}
        <section className="xl:col-span-8 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Evolución comercial ({currency})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Presupuestado vs. Aprobado en los últimos 6 meses
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-300" />
                Presupuestado
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1D4ED8]" />
                Aprobado
              </span>
            </div>
          </div>

          <div className="flex-1 pt-6 relative min-h-[260px] flex flex-col justify-end">
            {quotes.filter((q) => q.currency === currency).length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-sm text-slate-600">
                  Aún no hay presupuestos emitidos en {currency}.
                </p>
                <button
                  type="button"
                  onClick={onNewQuote}
                  className="mt-3 px-4 py-2 text-xs font-medium rounded-md bg-[#0F172A] text-white hover:bg-slate-800"
                >
                  Crear primer presupuesto
                </button>
              </div>
            ) : (
              <div className="w-full">
                {/* Interactive Hover Summary Bar */}
                <div className="h-6 mb-2 flex items-center justify-end text-xs text-slate-600 font-mono tabular-nums">
                  {hoveredMonthIdx !== null ? (
                    <span>
                      {chartData.months[hoveredMonthIdx].label}{' '}
                      {chartData.months[hoveredMonthIdx].year} · Presupuestado{' '}
                      <strong className="text-[#0F172A]">
                        {formatMoney(chartData.months[hoveredMonthIdx].quoted, currency)}
                      </strong>{' '}
                      · Aprobado{' '}
                      <strong className="text-[#1D4ED8]">
                        {formatMoney(chartData.months[hoveredMonthIdx].approved, currency)}
                      </strong>
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      Pasá el cursor sobre un mes para ver el detalle exacto
                    </span>
                  )}
                </div>

                {/* SVG Comparative Chart */}
                <svg
                  viewBox="0 0 640 230"
                  className="w-full h-[230px] overflow-visible"
                  role="img"
                  aria-label="Gráfico comparativo de montos presupuestados vs aprobados en los últimos 6 meses"
                >
                  {/* Horizontal Gridlines & Y Labels */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = 190 - ratio * 165;
                    const val = chartData.maxVal * ratio;
                    return (
                      <g key={ratio}>
                        <line
                          x1="58"
                          x2="628"
                          y1={y}
                          y2={y}
                          stroke={ratio === 0 ? '#CBD5E1' : '#F1F5F9'}
                          strokeWidth="1"
                        />
                        <text
                          x="50"
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-mono tabular-nums"
                        >
                          {formatMoneyCompact(val, currency)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars per month */}
                  {chartData.months.map((m, idx) => {
                    const slotWidth = 570 / 6;
                    const groupX = 58 + idx * slotWidth;
                    const centerX = groupX + slotWidth / 2;
                    const barW = 22;
                    const gap = 6;
                    const quotedH = Math.max(
                      m.quoted > 0 ? 4 : 0,
                      (m.quoted / chartData.maxVal) * 165
                    );
                    const approvedH = Math.max(
                      m.approved > 0 ? 4 : 0,
                      (m.approved / chartData.maxVal) * 165
                    );
                    const isHovered = hoveredMonthIdx === idx;

                    return (
                      <g
                        key={m.key}
                        onMouseEnter={() => setHoveredMonthIdx(idx)}
                        onMouseLeave={() => setHoveredMonthIdx(null)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={groupX + 4}
                          y="18"
                          width={slotWidth - 8}
                          height="172"
                          rx="4"
                          fill={isHovered ? '#F8FAFC' : 'transparent'}
                        />
                        {/* Quoted bar */}
                        <rect
                          x={centerX - barW - gap / 2}
                          y={190 - quotedH}
                          width={barW}
                          height={quotedH}
                          rx="3"
                          fill={isHovered ? '#94A3B8' : '#CBD5E1'}
                          className="transition-colors duration-150"
                        />
                        {/* Approved bar */}
                        <rect
                          x={centerX + gap / 2}
                          y={190 - approvedH}
                          width={barW}
                          height={approvedH}
                          rx="3"
                          fill={isHovered ? '#1E40AF' : '#1D4ED8'}
                          className="transition-colors duration-150"
                        />
                        {/* Month X-axis label */}
                        <text
                          x={centerX}
                          y="212"
                          textAnchor="middle"
                          className={`text-[11px] font-medium ${
                            isHovered ? 'fill-[#0F172A]' : 'fill-slate-500'
                          }`}
                        >
                          {m.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </div>
        </section>

        {/* Recent Activity Feed (4 cols) */}
        <section className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Actividad reciente</h2>
              <p className="text-xs text-slate-500 mt-0.5">Últimos 10 eventos de clientes</p>
            </div>
            <button
              type="button"
              onClick={() => onGoToPipelineWithFilter(undefined)}
              className="text-xs font-medium text-[#1D4ED8] hover:text-blue-800 whitespace-nowrap"
            >
              Ver todo
            </button>
          </div>

          <div className="divide-y divide-slate-100 mt-1 flex-1 overflow-y-auto max-h-[340px]">
            {recentFeed.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Todavía no se registraron eventos de seguimiento.
              </div>
            ) : (
              recentFeed.map(({ event, quote, client }) => {
                if (!quote) return null;
                const cfg = EVENT_COPY[event.event_type];
                const Icon = cfg.icon;
                return (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => onOpenQuote(quote.id)}
                    className="w-full py-3 text-left hover:bg-slate-50 -mx-2 px-2 rounded transition-colors flex items-start gap-3"
                  >
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${cfg.tone}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0F172A] truncate">
                          {client?.company_name ?? 'Cliente'}
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                          {formatRelativeTime(event.created_at, nowMs)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 truncate">
                        <span className="font-mono text-slate-700">{quote.code}</span> · {cfg.label}
                        {event.metadata.device ? ` · ${event.metadata.device}` : ''}
                        {event.metadata.city ? ` (${event.metadata.city})` : ''}
                        {event.metadata.version_number && event.event_type === 'VERSION_CREATED'
                          ? ` v${event.metadata.version_number}`
                          : ''}
                      </p>
                      {event.metadata.comment_text && (
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2 italic">
                          “{event.metadata.comment_text}”
                        </p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
