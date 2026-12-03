import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Mail, MessageCircle, X } from 'lucide-react';
import {
  buildPublicUrl,
  cleanPhoneForWhatsApp,
  formatDateShort,
  formatMoney,
  getCurrentVersion,
} from '../../lib/format';
import { useFaro } from '../../store/FaroContext';

type FollowUpTone = 'calido' | 'directo' | 'por_vencer';

interface FollowUpModalProps {
  quoteId: string | null;
  onClose: () => void;
}

const TONE_OPTIONS: Array<{ id: FollowUpTone; label: string }> = [
  { id: 'calido', label: 'Cálido' },
  { id: 'directo', label: 'Directo' },
  { id: 'por_vencer', label: 'Por vencer' },
];

export const FollowUpModal: React.FC<FollowUpModalProps> = ({ quoteId, onClose }) => {
  const { quotes, clients, workspace, pushToast } = useFaro();
  const [tone, setTone] = useState<FollowUpTone>('calido');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const quote = quotes.find((q) => q.id === quoteId);
  const client = quote ? clients.find((c) => c.id === quote.client_id) : undefined;

  useEffect(() => {
    if (!quote || !client) return;
    const firstName = client.contact_name.split(' ')[0];
    const url = buildPublicUrl(quote.public_slug);
    const total = formatMoney(getCurrentVersion(quote).total_amount, quote.currency);
    const expiry = formatDateShort(quote.expires_at);

    if (tone === 'calido') {
      setMessage(
        `Hola ${firstName}, ¿cómo estás? Te escribo por la propuesta "${quote.title}" (${quote.code}) que te envié para ${client.company_name}.\n\nSi te surgió alguna duda sobre el alcance, los plazos o querés que ajustemos algo, contame y lo vemos juntos.\n\nTe dejo el link a mano: ${url}\n\nUn saludo,\n${workspace.name}`
      );
    } else if (tone === 'directo') {
      setMessage(
        `Hola ${firstName}, paso a consultar si pudieron revisar el presupuesto ${quote.code} (${total}) para "${quote.title}".\n\nDesde el mismo link pueden aprobarlo directo o dejarme un pedido de ajuste en un minuto: ${url}\n\nQuedo atento para reservar fecha de inicio.\n${workspace.name}`
      );
    } else {
      setMessage(
        `Hola ${firstName}, te recuerdo que el presupuesto ${quote.code} ("${quote.title}") tiene vigencia hasta el ${expiry}.\n\nSi quieren avanzar esta semana o necesitan que actualicemos algún punto antes del vencimiento, avisame por acá o desde el link: ${url}\n\nGracias,\n${workspace.name}`
      );
    }
  }, [quote, client, tone, workspace.name]);

  if (!quote || !client) return null;

  const waNumber = cleanPhoneForWhatsApp(client.phone_whatsapp);
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
  const mailHref = `mailto:${encodeURIComponent(client.email)}?subject=${encodeURIComponent(
    `Seguimiento presupuesto ${quote.code} — ${quote.title}`
  )}&body=${encodeURIComponent(message)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      // Fallback ignored
    }
    setCopied(true);
    pushToast({
      title: 'Mensaje copiado al portapapeles',
      description: `Listo para pegar en tu conversación con ${client.contact_name}.`,
      tone: 'success',
    });
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="followup-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <h2 id="followup-modal-title" className="text-base font-semibold text-[#0F172A]">
              Enviar seguimiento · <span className="font-mono">{quote.code}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {client.contact_name} · {client.company_name} · {client.phone_whatsapp}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de seguimiento"
            className="p-1 text-slate-400 hover:text-[#0F172A] rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="followup-textarea" className="text-xs font-medium text-slate-600">
              Plantilla según contexto
            </label>
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
              {TONE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTone(opt.id)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    tone === opt.id
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            id="followup-textarea"
            rows={7}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-md border border-slate-200 bg-slate-50/50 px-3.5 py-3 text-sm text-[#0F172A] leading-relaxed focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
          />

          <p className="text-xs text-slate-500">
            El mensaje incluye automáticamente el nombre del contacto, el código del presupuesto y
            el link público interactivo.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar mensaje'}</span>
          </button>

          <div className="flex items-center gap-2">
            <a
              href={mailHref}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] transition-colors whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Abrir en WhatsApp Web</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
