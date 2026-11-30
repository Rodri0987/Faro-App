import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  FileText,
  Lock,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeClientStats,
  formatDateShort,
  formatMoney,
  getCurrentVersion,
  getEffectiveStatus,
} from '../../lib/format';
import { useFaro } from '../../store/FaroContext';
import { Client } from '../../types/faro';
import { StatusIndicator } from '../ui/StatusIndicator';

interface ClientsViewProps {
  onOpenQuote: (quoteId: string) => void;
}

function formatDualMoney(usd: number, ars: number): string {
  const parts: string[] = [];
  if (usd > 0) parts.push(formatMoney(usd, 'USD'));
  if (ars > 0) parts.push(formatMoney(ars, 'ARS'));
  return parts.length > 0 ? parts.join(' · ') : '—';
}

export const ClientsView: React.FC<ClientsViewProps> = ({ onOpenQuote }) => {
  const { clients, quotes, createClient, updateClient, deleteClient, pushToast } = useFaro();
  const [search, setSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<'resumen' | 'notas'>('resumen');

  // Auto-save private notes state
  const [notesDraft, setNotesDraft] = useState('');
  const [notesSaveState, setNotesSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Create / Edit Client Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneWhatsapp, setPhoneWhatsapp] = useState('');

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) ?? null,
    [clients, selectedClientId]
  );

  // Sync notes draft when switching selected client
  useEffect(() => {
    if (selectedClient) {
      setNotesDraft(selectedClient.private_notes);
      setNotesSaveState('idle');
    }
  }, [selectedClient?.id]);

  // Debounced auto-save for private notes (FR-12)
  useEffect(() => {
    if (!selectedClient) return;
    if (notesDraft === selectedClient.private_notes) return;
    setNotesSaveState('saving');
    const timer = window.setTimeout(() => {
      updateClient(selectedClient.id, { private_notes: notesDraft });
      setNotesSaveState('saved');
    }, 550);
    return () => window.clearTimeout(timer);
  }, [notesDraft, selectedClient, updateClient]);

  const enrichedClients = useMemo(() => {
    const nowMs = Date.now();
    const q = search.trim().toLowerCase();
    return clients
      .filter((c) => {
        if (!q) return true;
        return `${c.company_name} ${c.contact_name} ${c.email}`.toLowerCase().includes(q);
      })
      .map((client) => ({
        client,
        stats: computeClientStats(client.id, quotes, nowMs),
      }));
  }, [clients, quotes, search]);

  const openCreateModal = () => {
    setEditingClient(null);
    setCompanyName('');
    setContactName('');
    setEmail('');
    setPhoneWhatsapp('');
    setModalOpen(true);
  };

  const openEditModal = (c: Client) => {
    setEditingClient(c);
    setCompanyName(c.company_name);
    setContactName(c.contact_name);
    setEmail(c.email);
    setPhoneWhatsapp(c.phone_whatsapp);
    setModalOpen(true);
  };

  const handleSubmitClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactName.trim()) return;
    if (editingClient) {
      updateClient(editingClient.id, {
        company_name: companyName.trim(),
        contact_name: contactName.trim(),
        email: email.trim(),
        phone_whatsapp: phoneWhatsapp.trim(),
      });
      pushToast({ title: 'Cliente actualizado', tone: 'success' });
    } else {
      const created = createClient({
        company_name: companyName,
        contact_name: contactName,
        email,
        phone_whatsapp: phoneWhatsapp,
      });
      setSelectedClientId(created.id);
      pushToast({ title: 'Cliente agregado al directorio', tone: 'success' });
    }
    setModalOpen(false);
  };

  const handleDeleteClient = (client: Client) => {
    const ok = deleteClient(client.id);
    if (!ok) {
      pushToast({
        title: 'No se puede eliminar este cliente',
        description: 'Tiene presupuestos asociados en tu historial.',
        tone: 'warning',
      });
      return;
    }
    if (selectedClientId === client.id) setSelectedClientId(null);
    pushToast({ title: 'Cliente eliminado' });
  };

  const selectedStats = selectedClient
    ? computeClientStats(selectedClient.id, quotes)
    : null;
  const selectedClientQuotes = selectedClient
    ? quotes
        .filter((q) => q.client_id === selectedClient.id)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    : [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">Clientes</h1>
          <p className="text-sm text-slate-600 mt-1">
            Directorio y ficha 360° con rentabilidad histórica, tasa de cierre y notas privadas.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nuevo cliente</span>
        </button>
      </div>

      {/* Search */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar empresa, contacto o correo..."
            className="w-full h-9 pl-9 pr-3 rounded-md border border-slate-200 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
      </div>

      {/* Directory Table */}
      {enrichedClients.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
          <p className="text-sm font-semibold text-[#0F172A]">No se encontraron clientes</p>
          <p className="text-xs text-slate-500 mt-1">
            Agregá tu primer cliente para empezar a registrar su historial comercial.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#0F172A] text-white text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar cliente</span>
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-5 pr-3">Cliente y contacto</th>
                  <th className="py-3 px-3 text-right">Aprobado histórico (LTV)</th>
                  <th className="py-3 px-3 text-right">En negociación</th>
                  <th className="py-3 px-3 text-right w-36">Tasa aprobación</th>
                  <th className="py-3 pl-3 pr-5 text-right w-28">Presupuestos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {enrichedClients.map(({ client, stats }) => (
                  <tr
                    key={client.id}
                    onClick={() => {
                      setSelectedClientId(client.id);
                      setDrawerTab('resumen');
                    }}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 pl-5 pr-3 align-middle">
                      <p className="text-sm font-medium text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                        {client.company_name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {client.contact_name} · {client.email}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 text-right align-middle font-mono text-xs font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {formatDualMoney(stats.ltvUSD, stats.ltvARS)}
                    </td>
                    <td className="py-3.5 px-3 text-right align-middle font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {formatDualMoney(stats.negotiatingUSD, stats.negotiatingARS)}
                    </td>
                    <td className="py-3.5 px-3 text-right align-middle font-mono text-xs tabular-nums">
                      <span
                        className={
                          stats.approvalRate >= 60
                            ? 'text-emerald-700 font-semibold'
                            : 'text-slate-700 font-medium'
                        }
                      >
                        {stats.approvalRate}%
                      </span>
                      <span className="text-slate-400 ml-1">
                        ({stats.approvedCount}/{stats.sentCount})
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right align-middle font-mono text-xs text-slate-600 tabular-nums">
                      {stats.totalCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Client 360° Detail Drawer */}
      {selectedClient && selectedStats && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
          <div
            className="fixed inset-0"
            onClick={() => setSelectedClientId(null)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`Ficha 360 de ${selectedClient.company_name}`}
            className="relative z-10 w-full max-w-xl bg-white border-l border-slate-200 h-full flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-[#0F172A] truncate">
                  {selectedClient.company_name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedClient.contact_name} · Cliente desde{' '}
                  {formatDateShort(selectedClient.created_at)}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {selectedClient.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {selectedClient.phone_whatsapp}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditModal(selectedClient)}
                  aria-label="Editar cliente"
                  className="p-1.5 text-slate-500 hover:text-[#0F172A] rounded"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteClient(selectedClient)}
                  aria-label="Eliminar cliente"
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedClientId(null)}
                  aria-label="Cerrar ficha"
                  className="p-1.5 text-slate-400 hover:text-[#0F172A] rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="px-6 border-b border-slate-200 flex items-center gap-6 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerTab('resumen')}
                className={`py-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                  drawerTab === 'resumen'
                    ? 'border-[#1D4ED8] text-[#0F172A]'
                    : 'border-transparent text-slate-500 hover:text-[#0F172A]'
                }`}
              >
                Rentabilidad e historial ({selectedClientQuotes.length})
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('notas')}
                className={`py-3 text-xs font-medium border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                  drawerTab === 'notas'
                    ? 'border-[#1D4ED8] text-[#0F172A]'
                    : 'border-transparent text-slate-500 hover:text-[#0F172A]'
                }`}
              >
                <Lock className="w-3 h-3" />
                <span>Notas privadas</span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {drawerTab === 'resumen' ? (
                <div className="space-y-6">
                  {/* 360 KPI Strip */}
                  <div className="grid grid-cols-3 border border-slate-200 rounded-md divide-x divide-slate-200">
                    <div className="p-3.5">
                      <span className="text-[11px] text-slate-500 block">Aprobado (LTV)</span>
                      <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums mt-1 block">
                        {formatDualMoney(selectedStats.ltvUSD, selectedStats.ltvARS)}
                      </span>
                    </div>
                    <div className="p-3.5">
                      <span className="text-[11px] text-slate-500 block">En negociación</span>
                      <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums mt-1 block">
                        {formatDualMoney(
                          selectedStats.negotiatingUSD,
                          selectedStats.negotiatingARS
                        )}
                      </span>
                    </div>
                    <div className="p-3.5">
                      <span className="text-[11px] text-slate-500 block">Tasa aprobación</span>
                      <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums mt-1 block">
                        {selectedStats.approvalRate}% ({selectedStats.approvedCount}/
                        {selectedStats.sentCount})
                      </span>
                    </div>
                  </div>

                  {/* Quotes History */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      Historial de presupuestos
                    </h3>
                    {selectedClientQuotes.length === 0 ? (
                      <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-md">
                        Aún no enviaste presupuestos a este cliente.
                      </p>
                    ) : (
                      <div className="border border-slate-200 rounded-md divide-y divide-slate-100">
                        {selectedClientQuotes.map((q) => {
                          const ver = getCurrentVersion(q);
                          const st = getEffectiveStatus(q);
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => {
                                setSelectedClientId(null);
                                onOpenQuote(q.id);
                              }}
                              className="w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span className="font-mono text-xs font-semibold text-[#0F172A]">
                                    {q.code}
                                  </span>
                                  <StatusIndicator status={st} compact />
                                </div>
                                <p className="text-xs text-slate-700 truncate mt-1">{q.title}</p>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums block">
                                  {formatMoney(ver.total_amount, q.currency)}
                                </span>
                                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                                  {formatDateShort(q.created_at)}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Private Notes Tab with Auto-Save */
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      <span>Visibles únicamente para vos (nunca aparecen en links públicos)</span>
                    </div>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap">
                      {notesSaveState === 'saving' ? (
                        'Guardando...'
                      ) : notesSaveState === 'saved' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Check className="w-3 h-3" />
                          Guardado
                        </span>
                      ) : (
                        'Autoguardado activo'
                      )}
                    </span>
                  </div>

                  <textarea
                    rows={10}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Registrá preferencias de negociación, horarios de respuesta, socios decisores o acuerdos internos..."
                    className="w-full px-3.5 py-3 rounded-md border border-slate-200 bg-slate-50/40 text-sm text-[#0F172A] leading-relaxed focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Modal: Create / Edit Client */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="client-modal-title"
        >
          <form
            onSubmit={handleSubmitClient}
            className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 id="client-modal-title" className="text-base font-semibold text-[#0F172A]">
                {editingClient ? 'Editar cliente' : 'Nuevo cliente'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Cerrar"
                className="p-1 text-slate-400 hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Empresa / Organización *
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ej. Estudio Norte"
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Nombre de contacto *
                </label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Ej. Mariana López"
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mariana@estudionorte.com"
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Teléfono WhatsApp
                </label>
                <input
                  type="tel"
                  value={phoneWhatsapp}
                  onChange={(e) => setPhoneWhatsapp(e.target.value)}
                  placeholder="+54 9 11 5555-1234"
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm font-mono focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 px-3.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium"
              >
                {editingClient ? 'Guardar cambios' : 'Crear cliente'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
