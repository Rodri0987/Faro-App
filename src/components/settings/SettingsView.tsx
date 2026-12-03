import React, { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useFaro } from '../../store/FaroContext';
import { Currency } from '../../types/faro';

export const SettingsView: React.FC = () => {
  const { workspace, updateWorkspace, resetDemoData, pushToast } = useFaro();

  const [businessName, setBusinessName] = useState(workspace.business_name);
  const [name, setName] = useState(workspace.name);
  const [email, setEmail] = useState(workspace.email);
  const [phoneWhatsapp, setPhoneWhatsapp] = useState(workspace.phone_whatsapp);
  const [location, setLocation] = useState(workspace.location);
  const [defaultCurrency, setDefaultCurrency] = useState<Currency>(workspace.default_currency);
  const [defaultValidityDays, setDefaultValidityDays] = useState(workspace.default_validity_days);
  const [defaultTerms, setDefaultTerms] = useState(workspace.default_terms);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateWorkspace({
      business_name: businessName.trim(),
      name: name.trim(),
      email: email.trim(),
      phone_whatsapp: phoneWhatsapp.trim(),
      location: location.trim(),
      default_currency: defaultCurrency,
      default_validity_days: Math.max(1, Math.min(90, Number(defaultValidityDays) || 10)),
      default_terms: defaultTerms,
    });
    pushToast({
      title: 'Configuración guardada',
      description: 'Se aplicará por defecto en tus próximos presupuestos y vista pública.',
      tone: 'success',
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">Configuración</h1>
        <p className="text-sm text-slate-600 mt-1">
          Identidad de tu estudio, moneda predeterminada y condiciones comerciales base.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">Perfil del workspace</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Nombre del estudio / marca
              </label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Tu nombre (emisor)
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                WhatsApp comercial
              </label>
              <input
                type="tel"
                value={phoneWhatsapp}
                onChange={(e) => setPhoneWhatsapp(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm font-mono focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Ubicación</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">Valores por defecto</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Moneda principal
              </label>
              <select
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value as Currency)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 bg-white text-xs font-mono focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="USD">USD (Dólares)</option>
                <option value="ARS">ARS (Pesos argentinos)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Validez sugerida (días corridos)
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={defaultValidityDays}
                onChange={(e) => setDefaultValidityDays(Number(e.target.value) || 10)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs font-mono tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              Condiciones comerciales predeterminadas
            </label>
            <textarea
              rows={5}
              value={defaultTerms}
              onChange={(e) => setDefaultTerms(e.target.value)}
              className="w-full px-3 py-2.5 rounded-md border border-slate-200 text-xs text-slate-700 leading-relaxed focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar configuración</span>
            </button>
          </div>
        </section>
      </form>

      <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0F172A]">Restaurar datos de ejemplo</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Vuelve el workspace al estado inicial con presupuestos, alertas y clientes de prueba.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 shrink-0 self-start sm:self-auto whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restaurar datos</span>
        </button>
      </section>
    </div>
  );
};
