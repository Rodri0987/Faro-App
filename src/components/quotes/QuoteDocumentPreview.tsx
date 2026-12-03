import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { formatDateShort, formatDateTime, formatMoney, getDaysUntilExpiry } from '../../lib/format';
import {
  Client,
  Currency,
  QuoteDisplayStatus,
  QuoteLineItem,
  Workspace,
} from '../../types/faro';

export interface PreviewDocumentData {
  code: string;
  versionNumber: number;
  title: string;
  currency: Currency;
  expires_at: string;
  created_at: string;
  status: QuoteDisplayStatus;
  items: QuoteLineItem[];
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  subtotal_amount: number;
  discount_amount: number;
  total_amount: number;
  terms: string;
  approved_at?: string;
  approved_by_name?: string;
}

interface QuoteDocumentPreviewProps {
  workspace: Workspace;
  client: Pick<Client, 'company_name' | 'contact_name' | 'email'> | null;
  doc: PreviewDocumentData;
  compactMobile?: boolean;
}

export const QuoteDocumentPreview: React.FC<QuoteDocumentPreviewProps> = ({
  workspace,
  client,
  doc,
  compactMobile = false,
}) => {
  const daysLeft = getDaysUntilExpiry(doc.expires_at);
  const isExpired = doc.status === 'Vencido' || (daysLeft < 0 && doc.status !== 'Aprobado');
  const isApproved = doc.status === 'Aprobado';

  return (
    <article
      className={`print-document bg-white border border-slate-200 rounded-lg text-[#0F172A] ${
        compactMobile ? 'p-5 text-sm' : 'p-6 sm:p-10'
      }`}
    >
      {/* Top Issuer Header */}
      <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded bg-[#0F172A] text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {workspace.business_name
                .split(' ')
                .map((w) => w[0])
                .slice(0, 2)
                .join('')}
            </span>
            <span className="font-semibold text-base tracking-tight text-[#0F172A] font-[var(--font-display)]">
              {workspace.business_name}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {workspace.name} · {workspace.email} · {workspace.location}
          </p>
        </div>

        <div className={`${compactMobile ? 'text-left' : 'sm:text-right'} shrink-0`}>
          <div className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
            {doc.code || 'PR-NUEVO'} · v{doc.versionNumber}
          </div>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Emitido el {formatDateShort(doc.created_at)}
          </p>
          <p
            className={`text-xs mt-0.5 tabular-nums font-medium ${
              isExpired ? 'text-rose-700' : 'text-slate-600'
            }`}
          >
            {isExpired
              ? `Venció el ${formatDateShort(doc.expires_at)}`
              : `Válido hasta ${formatDateShort(doc.expires_at)}`}
          </p>
        </div>
      </header>

      {/* Approval Confirmation Strip */}
      {isApproved && (
        <div className="mt-6 p-4 rounded-md bg-emerald-50 border border-emerald-200 flex items-start gap-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-900 leading-relaxed">
            <p className="font-semibold">Propuesta aprobada</p>
            <p className="mt-0.5 text-emerald-800 tabular-nums">
              Confirmada por <strong>{doc.approved_by_name || client?.contact_name}</strong>
              {doc.approved_at ? ` el ${formatDateTime(doc.approved_at)}` : ''}. Esta versión quedó
              registrada como alcance final.
            </p>
          </div>
        </div>
      )}

      {/* Expired Strip */}
      {isExpired && !isApproved && (
        <div className="mt-6 p-4 rounded-md bg-rose-50 border border-rose-200 flex items-start gap-3">
          <Clock className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-900 leading-relaxed">
            <p className="font-semibold">Vigencia expirada</p>
            <p className="mt-0.5 text-rose-800">
              Este presupuesto venció el {formatDateShort(doc.expires_at)}. Podés solicitar una
              actualización de valores o disponibilidad desde la barra inferior.
            </p>
          </div>
        </div>
      )}

      {/* Proposal Title & Client */}
      <div className="py-6 border-b border-slate-100">
        <p className="text-xs text-slate-500">
          Preparado para{' '}
          <span className="font-medium text-[#0F172A]">
            {client ? `${client.company_name} (${client.contact_name})` : 'Seleccionar cliente'}
          </span>
        </p>
        <h1
          className={`font-semibold tracking-tight text-[#0F172A] mt-1.5 ${
            compactMobile ? 'text-lg' : 'text-xl sm:text-2xl'
          }`}
        >
          {doc.title.trim() || 'Título del presupuesto'}
        </h1>
      </div>

      {/* Line Items */}
      <div className="py-6">
        {doc.items.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center border border-dashed border-slate-200 rounded-md">
            Agregá al menos un servicio o ítem para ver el detalle económico.
          </p>
        ) : compactMobile ? (
          <div className="divide-y divide-slate-100">
            {doc.items.map((item, idx) => (
              <div key={item.id || idx} className="py-3.5 first:pt-0">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-sm text-[#0F172A]">
                    {item.title || `Ítem ${idx + 1}`}
                  </p>
                  <span className="font-mono text-sm font-medium text-[#0F172A] tabular-nums shrink-0">
                    {formatMoney(item.qty * item.unit_price, doc.currency)}
                  </span>
                </div>
                {item.description && (
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.description}</p>
                )}
                <p className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                  {item.qty} × {formatMoney(item.unit_price, doc.currency)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="pb-2.5 pr-4 font-medium">Concepto y alcance</th>
                  <th className="pb-2.5 px-3 font-medium text-right w-16">Cant.</th>
                  <th className="pb-2.5 px-3 font-medium text-right w-32">Unitario</th>
                  <th className="pb-2.5 pl-3 font-medium text-right w-32">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {doc.items.map((item, idx) => (
                  <tr key={item.id || idx}>
                    <td className="py-4 pr-4 align-top">
                      <p className="font-medium text-[#0F172A]">
                        {item.title || `Ítem ${idx + 1}`}
                      </p>
                      {item.description && (
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-lg">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="py-4 px-3 text-right align-top font-mono text-slate-600 tabular-nums">
                      {item.qty}
                    </td>
                    <td className="py-4 px-3 text-right align-top font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {formatMoney(item.unit_price, doc.currency)}
                    </td>
                    <td className="py-4 pl-3 text-right align-top font-mono font-medium text-[#0F172A] tabular-nums whitespace-nowrap">
                      {formatMoney(item.qty * item.unit_price, doc.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Totals Breakdown */}
        <div className="mt-6 pt-5 border-t border-slate-200 flex justify-end">
          <div className={compactMobile ? 'w-full space-y-2' : 'w-full sm:w-72 space-y-2'}>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatMoney(doc.subtotal_amount, doc.currency)}
              </span>
            </div>
            {doc.discount_amount > 0 && (
              <div className="flex items-center justify-between text-xs text-emerald-700">
                <span>
                  Descuento
                  {doc.discount_type === 'percent' ? ` (${doc.discount_value}%)` : ''}
                </span>
                <span className="font-mono tabular-nums">
                  -{formatMoney(doc.discount_amount, doc.currency)}
                </span>
              </div>
            )}
            <div className="pt-2.5 border-t border-slate-200 flex items-baseline justify-between">
              <span className="text-sm font-semibold text-[#0F172A]">Total ({doc.currency})</span>
              <span className="text-xl font-semibold font-mono text-[#0F172A] tabular-nums">
                {formatMoney(doc.total_amount, doc.currency)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Commercial Terms */}
      {doc.terms.trim() && (
        <section className="pt-6 border-t border-slate-200">
          <h2 className="text-xs font-semibold text-slate-500 mb-2">Condiciones comerciales</h2>
          <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">{doc.terms}</p>
        </section>
      )}
    </article>
  );
};
