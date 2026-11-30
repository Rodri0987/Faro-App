import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  MessageSquarePlus,
  Monitor,
  RefreshCw,
  Smartphone,
  X,
} from 'lucide-react';
import {
  formatDateShort,
  formatMoney,
  getCurrentVersion,
  getEffectiveStatus,
} from '../../lib/format';
import { useFaro } from '../../store/FaroContext';
import { DeviceType } from '../../types/faro';
import { QuoteDocumentPreview } from '../quotes/QuoteDocumentPreview';

interface PublicQuoteViewProps {
  slug: string;
  initialMode: 'issuer' | 'client';
  isStandaloneRoute: boolean;
  onExitToDashboard: () => void;
}

const SIMULATED_CITIES = ['Buenos Aires', 'Córdoba', 'Rosario', 'Mendoza', 'Montevideo'];

export const PublicQuoteView: React.FC<PublicQuoteViewProps> = ({
  slug,
  initialMode,
  isStandaloneRoute,
  onExitToDashboard,
}) => {
  const {
    workspace,
    quotes,
    clients,
    recordClientView,
    submitClientApproval,
    submitClientAdjustment,
    pushToast,
  } = useFaro();

  const [viewerMode, setViewerMode] = useState<'issuer' | 'client'>(initialMode);
  const [simulatedDevice, setSimulatedDevice] = useState<DeviceType>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'Mobile' : 'Desktop'
  );
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [approverName, setApproverName] = useState('');
  const [adjustmentComment, setAdjustmentComment] = useState('');
  const [actionSubmitted, setActionSubmitted] = useState<'approved' | 'adjusted' | null>(null);

  const hasRecordedInitialView = useRef(false);

  const quote = quotes.find((q) => q.public_slug === slug) ?? null;
  const client = quote ? clients.find((c) => c.id === quote.client_id) ?? null : null;

  // FR-08 Security/Privacy: Inject noindex, nofollow meta tag when viewing a public proposal
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const prevContent = meta?.content ?? null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex, nofollow';

    return () => {
      if (meta) {
        if (prevContent) {
          meta.content = prevContent;
        } else {
          meta.remove();
        }
      }
    };
  }, []);

  // FR-07 Critical Rule: Record VIEWED event ONLY when viewerMode === 'client' (exclude issuer self-views!)
  useEffect(() => {
    if (!quote) return;
    if (viewerMode === 'client' && !hasRecordedInitialView.current) {
      hasRecordedInitialView.current = true;
      const city = SIMULATED_CITIES[Math.floor(Math.random() * SIMULATED_CITIES.length)];
      recordClientView(quote.id, simulatedDevice, city);
      pushToast({
        title: `Lectura registrada en ${quote.code}`,
        description: `Dispositivo: ${simulatedDevice} · Ciudad: ${city}`,
      });
    }
  }, [quote?.id, viewerMode, simulatedDevice, recordClientView, pushToast]);

  if (!quote) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-lg p-8 max-w-md w-full text-center space-y-3">
          <h1 className="text-lg font-semibold text-[#0F172A]">Presupuesto no encontrado</h1>
          <p className="text-sm text-slate-600">
            El link que intentás abrir no corresponde a ningún presupuesto vigente.
          </p>
          <button
            type="button"
            onClick={onExitToDashboard}
            className="mt-2 inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#0F172A] text-white text-xs font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ir al panel de Faro</span>
          </button>
        </div>
      </div>
    );
  }

  const version = getCurrentVersion(quote);
  const effectiveStatus = getEffectiveStatus(quote);
  const isApproved = effectiveStatus === 'Aprobado';
  const isExpired = effectiveStatus === 'Vencido';

  const handleSwitchToClientSimulation = () => {
    hasRecordedInitialView.current = false;
    setViewerMode('client');
  };

  const handleSimulateAnotherView = () => {
    const city = SIMULATED_CITIES[Math.floor(Math.random() * SIMULATED_CITIES.length)];
    recordClientView(quote.id, simulatedDevice, city);
    pushToast({
      title: `Nueva apertura registrada (${quote.code})`,
      description: `Simulada desde ${simulatedDevice} (${city}).`,
      tone: 'success',
    });
  };

  const handleConfirmApproval = (e: React.FormEvent) => {
    e.preventDefault();
    if (!approverName.trim()) return;
    submitClientApproval(quote.id, approverName, simulatedDevice, 'Buenos Aires');
    setApproveModalOpen(false);
    setActionSubmitted('approved');
    pushToast({
      title: 'Presupuesto aprobado',
      description: `${workspace.business_name} recibió la confirmación. Ya podés descargar tu copia en PDF.`,
      tone: 'success',
    });
  };

  const handleConfirmAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustmentComment.trim()) return;
    submitClientAdjustment(quote.id, adjustmentComment, simulatedDevice, 'Buenos Aires');
    setAdjustModalOpen(false);
    setAdjustmentComment('');
    setActionSubmitted('adjusted');
    pushToast({
      title: 'Pedido de ajuste enviado',
      description: `Notificamos a ${workspace.name} con tus comentarios.`,
      tone: 'success',
    });
  };

  const handleRequestExpiredRenewal = () => {
    submitClientAdjustment(
      quote.id,
      `El presupuesto venció el ${formatDateShort(quote.expires_at)}. ¿Podrían enviarme una versión actualizada con vigencia renovada?`,
      simulatedDevice,
      'Buenos Aires'
    );
    setActionSubmitted('adjusted');
    pushToast({
      title: 'Actualización solicitada',
      description: `Notificamos a ${workspace.business_name} para emitir una nueva versión.`,
      tone: 'success',
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      {/* Issuer / Simulation Bar (Hidden on print, visible so user can test FR-07 self-view exclusion vs client tracking) */}
      <div className="no-print bg-[#0F172A] text-white border-b border-slate-800 px-4 py-2.5">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onExitToDashboard}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-white font-medium whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isStandaloneRoute ? 'Ir a Faro' : 'Volver al panel'}</span>
            </button>
            <span className="text-slate-600" aria-hidden="true">
              |
            </span>
            {viewerMode === 'issuer' ? (
              <span className="inline-flex items-center gap-1.5 text-slate-300 truncate">
                <EyeOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Vista previa del emisor (auto-visitas excluidas del tracking)</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-300 truncate">
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>Modo cliente final (tracking activo)</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded bg-slate-800 p-0.5 border border-slate-700">
              <button
                type="button"
                onClick={() => setSimulatedDevice('Desktop')}
                className={`p-1 rounded ${
                  simulatedDevice === 'Desktop' ? 'bg-slate-600 text-white' : 'text-slate-400'
                }`}
                title="Simular Desktop"
                aria-label="Simular dispositivo Desktop"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSimulatedDevice('Mobile')}
                className={`p-1 rounded ${
                  simulatedDevice === 'Mobile' ? 'bg-slate-600 text-white' : 'text-slate-400'
                }`}
                title="Simular Mobile"
                aria-label="Simular dispositivo Mobile"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
            </div>

            {viewerMode === 'issuer' ? (
              <button
                type="button"
                onClick={handleSwitchToClientSimulation}
                className="px-2.5 py-1 rounded bg-[#1D4ED8] hover:bg-blue-700 text-white font-medium whitespace-nowrap"
              >
                Simular vista de cliente
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSimulateAnotherView}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium whitespace-nowrap"
              >
                + Registrar otra lectura
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Centered Proposal Container (max-w-3xl, mobile-first) */}
      <div className="max-w-3xl mx-auto px-4 pt-6 sm:pt-10">
        {actionSubmitted === 'adjusted' && (
          <div className="no-print mb-5 p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center justify-between gap-3">
            <span>
              Tu pedido de ajuste fue registrado y enviado a <strong>{workspace.business_name}</strong>.
              Cuando publiquen una nueva versión, este mismo link se actualizará automáticamente.
            </span>
          </div>
        )}

        <QuoteDocumentPreview
          workspace={workspace}
          client={client}
          doc={{
            code: quote.code,
            versionNumber: version.version_number,
            title: quote.title,
            currency: quote.currency,
            expires_at: quote.expires_at,
            created_at: quote.created_at,
            status: effectiveStatus,
            items: version.items,
            discount_type: version.discount_type,
            discount_value: version.discount_value,
            subtotal_amount: version.subtotal_amount,
            discount_amount: version.discount_amount,
            total_amount: version.total_amount,
            terms: version.terms,
            approved_at: quote.approved_at,
            approved_by_name: quote.approved_by_name,
          }}
        />

        <p className="no-print text-center text-[11px] text-slate-400 mt-6">
          Propuesta interactiva emitida por {workspace.business_name} · Enlace privado sin indexación
        </p>
      </div>

      {/* FR-08: Compact Sticky Bottom Action Bar */}
      <div className="no-print fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xs border-t border-slate-200 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="hidden sm:block min-w-0">
            <p className="text-[11px] text-slate-500">Total de la propuesta</p>
            <p className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
              {formatMoney(version.total_amount, quote.currency)}
            </p>
          </div>

          <div className="flex items-center gap-2 ml-auto w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap"
              title="Exportar o imprimir en PDF"
            >
              <Download className="w-3.5 h-3.5" />
              <span className={isApproved ? '' : 'hidden sm:inline'}>Descargar PDF</span>
            </button>

            {isApproved ? (
              <span className="inline-flex items-center gap-1.5 h-10 px-4 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 whitespace-nowrap">
                <CheckCircle2 className="w-4 h-4" />
                <span>Presupuesto aprobado</span>
              </span>
            ) : isExpired ? (
              <button
                type="button"
                onClick={handleRequestExpiredRenewal}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Solicitar actualización</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setAdjustModalOpen(true)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] whitespace-nowrap"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Solicitar ajuste</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setApproverName(client?.contact_name ?? '');
                    setApproveModalOpen(true);
                  }}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-medium whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Aprobar presupuesto</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Aprobar presupuesto */}
      {approveModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="approve-modal-title"
        >
          <form
            onSubmit={handleConfirmApproval}
            className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 id="approve-modal-title" className="text-base font-semibold text-[#0F172A]">
                Confirmar aprobación
              </h2>
              <button
                type="button"
                onClick={() => setApproveModalOpen(false)}
                aria-label="Cerrar"
                className="p-1 text-slate-400 hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Estás aprobando la propuesta <strong className="font-mono">{quote.code}</strong>{' '}
                (v{version.version_number}) por{' '}
                <strong className="font-mono text-[#0F172A]">
                  {formatMoney(version.total_amount, quote.currency)}
                </strong>
                .
              </p>

              <div>
                <label htmlFor="approver-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tu nombre completo
                </label>
                <input
                  id="approver-name"
                  type="text"
                  required
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  placeholder="Ej. Valeria Méndez"
                  className="w-full h-10 px-3 rounded-md border border-slate-200 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="p-3 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
                No se realiza ningún cobro automático. El pago y el inicio se coordinan directamente
                con {workspace.business_name} según las condiciones comerciales indicadas.
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setApproveModalOpen(false)}
                className="h-9 px-3.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium"
              >
                Confirmar aprobación
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Solicitar ajuste */}
      {adjustModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adjust-modal-title"
        >
          <form
            onSubmit={handleConfirmAdjustment}
            className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 id="adjust-modal-title" className="text-base font-semibold text-[#0F172A]">
                Solicitar un ajuste
              </h2>
              <button
                type="button"
                onClick={() => setAdjustModalOpen(false)}
                aria-label="Cerrar"
                className="p-1 text-slate-400 hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                Contale a {workspace.name} qué te gustaría modificar del alcance, los plazos o los
                entregables. Recibirá tu comentario al instante.
              </p>
              <textarea
                rows={4}
                required
                value={adjustmentComment}
                onChange={(e) => setAdjustmentComment(e.target.value)}
                placeholder="Ej. ¿Podríamos dividir el proyecto en dos etapas o incluir la carga inicial de contenidos?"
                className="w-full px-3 py-2.5 rounded-md border border-slate-200 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                autoFocus
              />
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjustModalOpen(false)}
                className="h-9 px-3.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium"
              >
                Enviar pedido de ajuste
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
