import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCheck,
  FileText,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { formatRelativeTime } from '../../lib/format';
import { useFaro } from '../../store/FaroContext';
import { AppSection } from '../../types/faro';

interface AppShellProps {
  activeSection: AppSection;
  breadcrumb: string[];
  onNavigate: (section: AppSection) => void;
  onNewQuote: () => void;
  onOpenQuoteById: (quoteId: string) => void;
  hidePrimaryAction?: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'inicio', label: 'Inicio', icon: LayoutDashboard },
  { id: 'presupuestos', label: 'Presupuestos', icon: FileText },
  { id: 'clientes', label: 'Clientes', icon: Users },
  { id: 'catalogo', label: 'Catálogo', icon: BookOpen },
  { id: 'configuracion', label: 'Configuración', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeSection,
  breadcrumb,
  onNavigate,
  onNewQuote,
  onOpenQuoteById,
  hidePrimaryAction = false,
  children,
}) => {
  const { workspace, notifications, markAllNotificationsRead, markNotificationRead } = useFaro();
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  const handleNavClick = (id: AppSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand mark */}
      <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('inicio')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 rounded"
        >
          <span className="w-7 h-7 rounded-md bg-[#0F172A] text-white flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="w-4 h-4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3v3" />
              <path d="M9 6h6l1 15H8L9 6Z" />
              <path d="M6 21h12" />
              <path d="M15 9l5-2" />
              <path d="M15 11l5 1" />
            </svg>
          </span>
          <span className="font-semibold text-[17px] tracking-tight text-[#0F172A] font-[var(--font-display)] whitespace-nowrap">
            Faro
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded"
          aria-label="Cerrar menú"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Navegación principal" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-slate-100 text-[#0F172A]'
                  : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-50'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#1D4ED8]' : 'text-slate-400'}`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Workspace profile footer */}
      <div className="p-3 border-t border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('configuracion')}
          className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-slate-50 transition-colors text-left"
        >
          {workspace.avatar_url && !avatarBroken ? (
            <img
              src={workspace.avatar_url}
              alt={workspace.name}
              referrerPolicy="no-referrer"
              onError={() => setAvatarBroken(true)}
              className="w-8 h-8 rounded-md object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <span className="w-8 h-8 rounded-md bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {workspace.name
                .split(' ')
                .map((w) => w[0])
                .slice(0, 2)
                .join('')}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#0F172A] truncate leading-tight">
              {workspace.business_name}
            </p>
            <p className="text-xs text-slate-500 truncate mt-0.5">{workspace.name}</p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 fixed inset-y-0 left-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-[264px] max-w-[85vw] h-full z-10">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[248px]">
        {/* Contextual Top Bar */}
        <header className="sticky top-0 z-20 h-14 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegación"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Ruta actual" className="flex items-center gap-2 text-sm min-w-0">
              {breadcrumb.map((crumb, idx) => {
                const isLast = idx === breadcrumb.length - 1;
                return (
                  <React.Fragment key={`${crumb}-${idx}`}>
                    {idx > 0 && (
                      <span className="text-slate-300 select-none" aria-hidden="true">
                        /
                      </span>
                    )}
                    <span
                      className={`truncate ${
                        isLast ? 'font-semibold text-[#0F172A]' : 'text-slate-500'
                      }`}
                    >
                      {crumb}
                    </span>
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Notification Bell Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={`Notificaciones${unreadCount > 0 ? `, ${unreadCount} sin leer` : ''}`}
                aria-expanded={notifOpen}
                className="relative h-9 w-9 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-[#0F172A] hover:bg-slate-50 transition-colors flex items-center justify-center"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded bg-[#1D4ED8] text-white text-[10px] font-mono font-semibold tabular-nums flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F172A]">Notificaciones</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-blue-800 whitespace-nowrap"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Marcar todo leído
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-sm text-slate-500">
                        Sin notificaciones por el momento.
                      </div>
                    ) : (
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(item.id);
                            setNotifOpen(false);
                            onOpenQuoteById(item.quoteId);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex flex-col gap-1 ${
                            !item.read ? 'bg-blue-50/40' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#0F172A] truncate">
                              {item.title}
                            </span>
                            <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                              {formatRelativeTime(item.created_at)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {!hidePrimaryAction && (
              <button
                type="button"
                onClick={onNewQuote}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Nuevo presupuesto</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
};
