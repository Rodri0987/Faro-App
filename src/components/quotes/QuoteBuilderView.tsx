import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Link2,
  Monitor,
  Plus,
  Save,
  Search,
  Smartphone,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  addDaysToIsoDate,
  buildPublicUrl,
  computeTotals,
  formatMoney,
  getCurrentVersion,
} from '../../lib/format';
import { useFaro } from '../../store/FaroContext';
import { Currency, Quote, QuoteLineItem } from '../../types/faro';
import { QuoteDocumentPreview } from './QuoteDocumentPreview';

interface QuoteBuilderViewProps {
  editingQuote?: Quote | null;
  creatingNewVersion?: boolean;
  onCancel: () => void;
  onSaved: (quote: Quote, action: 'draft' | 'published') => void;
}

function makeEmptyItem(): QuoteLineItem {
  return {
    id: `li_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: '',
    description: '',
    qty: 1,
    unit_price: 0,
  };
}

export const QuoteBuilderView: React.FC<QuoteBuilderViewProps> = ({
  editingQuote = null,
  creatingNewVersion = false,
  onCancel,
  onSaved,
}) => {
  const { workspace, clients, catalog, createClient, saveQuote, pushToast } = useFaro();

  const initialVersion = editingQuote ? getCurrentVersion(editingQuote) : null;
  const nextVersionNumber =
    editingQuote && creatingNewVersion
      ? Math.max(...editingQuote.versions.map((v) => v.version_number)) + 1
      : initialVersion?.version_number ?? 1;

  const [clientId, setClientId] = useState<string>(editingQuote?.client_id ?? '');
  const [clientQuery, setClientQuery] = useState('');
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false);
  const [showInlineClientForm, setShowInlineClientForm] = useState(false);
  const [newClientCompany, setNewClientCompany] = useState('');
  const [newClientContact, setNewClientContact] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');

  const [title, setTitle] = useState(editingQuote?.title ?? '');
  const [currency, setCurrency] = useState<Currency>(
    editingQuote?.currency ?? workspace.default_currency
  );
  const [expiresAt, setExpiresAt] = useState(
    editingQuote && !creatingNewVersion
      ? editingQuote.expires_at
      : addDaysToIsoDate(workspace.default_validity_days)
  );
  const [items, setItems] = useState<QuoteLineItem[]>(
    initialVersion && initialVersion.items.length > 0
      ? initialVersion.items.map((item) => ({ ...item }))
      : [makeEmptyItem()]
  );
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>(
    initialVersion?.discount_type ?? 'percent'
  );
  const [discountValue, setDiscountValue] = useState<number>(initialVersion?.discount_value ?? 0);
  const [terms, setTerms] = useState(initialVersion?.terms ?? workspace.default_terms);

  const [catalogPickerOpen, setCatalogPickerOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [formError, setFormError] = useState<string | null>(null);

  const clientComboRef = useRef<HTMLDivElement>(null);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === clientId) ?? null,
    [clients, clientId]
  );

  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.company_name.toLowerCase().includes(q) ||
        c.contact_name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
    );
  }, [clients, clientQuery]);

  const totals = useMemo(
    () => computeTotals(items, discountType, discountValue),
    [items, discountType, discountValue]
  );

  const handleInlineClientCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientCompany.trim() || !newClientContact.trim()) return;
    const created = createClient({
      company_name: newClientCompany,
      contact_name: newClientContact,
      email: newClientEmail || 'contacto@cliente.com',
      phone_whatsapp: newClientPhone || '+54 9 11 0000-0000',
    });
    setClientId(created.id);
    setShowInlineClientForm(false);
    setClientDropdownOpen(false);
    setNewClientCompany('');
    setNewClientContact('');
    setNewClientEmail('');
    setNewClientPhone('');
    pushToast({
      title: 'Cliente creado y asignado',
      description: `${created.company_name} se agregó a tu directorio.`,
      tone: 'success',
    });
  };

  const handleAddFromCatalog = (catId: string) => {
    const cat = catalog.find((c) => c.id === catId);
    if (!cat) return;
    const newItem: QuoteLineItem = {
      id: `li_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cat.title,
      description: cat.description,
      qty: 1,
      unit_price: cat.unit_price,
    };
    setItems((prev) => {
      // Replace single empty default row if untouched
      if (prev.length === 1 && !prev[0].title.trim() && prev[0].unit_price === 0) {
        return [newItem];
      }
      return [...prev, newItem];
    });
    setCatalogPickerOpen(false);
  };

  const updateLineItem = (id: string, patch: Partial<QuoteLineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeLineItem = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  };

  const handleSave = async (publish: boolean) => {
    setFormError(null);
    if (!clientId) {
      setFormError('Seleccioná un cliente existente o creá uno nuevo para continuar.');
      return;
    }
    if (!title.trim()) {
      setFormError('Ingresá un título claro para el presupuesto.');
      return;
    }
    const validItems = items.filter((i) => i.title.trim().length > 0);
    if (validItems.length === 0) {
      setFormError('Agregá al menos un ítem con nombre antes de guardar.');
      return;
    }

    const saved = saveQuote({
      existingQuoteId: editingQuote?.id,
      createNewVersion: creatingNewVersion,
      client_id: clientId,
      title,
      currency,
      expires_at: expiresAt,
      items: validItems,
      discount_type: discountType,
      discount_value: discountValue,
      terms,
      publish,
    });

    if (publish) {
      const url = buildPublicUrl(saved.public_slug);
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Clipboard optional
      }
      pushToast({
        title: creatingNewVersion
          ? `Versión v${nextVersionNumber} publicada en el mismo link`
          : `Link generado y copiado (${saved.code})`,
        description: url,
        tone: 'success',
      });
      onSaved(saved, 'published');
    } else {
      pushToast({
        title: `Borrador guardado (${saved.code})`,
        description: 'Podés retomarlo cuando quieras desde Presupuestos.',
      });
      onSaved(saved, 'draft');
    }
  };

  const matchingCatalog = catalog.filter((c) => c.currency === currency);
  const otherCatalog = catalog.filter((c) => c.currency !== currency);

  return (
    <div className="space-y-5">
      {/* Builder Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 w-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center shrink-0"
            aria-label="Volver a presupuestos"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-[#0F172A] truncate">
              {creatingNewVersion && editingQuote
                ? `Nueva versión v${nextVersionNumber} · ${editingQuote.code}`
                : editingQuote
                  ? `Editar ${editingQuote.code}`
                  : 'Nuevo presupuesto'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {creatingNewVersion
                ? 'Se actualizará el mismo link público preservando la versión anterior como historial.'
                : 'Editá los datos a la izquierda y revisá en vivo el documento que verá tu cliente.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!creatingNewVersion && (
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] transition-colors whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar borrador</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>
              {creatingNewVersion ? `Publicar v${nextVersionNumber} y copiar link` : 'Generar link'}
            </span>
          </button>
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-md bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800"
        >
          {formError}
        </div>
      )}

      {/* Split-Screen Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Form Editor (6 cols) */}
        <div className="xl:col-span-6 space-y-5">
          {/* Client & General Details Card */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#0F172A]">Datos generales</h2>

            {/* Searchable Client Combobox */}
            <div ref={clientComboRef} className="relative">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Cliente</label>
              <button
                type="button"
                onClick={() => setClientDropdownOpen((prev) => !prev)}
                className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white hover:border-slate-300 text-left flex items-center justify-between gap-2 text-sm"
              >
                <span className={selectedClient ? 'text-[#0F172A] font-medium truncate' : 'text-slate-400'}>
                  {selectedClient
                    ? `${selectedClient.company_name} — ${selectedClient.contact_name}`
                    : 'Buscar o crear cliente...'}
                </span>
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              {clientDropdownOpen && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-lg shadow-lg z-30 overflow-hidden">
                  <div className="p-2 border-b border-slate-100 flex items-center gap-2">
                    <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                    <input
                      type="text"
                      value={clientQuery}
                      onChange={(e) => setClientQuery(e.target.value)}
                      placeholder="Filtrar por empresa o contacto..."
                      className="w-full text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none py-1"
                      autoFocus
                    />
                  </div>
                  <div className="max-h-52 overflow-y-auto divide-y divide-slate-50">
                    {filteredClients.length === 0 ? (
                      <p className="px-3 py-4 text-xs text-slate-500 text-center">
                        No se encontraron clientes con ese término.
                      </p>
                    ) : (
                      filteredClients.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setClientId(c.id);
                            setClientDropdownOpen(false);
                            setClientQuery('');
                          }}
                          className="w-full px-3 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0F172A] truncate">
                              {c.company_name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {c.contact_name} · {c.email}
                            </p>
                          </div>
                          {c.id === clientId && <Check className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />}
                        </button>
                      ))
                    )}
                  </div>
                  <div className="p-2 bg-slate-50 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setShowInlineClientForm(true);
                        setClientDropdownOpen(false);
                      }}
                      className="w-full py-1.5 px-2.5 rounded text-xs font-medium text-[#1D4ED8] hover:bg-blue-50 flex items-center justify-center gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Crear cliente nuevo sin salir</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Inline Quick-Create Client Form */}
            {showInlineClientForm && (
              <form
                onSubmit={handleInlineClientCreate}
                className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F172A]">Alta rápida de cliente</span>
                  <button
                    type="button"
                    onClick={() => setShowInlineClientForm(false)}
                    className="text-xs text-slate-500 hover:text-[#0F172A]"
                  >
                    Cancelar
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={newClientCompany}
                    onChange={(e) => setNewClientCompany(e.target.value)}
                    placeholder="Empresa / Marca *"
                    className="h-9 px-3 rounded-md border border-slate-200 bg-white text-xs focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={newClientContact}
                    onChange={(e) => setNewClientContact(e.target.value)}
                    placeholder="Nombre del contacto *"
                    className="h-9 px-3 rounded-md border border-slate-200 bg-white text-xs focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <input
                    type="email"
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    placeholder="Email (opcional)"
                    className="h-9 px-3 rounded-md border border-slate-200 bg-white text-xs focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    placeholder="WhatsApp (+54 9 11...)"
                    className="h-9 px-3 rounded-md border border-slate-200 bg-white text-xs focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-8 px-3.5 rounded-md bg-[#0F172A] text-white text-xs font-medium hover:bg-slate-800"
                >
                  Guardar y seleccionar cliente
                </button>
              </form>
            )}

            {/* Proposal Title */}
            <div>
              <label htmlFor="quote-title" className="block text-xs font-medium text-slate-600 mb-1.5">
                Título del presupuesto
              </label>
              <input
                id="quote-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Rediseño Web Corporativo y Tienda Online"
                className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            {/* Currency & Expiry Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Moneda</label>
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-slate-100 border border-slate-200">
                  {(['USD', 'ARS'] as Currency[]).map((curr) => (
                    <button
                      key={curr}
                      type="button"
                      onClick={() => setCurrency(curr)}
                      className={`h-8 rounded text-xs font-mono font-medium transition-colors ${
                        currency === curr
                          ? 'bg-white text-[#0F172A] shadow-xs'
                          : 'text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      {curr === 'USD' ? 'USD (Dólares)' : 'ARS (Pesos)'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="quote-expires" className="block text-xs font-medium text-slate-600 mb-1.5">
                  Fecha de vencimiento
                </label>
                <input
                  id="quote-expires"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 bg-white text-xs font-mono text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Items & Pricing Section */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#0F172A]">Ítems y alcance</h2>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCatalogPickerOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#1D4ED8] whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Cargar desde catálogo</span>
                </button>

                {catalogPickerOpen && (
                  <div className="absolute right-0 mt-1.5 w-80 bg-white border border-slate-200 rounded-lg shadow-lg z-30 overflow-hidden">
                    <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-500">
                      Servicios reutilizables
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {matchingCatalog.length === 0 && otherCatalog.length === 0 ? (
                        <p className="p-4 text-xs text-slate-500 text-center">
                          Tu catálogo está vacío.
                        </p>
                      ) : (
                        <>
                          {matchingCatalog.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleAddFromCatalog(item.id)}
                              className="w-full px-3 py-2.5 text-left hover:bg-slate-50 flex items-start justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#0F172A] truncate">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                                  {item.description}
                                </p>
                              </div>
                              <span className="text-xs font-mono font-medium text-[#0F172A] tabular-nums shrink-0">
                                {formatMoney(item.unit_price, item.currency)}
                              </span>
                            </button>
                          ))}
                          {otherCatalog.length > 0 && (
                            <>
                              <div className="px-3 py-1.5 bg-slate-50 text-[11px] text-slate-400">
                                En otra moneda (ajustá el valor tras agregar)
                              </div>
                              {otherCatalog.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => handleAddFromCatalog(item.id)}
                                  className="w-full px-3 py-2.5 text-left hover:bg-slate-50 flex items-start justify-between gap-3 opacity-80"
                                >
                                  <div className="min-w-0">
                                    <p className="text-xs font-medium text-[#0F172A] truncate">
                                      {item.title}
                                    </p>
                                  </div>
                                  <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                                    {formatMoney(item.unit_price, item.currency)}
                                  </span>
                                </button>
                              ))}
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4 divide-y divide-slate-100">
              {items.map((item, idx) => (
                <div key={item.id} className={idx > 0 ? 'pt-4 space-y-2.5' : 'space-y-2.5'}>
                  <div className="flex items-start gap-2">
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => updateLineItem(item.id, { title: e.target.value })}
                      placeholder={`Nombre del servicio o entregable #${idx + 1}`}
                      className="flex-1 h-9 px-3 rounded-md border border-slate-200 text-xs font-medium text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeLineItem(item.id)}
                      disabled={items.length === 1}
                      aria-label="Eliminar ítem"
                      className="h-9 w-9 rounded-md border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 disabled:opacity-40 flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={item.description}
                    onChange={(e) => updateLineItem(item.id, { description: e.target.value })}
                    placeholder="Descripción breve del alcance incluido..."
                    className="w-full px-3 py-2 rounded-md border border-slate-200 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                  />

                  <div className="grid grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Cantidad</label>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={item.qty}
                        onChange={(e) =>
                          updateLineItem(item.id, { qty: Math.max(1, Number(e.target.value) || 1) })
                        }
                        className="w-full h-9 px-2.5 rounded-md border border-slate-200 text-xs font-mono tabular-nums text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Precio unitario ({currency})
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={currency === 'USD' ? 50 : 10000}
                        value={item.unit_price}
                        onChange={(e) =>
                          updateLineItem(item.id, {
                            unit_price: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full h-9 px-2.5 rounded-md border border-slate-200 text-xs font-mono tabular-nums text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div className="text-right pb-2">
                      <span className="block text-[11px] text-slate-400">Subtotal</span>
                      <span className="text-xs font-mono font-semibold text-[#0F172A] tabular-nums">
                        {formatMoney(item.qty * item.unit_price, currency)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setItems((prev) => [...prev, makeEmptyItem()])}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-blue-800 pt-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar ítem manual</span>
            </button>

            {/* Discount & Summary */}
            <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Descuento opcional
                </label>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Tipo de descuento"
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                    className="h-9 px-2.5 rounded-md border border-slate-200 bg-white text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="percent">% Porcentaje</option>
                    <option value="fixed">Monto fijo ({currency})</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    max={discountType === 'percent' ? 100 : undefined}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Math.max(0, Number(e.target.value) || 0))}
                    className="w-24 h-9 px-2.5 rounded-md border border-slate-200 text-xs font-mono tabular-nums text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              <div className="text-right space-y-1">
                <div className="text-xs text-slate-500 font-mono tabular-nums">
                  Subtotal: {formatMoney(totals.subtotal_amount, currency)}
                  {totals.discount_amount > 0 &&
                    ` · Desc: -${formatMoney(totals.discount_amount, currency)}`}
                </div>
                <div className="text-lg font-semibold font-mono text-[#0F172A] tabular-nums">
                  Total: {formatMoney(totals.total_amount, currency)}
                </div>
              </div>
            </div>
          </section>

          {/* Commercial Terms */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
            <label htmlFor="quote-terms" className="block text-sm font-semibold text-[#0F172A]">
              Condiciones comerciales
            </label>
            <textarea
              id="quote-terms"
              rows={4}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="w-full px-3 py-2.5 rounded-md border border-slate-200 text-xs text-slate-700 leading-relaxed focus:border-[#1D4ED8] focus:outline-none"
            />
          </section>
        </div>

        {/* RIGHT COLUMN: Sticky Live Preview (6 cols) */}
        <div className="xl:col-span-6 xl:sticky xl:top-20 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-600">
              Vista previa en vivo del cliente
            </span>
            <div
              role="group"
              aria-label="Cambiar tamaño de vista previa"
              className="inline-flex items-center p-0.5 rounded-md bg-slate-200/70 border border-slate-200"
            >
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  previewMode === 'desktop'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('mobile')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  previewMode === 'mobile'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          <div
            className={`rounded-xl bg-slate-200/60 border border-slate-200 p-4 sm:p-5 overflow-y-auto max-h-[calc(100vh-11rem)] ${
              previewMode === 'mobile' ? 'flex justify-center' : ''
            }`}
          >
            <div className={previewMode === 'mobile' ? 'w-[375px] max-w-full' : 'w-full'}>
              <QuoteDocumentPreview
                workspace={workspace}
                client={selectedClient}
                compactMobile={previewMode === 'mobile'}
                doc={{
                  code: editingQuote?.code ?? 'PR-NUEVO',
                  versionNumber: nextVersionNumber,
                  title,
                  currency,
                  expires_at: expiresAt,
                  created_at: editingQuote?.created_at ?? new Date().toISOString(),
                  status: editingQuote?.status ?? 'Borrador',
                  items,
                  discount_type: discountType,
                  discount_value: discountValue,
                  subtotal_amount: totals.subtotal_amount,
                  discount_amount: totals.discount_amount,
                  total_amount: totals.total_amount,
                  terms,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
