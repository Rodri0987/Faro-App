import {
  Client,
  Currency,
  Quote,
  QuoteDisplayStatus,
  QuoteLineItem,
  QuoteVersion,
  SmartAlert,
  TrackingEvent,
} from '../types/faro';

export function formatMoney(amount: number, currency: Currency): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === 'USD') {
    const formatted = new Intl.NumberFormat('es-AR', {
      minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(safe);
    return `USD ${formatted}`;
  }
  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(safe));
  return `$ ${formatted}`;
}

export function formatMoneyCompact(amount: number, currency: Currency): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === 'USD') {
    if (safe >= 1000) {
      return `USD ${(safe / 1000).toFixed(safe % 1000 === 0 ? 0 : 1)}k`;
    }
    return `USD ${Math.round(safe)}`;
  }
  if (safe >= 1_000_000) {
    return `$ ${(safe / 1_000_000).toFixed(1)}M`;
  }
  if (safe >= 1000) {
    return `$ ${Math.round(safe / 1000)}k`;
  }
  return `$ ${Math.round(safe)}`;
}

export function formatDateShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeTime(iso: string, nowMs = Date.now()): string {
  const diffMs = nowMs - new Date(iso).getTime();
  if (diffMs < 60_000) return 'Hace instantes';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Ayer';
  if (days < 7) return `Hace ${days} días`;
  return formatDateShort(iso);
}

export function getCurrentVersion(quote: Quote): QuoteVersion {
  return (
    quote.versions.find((v) => v.id === quote.current_version_id) ??
    quote.versions[quote.versions.length - 1]
  );
}

export function getDaysUntilExpiry(expiresAt: string, nowMs = Date.now()): number {
  const expiryEnd = new Date(expiresAt);
  expiryEnd.setHours(23, 59, 59, 999);
  const diff = expiryEnd.getTime() - nowMs;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function getHoursUntilExpiry(expiresAt: string, nowMs = Date.now()): number {
  const expiryEnd = new Date(expiresAt);
  expiryEnd.setHours(23, 59, 59, 999);
  return (expiryEnd.getTime() - nowMs) / (1000 * 60 * 60);
}

export function getEffectiveStatus(quote: Quote, nowMs = Date.now()): QuoteDisplayStatus {
  if (quote.status === 'Borrador' || quote.status === 'Aprobado' || quote.status === 'Rechazado') {
    return quote.status;
  }

  const hoursLeft = getHoursUntilExpiry(quote.expires_at, nowMs);
  if (hoursLeft < 0) {
    return 'Vencido';
  }

  if (quote.status === 'Ajuste pedido') {
    return 'Ajuste pedido';
  }

  if (quote.status === 'Vencido') {
    return 'Vencido';
  }

  // FR-06 State Machine: Enviado or Visto with <= 3 days to expire -> Por vencer
  if ((quote.status === 'Enviado' || quote.status === 'Visto') && hoursLeft <= 72) {
    return 'Por vencer';
  }

  return quote.status;
}

export function isNegotiatingStatus(status: QuoteDisplayStatus): boolean {
  return (
    status === 'Enviado' ||
    status === 'Visto' ||
    status === 'Por vencer' ||
    status === 'Ajuste pedido'
  );
}

export function computeTotals(
  items: QuoteLineItem[],
  discountType: 'percent' | 'fixed',
  discountValue: number
) {
  const subtotal = items.reduce((acc, item) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const price = Math.max(0, Number(item.unit_price) || 0);
    return acc + qty * price;
  }, 0);

  const safeDiscount = Math.max(0, Number(discountValue) || 0);
  const discountAmount =
    discountType === 'percent'
      ? Math.min(subtotal, (subtotal * Math.min(100, safeDiscount)) / 100)
      : Math.min(subtotal, safeDiscount);

  const total = Math.max(0, subtotal - discountAmount);
  return {
    subtotal_amount: subtotal,
    discount_amount: discountAmount,
    total_amount: total,
  };
}

export function generatePublicSlug(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < 21; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function buildPublicUrl(slug: string): string {
  if (typeof window === 'undefined') return `https://app.faro.com/p/${slug}`;
  return `${window.location.origin}/p/${slug}`;
}

export function computeSmartAlerts(
  quotes: Quote[],
  clients: Client[],
  events: TrackingEvent[],
  dismissedIds: string[],
  nowMs = Date.now()
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const twentyFourHoursAgo = nowMs - 24 * 60 * 60 * 1000;

  for (const quote of quotes) {
    const effective = getEffectiveStatus(quote, nowMs);
    if (!isNegotiatingStatus(effective)) continue;

    const client = clients.find((c) => c.id === quote.client_id);
    if (!client) continue;

    const recentViews = events.filter(
      (e) =>
        e.quote_id === quote.id &&
        e.event_type === 'VIEWED' &&
        new Date(e.created_at).getTime() >= twentyFourHoursAgo
    );

    if (recentViews.length >= 2) {
      const alertId = `views:${quote.id}:${recentViews.length}`;
      if (!dismissedIds.includes(alertId)) {
        const lastView = recentViews.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )[0];
        alerts.push({
          id: alertId,
          quoteId: quote.id,
          quoteCode: quote.code,
          quoteTitle: quote.title,
          clientName: client.contact_name,
          clientCompany: client.company_name,
          reason: 'multiple_views',
          message: `${client.company_name} abrió ${quote.code} ${recentViews.length} veces en las últimas 24 hs`,
          detail: `Última lectura ${formatRelativeTime(lastView.created_at, nowMs).toLowerCase()} desde ${lastView.metadata.device ?? 'Desktop'}${lastView.metadata.city ? ` (${lastView.metadata.city})` : ''}. Momento ideal para escribirle.`,
          priority: 1,
        });
      }
      continue;
    }

    const hoursLeft = getHoursUntilExpiry(quote.expires_at, nowMs);
    if (hoursLeft > 0 && hoursLeft <= 48 && effective !== 'Ajuste pedido') {
      const alertId = `expiring:${quote.id}`;
      if (!dismissedIds.includes(alertId)) {
        const roundedHours = Math.max(1, Math.round(hoursLeft));
        alerts.push({
          id: alertId,
          quoteId: quote.id,
          quoteCode: quote.code,
          quoteTitle: quote.title,
          clientName: client.contact_name,
          clientCompany: client.company_name,
          reason: 'expiring_soon',
          message: `${quote.code} para ${client.company_name} vence en ${roundedHours} hs sin respuesta`,
          detail: `Enviado el ${formatDateShort(quote.created_at)}. Un recordatorio breve antes del vencimiento mejora la tasa de cierre.`,
          priority: 2,
        });
      }
    }
  }

  return alerts.sort((a, b) => a.priority - b.priority);
}

export function computeClientStats(clientId: string, quotes: Quote[], nowMs = Date.now()) {
  const clientQuotes = quotes.filter((q) => q.client_id === clientId);
  const sentOrFinal = clientQuotes.filter((q) => getEffectiveStatus(q, nowMs) !== 'Borrador');
  const approved = clientQuotes.filter((q) => getEffectiveStatus(q, nowMs) === 'Aprobado');
  const negotiating = clientQuotes.filter((q) => isNegotiatingStatus(getEffectiveStatus(q, nowMs)));

  const ltvUSD = approved
    .filter((q) => q.currency === 'USD')
    .reduce((sum, q) => sum + getCurrentVersion(q).total_amount, 0);
  const ltvARS = approved
    .filter((q) => q.currency === 'ARS')
    .reduce((sum, q) => sum + getCurrentVersion(q).total_amount, 0);

  const negotiatingUSD = negotiating
    .filter((q) => q.currency === 'USD')
    .reduce((sum, q) => sum + getCurrentVersion(q).total_amount, 0);
  const negotiatingARS = negotiating
    .filter((q) => q.currency === 'ARS')
    .reduce((sum, q) => sum + getCurrentVersion(q).total_amount, 0);

  const approvalRate =
    sentOrFinal.length > 0 ? Math.round((approved.length / sentOrFinal.length) * 100) : 0;

  return {
    totalCount: clientQuotes.length,
    sentCount: sentOrFinal.length,
    approvedCount: approved.length,
    negotiatingCount: negotiating.length,
    ltvUSD,
    ltvARS,
    negotiatingUSD,
    negotiatingARS,
    approvalRate,
  };
}

export function cleanPhoneForWhatsApp(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

export function addDaysToIsoDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
