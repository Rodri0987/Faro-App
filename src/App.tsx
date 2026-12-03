import React, { useEffect, useState } from 'react';
import { CatalogView } from './components/catalog/CatalogView';
import { ClientsView } from './components/clients/ClientsView';
import { DashboardView } from './components/dashboard/DashboardView';
import { AppShell } from './components/layout/AppShell';
import { PublicQuoteView } from './components/public/PublicQuoteView';
import { FollowUpModal } from './components/quotes/FollowUpModal';
import { QuoteBuilderView } from './components/quotes/QuoteBuilderView';
import { QuotesPipelineView } from './components/quotes/QuotesPipelineView';
import { QuoteTrackingSheet } from './components/quotes/QuoteTrackingSheet';
import { SettingsView } from './components/settings/SettingsView';
import { ToastContainer } from './components/ui/ToastContainer';
import { FaroProvider } from './store/FaroContext';
import { AppSection, Quote, QuoteDisplayStatus } from './types/faro';

function extractPublicSlugFromPath(): string | null {
  const match = window.location.pathname.match(/^\/p\/([^/]+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}

const SECTION_LABELS: Record<AppSection, string> = {
  inicio: 'Inicio',
  presupuestos: 'Presupuestos',
  clientes: 'Clientes',
  catalogo: 'Catálogo',
  configuracion: 'Configuración',
};

const FaroWorkspaceApp: React.FC = () => {
  const [standaloneSlug, setStandaloneSlug] = useState<string | null>(() =>
    extractPublicSlugFromPath()
  );
  const [publicPreview, setPublicPreview] = useState<{
    slug: string;
    mode: 'issuer' | 'client';
  } | null>(null);

  const [activeSection, setActiveSection] = useState<AppSection>('inicio');
  const [pipelineStatusFilter, setPipelineStatusFilter] = useState<QuoteDisplayStatus | 'Todos'>(
    'Todos'
  );
  const [pipelineResetKey, setPipelineResetKey] = useState(0);

  const [builderState, setBuilderState] = useState<{
    open: boolean;
    quote: Quote | null;
    newVersion: boolean;
  }>({ open: false, quote: null, newVersion: false });

  const [activeSheetQuoteId, setActiveSheetQuoteId] = useState<string | null>(null);
  const [followUpQuoteId, setFollowUpQuoteId] = useState<string | null>(null);

  useEffect(() => {
    const onPopState = () => {
      setStandaloneSlug(extractPublicSlugFromPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Direct /p/:slug route -> renders Frictionless Public Client View immediately
  if (standaloneSlug) {
    return (
      <>
        <PublicQuoteView
          slug={standaloneSlug}
          initialMode="client"
          isStandaloneRoute={true}
          onExitToDashboard={() => {
            window.history.pushState({}, '', '/');
            setStandaloneSlug(null);
          }}
        />
        <ToastContainer />
      </>
    );
  }

  // In-app Public Preview / Client Simulation
  if (publicPreview) {
    return (
      <>
        <PublicQuoteView
          slug={publicPreview.slug}
          initialMode={publicPreview.mode}
          isStandaloneRoute={false}
          onExitToDashboard={() => setPublicPreview(null)}
        />
        <ToastContainer />
      </>
    );
  }

  const openNewQuote = () => {
    setActiveSheetQuoteId(null);
    setActiveSection('presupuestos');
    setBuilderState({ open: true, quote: null, newVersion: false });
  };

  const openEditDraft = (quote: Quote) => {
    setActiveSheetQuoteId(null);
    setActiveSection('presupuestos');
    setBuilderState({ open: true, quote, newVersion: false });
  };

  const openCreateNewVersion = (quote: Quote) => {
    setActiveSheetQuoteId(null);
    setActiveSection('presupuestos');
    setBuilderState({ open: true, quote, newVersion: true });
  };

  const handleNavigate = (section: AppSection) => {
    setBuilderState({ open: false, quote: null, newVersion: false });
    if (section === 'presupuestos') {
      setPipelineStatusFilter('Todos');
      setPipelineResetKey((k) => k + 1);
    }
    setActiveSection(section);
  };

  const handleGoToPipelineWithFilter = (status?: QuoteDisplayStatus) => {
    setBuilderState({ open: false, quote: null, newVersion: false });
    setPipelineStatusFilter(status ?? 'Todos');
    setPipelineResetKey((k) => k + 1);
    setActiveSection('presupuestos');
  };

  const breadcrumb = builderState.open
    ? [
        'Faro',
        'Presupuestos',
        builderState.newVersion && builderState.quote
          ? `Nueva versión · ${builderState.quote.code}`
          : builderState.quote
            ? `Editar ${builderState.quote.code}`
            : 'Nuevo presupuesto',
      ]
    : ['Faro', SECTION_LABELS[activeSection]];

  return (
    <>
      <AppShell
        activeSection={activeSection}
        breadcrumb={breadcrumb}
        onNavigate={handleNavigate}
        onNewQuote={openNewQuote}
        onOpenQuoteById={(id) => setActiveSheetQuoteId(id)}
        hidePrimaryAction={builderState.open}
      >
        {builderState.open ? (
          <QuoteBuilderView
            editingQuote={builderState.quote}
            creatingNewVersion={builderState.newVersion}
            onCancel={() => setBuilderState({ open: false, quote: null, newVersion: false })}
            onSaved={(savedQuote) => {
              setBuilderState({ open: false, quote: null, newVersion: false });
              setActiveSection('presupuestos');
              setActiveSheetQuoteId(savedQuote.id);
            }}
          />
        ) : activeSection === 'inicio' ? (
          <DashboardView
            onOpenQuote={(id) => setActiveSheetQuoteId(id)}
            onOpenFollowUp={(id) => setFollowUpQuoteId(id)}
            onGoToPipelineWithFilter={handleGoToPipelineWithFilter}
            onNewQuote={openNewQuote}
          />
        ) : activeSection === 'presupuestos' ? (
          <QuotesPipelineView
            key={pipelineResetKey}
            initialStatusFilter={pipelineStatusFilter}
            onOpenQuote={(id) => setActiveSheetQuoteId(id)}
            onOpenFollowUp={(id) => setFollowUpQuoteId(id)}
            onNewQuote={openNewQuote}
          />
        ) : activeSection === 'clientes' ? (
          <ClientsView onOpenQuote={(id) => setActiveSheetQuoteId(id)} />
        ) : activeSection === 'catalogo' ? (
          <CatalogView />
        ) : (
          <SettingsView />
        )}
      </AppShell>

      <QuoteTrackingSheet
        quoteId={activeSheetQuoteId}
        onClose={() => setActiveSheetQuoteId(null)}
        onOpenFollowUp={(id) => setFollowUpQuoteId(id)}
        onEditDraft={openEditDraft}
        onCreateNewVersion={openCreateNewVersion}
        onOpenPublicView={(slug, mode) => {
          setActiveSheetQuoteId(null);
          setPublicPreview({ slug, mode });
        }}
      />

      <FollowUpModal
        quoteId={followUpQuoteId}
        onClose={() => setFollowUpQuoteId(null)}
      />

      <ToastContainer />
    </>
  );
};

export default function App() {
  return (
    <FaroProvider>
      <FaroWorkspaceApp />
    </FaroProvider>
  );
}
