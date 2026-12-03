import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { formatMoney } from '../../lib/format';
import { useFaro } from '../../store/FaroContext';
import { CatalogItem, Currency } from '../../types/faro';

export const CatalogView: React.FC = () => {
  const { catalog, workspace, createCatalogItem, updateCatalogItem, deleteCatalogItem, pushToast } =
    useFaro();

  const [search, setSearch] = useState('');
  const [currencyFilter, setCurrencyFilter] = useState<Currency | 'Todas'>('Todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [currency, setCurrency] = useState<Currency>(workspace.default_currency);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((item) => {
      if (currencyFilter !== 'Todas' && item.currency !== currencyFilter) return false;
      if (q) {
        return `${item.title} ${item.description}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [catalog, search, currencyFilter]);

  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setDescription('');
    setUnitPrice(0);
    setCurrency(workspace.default_currency);
    setModalOpen(true);
  };

  const openEditModal = (item: CatalogItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setDescription(item.description);
    setUnitPrice(item.unit_price);
    setCurrency(item.currency);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingItem) {
      updateCatalogItem(editingItem.id, {
        title: title.trim(),
        description: description.trim(),
        unit_price: Math.max(0, Number(unitPrice) || 0),
        currency,
      });
      pushToast({ title: 'Ítem del catálogo actualizado', tone: 'success' });
    } else {
      createCatalogItem({
        title: title.trim(),
        description: description.trim(),
        unit_price: Math.max(0, Number(unitPrice) || 0),
        currency,
      });
      pushToast({ title: 'Servicio agregado al catálogo', tone: 'success' });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">Catálogo</h1>
          <p className="text-sm text-slate-600 mt-1">
            Servicios y entregables reutilizables para armar presupuestos en menos de 3 minutos.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0F172A] self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nuevo servicio</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar servicio o descripción..."
            className="w-full h-9 pl-9 pr-3 rounded-md border border-slate-200 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center p-0.5 rounded-md bg-slate-100 border border-slate-200 self-start sm:self-auto">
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
      </div>

      {/* Catalog Table */}
      {filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
          <p className="text-sm font-semibold text-[#0F172A]">Sin ítems en esta vista</p>
          <p className="text-xs text-slate-500 mt-1">
            Guardá tus servicios frecuentes con su precio sugerido para insertarlos en un clic.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#0F172A] text-white text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Crear primer servicio</span>
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-5 pr-3">Servicio / Entregable</th>
                  <th className="py-3 px-3 text-right w-40">Precio sugerido</th>
                  <th className="py-3 px-3 text-right w-24">Moneda</th>
                  <th className="py-3 pl-3 pr-5 text-right w-28">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-5 pr-3 align-top">
                      <p className="text-sm font-medium text-[#0F172A]">{item.title}</p>
                      {item.description && (
                        <p className="text-xs text-slate-500 mt-0.5 max-w-2xl leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right align-top font-mono text-xs font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {formatMoney(item.unit_price, item.currency)}
                    </td>
                    <td className="py-3.5 px-3 text-right align-top font-mono text-xs text-slate-500">
                      {item.currency}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right align-top">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Editar ${item.title}`}
                          className="p-1.5 text-slate-500 hover:text-[#0F172A] rounded"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteCatalogItem(item.id);
                            pushToast({ title: 'Servicio eliminado del catálogo' });
                          }}
                          aria-label={`Eliminar ${item.title}`}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Create / Edit Catalog Item */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="catalog-modal-title"
        >
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 id="catalog-modal-title" className="text-base font-semibold text-[#0F172A]">
                {editingItem ? 'Editar servicio' : 'Nuevo servicio reutilizable'}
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
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Nombre *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Diseño UI & Sistema de Componentes"
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Descripción breve
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalle de entregables incluidos..."
                  className="w-full px-3 py-2 rounded-md border border-slate-200 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">Moneda</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as Currency)}
                    className="w-full h-9 px-3 rounded-md border border-slate-200 bg-white text-xs font-mono focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="USD">USD</option>
                    <option value="ARS">ARS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Precio unitario sugerido
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs font-mono tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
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
                {editingItem ? 'Guardar cambios' : 'Guardar servicio'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
