export type Currency = 'USD' | 'ARS';

export type QuoteStoredStatus =
  | 'Borrador'
  | 'Enviado'
  | 'Visto'
  | 'Ajuste pedido'
  | 'Aprobado'
  | 'Vencido'
  | 'Rechazado';

export type QuoteDisplayStatus = QuoteStoredStatus | 'Por vencer';

export type TrackingEventType =
  | 'SENT'
  | 'VIEWED'
  | 'ADJUSTMENT_REQUESTED'
  | 'APPROVED'
  | 'VERSION_CREATED';

export type DeviceType = 'Desktop' | 'Mobile';

export interface Workspace {
  id: string;
  name: string;
  role: string;
  business_name: string;
  email: string;
  phone_whatsapp: string;
  location: string;
  logo_url: string;
  avatar_url: string;
  default_currency: Currency;
  default_terms: string;
  default_validity_days: number;
}

export interface Client {
  id: string;
  workspace_id: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone_whatsapp: string;
  private_notes: string;
  created_at: string;
}

export interface CatalogItem {
  id: string;
  workspace_id: string;
  title: string;
  description: string;
  unit_price: number;
  currency: Currency;
}

export interface QuoteLineItem {
  id: string;
  title: string;
  description: string;
  qty: number;
  unit_price: number;
}

export interface QuoteVersion {
  id: string;
  quote_id: string;
  version_number: number;
  items: QuoteLineItem[];
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  subtotal_amount: number;
  discount_amount: number;
  total_amount: number;
  terms: string;
  created_at: string;
}

export interface TrackingEvent {
  id: string;
  quote_id: string;
  event_type: TrackingEventType;
  metadata: {
    device?: DeviceType;
    city?: string;
    comment_text?: string;
    approved_by_name?: string;
    version_number?: number;
  };
  created_at: string;
}

export interface Quote {
  id: string;
  workspace_id: string;
  client_id: string;
  code: string;
  title: string;
  public_slug: string;
  status: QuoteStoredStatus;
  currency: Currency;
  expires_at: string;
  created_at: string;
  current_version_id: string;
  versions: QuoteVersion[];
  approved_at?: string;
  approved_by_name?: string;
}

export interface SmartAlert {
  id: string;
  quoteId: string;
  quoteCode: string;
  quoteTitle: string;
  clientName: string;
  clientCompany: string;
  reason: 'multiple_views' | 'expiring_soon';
  message: string;
  detail: string;
  priority: number;
}

export interface NotificationItem {
  id: string;
  quoteId: string;
  quoteCode: string;
  type: TrackingEventType;
  title: string;
  description: string;
  created_at: string;
  read: boolean;
}

export type AppSection = 'inicio' | 'presupuestos' | 'clientes' | 'catalogo' | 'configuracion';
