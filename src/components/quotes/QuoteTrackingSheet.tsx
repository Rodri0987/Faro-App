import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileEdit,
  FilePlus2,
  GitBranch,
  MessageCircle,
  MessageSquareWarning,
  Monitor,
  Send,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import {
  buildPublicUrl,
  formatDateShort,
  formatDateTime,
  formatMoney,
  getCurrentVersion,
  getEffectiveStatus,
} from '../../lib/format';
import { useFaro } from '../../store/FaroContext';
import { Quote, TrackingEventType } from '../../types/faro';
import { StatusIndicator } from '../ui/StatusIndicator';

interface QuoteTrackingSheetProps {
  quoteId: string | null;
  onClose: () => void;
  onOpenFollowUp: (quoteId: string) => void;
  onEditDraft: (quote: Quote) => void;
  onCreateNewVersion: (quote: Quote) => void;
  onOpenPublicView: (slug: string, mode: 'issuer' | 'client') => void;
}

const TIMELINE_META: Record<
  TrackingEventType,
  { title: string; icon: React.ComponentType<{ className?: string }>; tone: string }
> = {
  SENT: { title: 'Link público generado', icon: Send, tone: 'text-sky-700 bg-sky-50' },
  VIEWED: { title: 'Apertura del cliente', icon: Eye, tone: 'text-indigo-700 bg-indigo-50' },
  ADJUSTMENT_REQUESTED: {
    title: 'Solicitud de ajuste',
    icon: MessageSquareWarning,
    tone: 'text-amber-700 bg-amber-50',
  },
  APPROVED: {
    title: 'Presupuesto aprobado',
    icon: CheckCircle2,
    tone: 'text-emerald-700 bg-emerald-50',
  },
  VERSION_CREATED: {
    title: 'Nueva versión publicada',
    icon: FilePlus2,
    tone: 'text-slate-700 bg-slate-100',
  },
};

export const QuoteTrackingSheet: React.FC<QuoteTrackingSheetProps> = ({
  quoteId,
  onClose,
  onOpenFollowUp,
  onEditDraft,
  onCreateNewVersion,
  onOpenPublicView,
}) => {
  const { quotes, clients, events, updateQuoteStatus, pushToast } = useFaro();
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const quote = quotes.find((q) => q.id === quoteId) ?? null;
  const client = quote ? clients.find((c) => c.id === quote.client_id) ?? null : null;

  useEffect(() => {
    if (quote) {
      setSelectedVersionId(quote.current_version_id);
    }
  }, [quote?.id, quote?.current_version_id]);

  if (!quote) return null;

  const effectiveStatus = getEffectiveStatus(quote);
  const currentVersion = getCurrentVersion(quote);
  const displayedVersion =
    quote.versions.find((v) => v.id === selectedVersionId) ?? currentVersion;
  const isViewingHistorical = displayedVersion.id !== currentVersion.id;

  const quoteEvents = events
    .filter((e) => e.quote_id === quote.id)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const viewEvents = quoteEvents.filter((e) => e.event_type === 'VIEWED');
  const publicUrl = buildPublicUrl(quote.public_slug);

  const canCreateNewVersion =
    effectiveStatus !== 'Borrador' && effectiveStatus !== 'Aprobado';

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
    } catch {
      // Optional fallback
    }
    setCopiedLink(true);
    pushToast({
      title: 'Link público copiado',
      description: publicUrl,
      tone: 'success',
    });
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Detalle y tracking de ${quote.code}`}
        className="relative z-10 w-full max-w-xl bg-white border-l border-slate-200 h-full flex flex-col shadow-2xl"
      >
        {/* Top Sheet Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono text-xs font-semibold text-[#0F172A]">{quote.code}</span>
              <StatusIndicator status={effectiveStatus} />
              <span className="text-xs text-slate-400 font-mono">
                v{currentVersion.version_number}
              </span>
            </div>
            <h2 className="text-base font-semibold text-[#0F172A] mt-1.5 leading-snug">
              {quote.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {client?.company_name} · {client?.contact_name} · Vence{' '}
              {formatDateShort(quote.expires_at)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="p-1.5 text-slate-400 hover:text-[#0F172A] rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Public Link & Actions */}
          <section className="space-y-3">
            {effectiveStatus !== 'Borrador' && (
              <div className="p-3 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-500">
                    Link público único (sin login para el cliente)
                  </p>
                  <p className="text-xs font-mono text-[#0F172A] truncate mt-0.5">{publicUrl}</p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] shrink-0 whitespace-nowrap"
                >
                  {copiedLink ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedLink ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {effectiveStatus === 'Borrador' ? (
                <button
                  type="button"
                  onClick={() => onEditDraft(quote)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium whitespace-nowrap"
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  <span>Continuar editando borrador</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenFollowUp(quote.id)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-medium whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Enviar seguimiento</span>
                  </button>

                  {canCreateNewVersion && (
                    <button
                      type="button"
                      onClick={() => onCreateNewVersion(quote)}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] whitespace-nowrap"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>Crear nueva versión (v{currentVersion.version_number + 1})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenPublicView(quote.public_slug, 'issuer')}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Previsualizar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenPublicView(quote.public_slug, 'client')}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-indigo-700 whitespace-nowrap"
                    title="Abre el link como cliente final para probar tracking, aprobación o ajuste"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Probar como cliente</span>
                  </button>
                </>
              )}
            </div>
          </section>

          {/* Summary Metrics Strip */}
          <section className="grid grid-cols-3 border border-slate-200 rounded-md divide-x divide-slate-200">
            <div className="p-3">
              <span className="text-[11px] text-slate-500 block">Monto vigente</span>
              <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                {formatMoney(displayedVersion.total_amount, quote.currency)}
              </span>
            </div>
            <div className="p-3">
              <span className="text-[11px] text-slate-500 block">Lecturas cliente</span>
              <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                {viewEvents.length}
              </span>
            </div>
            <div className="p-3">
              <span className="text-[11px] text-slate-500 block">Versiones</span>
              <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums mt-0.5 block">
                {quote.versions.length}
              </span>
            </div>
          </section>

          {/* Version History Selector & Itemized Breakdown */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#0F172A]">Detalle de versión</h3>
              {quote.versions.length > 1 && (
                <div className="inline-flex items-center p-0.5 rounded bg-slate-100 border border-slate-200">
                  {quote.versions.map((ver) => (
                    <button
                      key={ver.id}
                      type="button"
                      onClick={() => setSelectedVersionId(ver.id)}
                      className={`px-2 py-0.5 text-[11px] font-mono font-medium rounded transition-colors ${
                        displayedVersion.id === ver.id
                          ? 'bg-white text-[#0F172A] shadow-xs'
                          : 'text-slate-500 hover:text-[#0F172A]'
                      }`}
                    >
                      v{ver.version_number}
                      {ver.id === currentVersion.id ? ' (actual)' : ''}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {isViewingHistorical && (
              <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                Estás consultando el historial de solo lectura de la versión{' '}
                <strong className="font-mono">v{displayedVersion.version_number}</strong> (creada el{' '}
                {formatDateShort(displayedVersion.created_at)}).
              </p>
            )}

            <div className="border border-slate-200 rounded-md divide-y divide-slate-100">
              {displayedVersion.items.map((item) => (
                <div key={item.id} className="px-3.5 py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#0F172A]">{item.title}</p>
                    {item.description && (
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <span className="font-mono text-xs font-medium text-[#0F172A] tabular-nums shrink-0">
                    {formatMoney(item.qty * item.unit_price, quote.currency)}
                  </span>
                </div>
              ))}
              {displayedVersion.discount_amount > 0 && (
                <div className="px-3.5 py-2 flex items-center justify-between text-xs text-emerald-700 bg-slate-50/50">
                  <span>Descuento aplicado</span>
                  <span className="font-mono tabular-nums">
                    -{formatMoney(displayedVersion.discount_amount, quote.currency)}
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Tracking Timeline */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-[#0F172A]">
              Línea de tiempo y lecturas ({quoteEvents.length})
            </h3>

            {quoteEvents.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-md">
                Aún no hay eventos registrados. Generá el link para comenzar el tracking automático.
              </p>
            ) : (
              <ol className="space-y-3">
                {quoteEvents.map((ev) => {
                  const cfg = TIMELINE_META[ev.event_type];
                  const Icon = cfg.icon;
                  return (
                    <li key={ev.id} className="flex items-start gap-3">
                      <span
                        className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${cfg.tone}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0 flex-1 border-b border-slate-100 pb-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0F172A]">
                            {cfg.title}
                            {ev.metadata.version_number ? ` · v${ev.metadata.version_number}` : ''}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                            {formatDateTime(ev.created_at)}
                          </span>
                        </div>

                        {(ev.metadata.device || ev.metadata.city) && (
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1">
                            {ev.metadata.device === 'Mobile' ? (
                              <Smartphone className="w-3 h-3" />
                            ) : (
                              <Monitor className="w-3 h-3" />
                            )}
                            <span>{ev.metadata.device ?? 'Desktop'}</span>
                            {ev.metadata.city && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{ev.metadata.city}</span>
                              </>
                            )}
                          </div>
                        )}

                        {ev.metadata.approved_by_name && (
                          <p className="text-xs text-emerald-800 mt-1">
                            Confirmado por <strong>{ev.metadata.approved_by_name}</strong>
                          </p>
                        )}

                        {ev.metadata.comment_text && (
                          <div className="mt-2 p-3 rounded-md bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 leading-relaxed">
                            “{ev.metadata.comment_text}”
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        {/* Bottom Manual Status Controls */}
        {effectiveStatus !== 'Borrador' &&
          effectiveStatus !== 'Aprobado' &&
          effectiveStatus !== 'Rechazado' && (
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-slate-500">Cierre manual</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateQuoteStatus(quote.id, 'Rechazado');
                    pushToast({
                      title: `${quote.code} marcado como rechazado`,
                    });
                  }}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs font-medium text-slate-600 transition-colors"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Rechazado</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateQuoteStatus(quote.id, 'Aprobado');
                    pushToast({
                      title: `${quote.code} marcado como aprobado`,
                      tone: 'success',
                    });
                  }}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-medium text-emerald-800 transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Marcar aprobado</span>
                </button>
              </div>
            </div>
          )}
      </aside>
    </div>
  );
};
