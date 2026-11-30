import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedData } from '../data/seed';
import { computeTotals, generatePublicSlug, getCurrentVersion } from '../lib/format';
import {
  CatalogItem,
  Client,
  Currency,
  DeviceType,
  NotificationItem,
  Quote,
  QuoteLineItem,
  QuoteStoredStatus,
  QuoteVersion,
  TrackingEvent,
  Workspace,
} from '../types/faro';

const STORAGE_KEY = 'faro_mvp_state_v1';

interface PersistedState {
  workspace: Workspace;
  clients: Client[];
  catalog: CatalogItem[];
  quotes: Quote[];
  events: TrackingEvent[];
  notifications: NotificationItem[];
  dismissedAlertIds: string[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'default' | 'success' | 'warning';
}

export interface SaveQuotePayload {
  existingQuoteId?: string;
  createNewVersion?: boolean;
  client_id: string;
  title: string;
  currency: Currency;
  expires_at: string;
  items: QuoteLineItem[];
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  terms: string;
  publish: boolean;
}

interface FaroContextValue {
  workspace: Workspace;
  clients: Client[];
  catalog: CatalogItem[];
  quotes: Quote[];
  events: TrackingEvent[];
  notifications: NotificationItem[];
  dismissedAlertIds: string[];
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  updateWorkspace: (patch: Partial<Workspace>) => void;
  createClient: (
    data: Omit<Client, 'id' | 'workspace_id' | 'created_at' | 'private_notes'> & {
      private_notes?: string;
    }
  ) => Client;
  updateClient: (id: string, patch: Partial<Client>) => void;
  deleteClient: (id: string) => boolean;
  createCatalogItem: (item: Omit<CatalogItem, 'id' | 'workspace_id'>) => CatalogItem;
  updateCatalogItem: (id: string, patch: Partial<CatalogItem>) => void;
  deleteCatalogItem: (id: string) => void;
  saveQuote: (payload: SaveQuotePayload) => Quote;
  updateQuoteStatus: (quoteId: string, status: QuoteStoredStatus, approvedByName?: string) => void;
  recordClientView: (quoteId: string, device: DeviceType, city?: string) => void;
  submitClientApproval: (quoteId: string, approvedByName: string, device: DeviceType, city?: string) => void;
  submitClientAdjustment: (quoteId: string, commentText: string, device: DeviceType, city?: string) => void;
  dismissAlert: (alertId: string) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  resetDemoData: () => void;
}

const FaroContext = createContext<FaroContextValue | null>(null);

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && parsed.workspace && Array.isArray(parsed.quotes)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed
  }
  const seed = createSeedData();
  return {
    ...seed,
    dismissedAlertIds: [],
  };
}

function getNextQuoteCode(quotes: Quote[]): string {
  const maxNum = quotes.reduce((max, q) => {
    const match = q.code.match(/PR-(\d+)/);
    const num = match ? parseInt(match[1], 10) : 0;
    return Math.max(max, num);
  }, 40);
  return `PR-${String(maxNum + 1).padStart(3, '0')}`;
}

export const FaroProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Sync across tabs (e.g., if user opens /p/:slug in a separate tab)
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as PersistedState;
          if (parsed && parsed.workspace) {
            setState(parsed);
          }
        } catch {
          // Ignore invalid JSON
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3800);
    },
    [dismissToast]
  );

  const updateWorkspace = useCallback((patch: Partial<Workspace>) => {
    setState((prev) => ({
      ...prev,
      workspace: { ...prev.workspace, ...patch },
    }));
  }, []);

  const createClient = useCallback(
    (
      data: Omit<Client, 'id' | 'workspace_id' | 'created_at' | 'private_notes'> & {
        private_notes?: string;
      }
    ): Client => {
      const newClient: Client = {
        id: `cli_${Date.now()}`,
        workspace_id: state.workspace.id,
        company_name: data.company_name.trim(),
        contact_name: data.contact_name.trim(),
        email: data.email.trim(),
        phone_whatsapp: data.phone_whatsapp.trim(),
        private_notes: data.private_notes ?? '',
        created_at: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        clients: [newClient, ...prev.clients],
      }));
      return newClient;
    },
    [state.workspace.id]
  );

  const updateClient = useCallback((id: string, patch: Partial<Client>) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteClient = useCallback(
    (id: string) => {
      const hasQuotes = state.quotes.some((q) => q.client_id === id);
      if (hasQuotes) return false;
      setState((prev) => ({
        ...prev,
        clients: prev.clients.filter((c) => c.id !== id),
      }));
      return true;
    },
    [state.quotes]
  );

  const createCatalogItem = useCallback(
    (item: Omit<CatalogItem, 'id' | 'workspace_id'>): CatalogItem => {
      const newItem: CatalogItem = {
        ...item,
        id: `cat_${Date.now()}`,
        workspace_id: state.workspace.id,
      };
      setState((prev) => ({
        ...prev,
        catalog: [newItem, ...prev.catalog],
      }));
      return newItem;
    },
    [state.workspace.id]
  );

  const updateCatalogItem = useCallback((id: string, patch: Partial<CatalogItem>) => {
    setState((prev) => ({
      ...prev,
      catalog: prev.catalog.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }, []);

  const deleteCatalogItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      catalog: prev.catalog.filter((item) => item.id !== id),
    }));
  }, []);

  const saveQuote = useCallback((payload: SaveQuotePayload): Quote => {
    const now = new Date().toISOString();
    const totals = computeTotals(payload.items, payload.discount_type, payload.discount_value);
    let savedQuote!: Quote;

    setState((prev) => {
      if (payload.existingQuoteId) {
        const existing = prev.quotes.find((q) => q.id === payload.existingQuoteId);
        if (existing) {
          if (payload.createNewVersion) {
            const maxVersion = Math.max(...existing.versions.map((v) => v.version_number));
            const nextVersionNum = maxVersion + 1;
            const newVersionId = `qv_${existing.id}_${nextVersionNum}_${Date.now()}`;
            const newVersion: QuoteVersion = {
              id: newVersionId,
              quote_id: existing.id,
              version_number: nextVersionNum,
              items: payload.items,
              discount_type: payload.discount_type,
              discount_value: payload.discount_value,
              ...totals,
              terms: payload.terms,
              created_at: now,
            };

            const nextStatus: QuoteStoredStatus = payload.publish ? 'Enviado' : existing.status;
            const updated: Quote = {
              ...existing,
              client_id: payload.client_id,
              title: payload.title.trim(),
              currency: payload.currency,
              expires_at: payload.expires_at,
              status: nextStatus,
              current_version_id: newVersionId,
              versions: [...existing.versions, newVersion],
            };
            savedQuote = updated;

            const versionEvent: TrackingEvent = {
              id: `ev_${Date.now()}`,
              quote_id: existing.id,
              event_type: 'VERSION_CREATED',
              metadata: { version_number: nextVersionNum },
              created_at: now,
            };

            return {
              ...prev,
              quotes: prev.quotes.map((q) => (q.id === existing.id ? updated : q)),
              events: [versionEvent, ...prev.events],
            };
          } else {
            // Update current version in place (typically Borrador)
            const currentVer = getCurrentVersion(existing);
            const updatedVersion: QuoteVersion = {
              ...currentVer,
              items: payload.items,
              discount_type: payload.discount_type,
              discount_value: payload.discount_value,
              ...totals,
              terms: payload.terms,
            };

            const wasDraft = existing.status === 'Borrador';
            const nextStatus: QuoteStoredStatus =
              payload.publish && wasDraft ? 'Enviado' : existing.status;

            const updated: Quote = {
              ...existing,
              client_id: payload.client_id,
              title: payload.title.trim(),
              currency: payload.currency,
              expires_at: payload.expires_at,
              status: nextStatus,
              versions: existing.versions.map((v) =>
                v.id === updatedVersion.id ? updatedVersion : v
              ),
            };
            savedQuote = updated;

            const nextEvents =
              payload.publish && wasDraft
                ? [
                    {
                      id: `ev_${Date.now()}`,
                      quote_id: existing.id,
                      event_type: 'SENT' as const,
                      metadata: { version_number: updatedVersion.version_number },
                      created_at: now,
                    },
                    ...prev.events,
                  ]
                : prev.events;

            return {
              ...prev,
              quotes: prev.quotes.map((q) => (q.id === existing.id ? updated : q)),
              events: nextEvents,
            };
          }
        }
      }

      // Brand new quote
      const quoteId = `q_${Date.now()}`;
      const versionId = `qv_${quoteId}_1`;
      const code = getNextQuoteCode(prev.quotes);
      const newVersion: QuoteVersion = {
        id: versionId,
        quote_id: quoteId,
        version_number: 1,
        items: payload.items,
        discount_type: payload.discount_type,
        discount_value: payload.discount_value,
        ...totals,
        terms: payload.terms,
        created_at: now,
      };

      const newQuote: Quote = {
        id: quoteId,
        workspace_id: prev.workspace.id,
        client_id: payload.client_id,
        code,
        title: payload.title.trim(),
        public_slug: generatePublicSlug(),
        status: payload.publish ? 'Enviado' : 'Borrador',
        currency: payload.currency,
        expires_at: payload.expires_at,
        created_at: now,
        current_version_id: versionId,
        versions: [newVersion],
      };
      savedQuote = newQuote;

      const nextEvents = payload.publish
        ? [
            {
              id: `ev_${Date.now()}`,
              quote_id: quoteId,
              event_type: 'SENT' as const,
              metadata: { version_number: 1 },
              created_at: now,
            },
            ...prev.events,
          ]
        : prev.events;

      return {
        ...prev,
        quotes: [newQuote, ...prev.quotes],
        events: nextEvents,
      };
    });

    return savedQuote;
  }, []);

  const updateQuoteStatus = useCallback(
    (quoteId: string, status: QuoteStoredStatus, approvedByName?: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.quotes.find((q) => q.id === quoteId);
        if (!target) return prev;
        const client = prev.clients.find((c) => c.id === target.client_id);

        const updatedQuotes = prev.quotes.map((q) =>
          q.id === quoteId
            ? {
                ...q,
                status,
                approved_at: status === 'Aprobado' ? now : q.approved_at,
                approved_by_name:
                  status === 'Aprobado'
                    ? approvedByName || client?.contact_name || 'Aprobado manualmente'
                    : q.approved_by_name,
              }
            : q
        );

        const nextEvents =
          status === 'Aprobado'
            ? [
                {
                  id: `ev_${Date.now()}`,
                  quote_id: quoteId,
                  event_type: 'APPROVED' as const,
                  metadata: {
                    approved_by_name:
                      approvedByName || client?.contact_name || 'Confirmación manual del emisor',
                  },
                  created_at: now,
                },
                ...prev.events,
              ]
            : prev.events;

        return {
          ...prev,
          quotes: updatedQuotes,
          events: nextEvents,
        };
      });
    },
    []
  );

  const recordClientView = useCallback(
    (quoteId: string, device: DeviceType, city = 'Buenos Aires') => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.quotes.find((q) => q.id === quoteId);
        if (!target) return prev;
        const client = prev.clients.find((c) => c.id === target.client_id);

        const newEvent: TrackingEvent = {
          id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          quote_id: quoteId,
          event_type: 'VIEWED',
          metadata: { device, city },
          created_at: now,
        };

        const nextQuotes = prev.quotes.map((q) => {
          if (q.id !== quoteId) return q;
          // State Machine: Enviado -> Visto automatically on first view
          if (q.status === 'Enviado') {
            return { ...q, status: 'Visto' as const };
          }
          return q;
        });

        const notification: NotificationItem = {
          id: `ntf_${Date.now()}`,
          quoteId: target.id,
          quoteCode: target.code,
          type: 'VIEWED',
          title: `${client?.company_name ?? 'El cliente'} abrió ${target.code}`,
          description: `Lectura registrada desde ${device} (${city}).`,
          created_at: now,
          read: false,
        };

        return {
          ...prev,
          quotes: nextQuotes,
          events: [newEvent, ...prev.events],
          notifications: [notification, ...prev.notifications].slice(0, 20),
        };
      });
    },
    []
  );

  const submitClientApproval = useCallback(
    (quoteId: string, approvedByName: string, device: DeviceType, city = 'Buenos Aires') => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.quotes.find((q) => q.id === quoteId);
        if (!target) return prev;
        const client = prev.clients.find((c) => c.id === target.client_id);

        const newEvent: TrackingEvent = {
          id: `ev_${Date.now()}`,
          quote_id: quoteId,
          event_type: 'APPROVED',
          metadata: { device, city, approved_by_name: approvedByName.trim() },
          created_at: now,
        };

        const notification: NotificationItem = {
          id: `ntf_${Date.now()}`,
          quoteId: target.id,
          quoteCode: target.code,
          type: 'APPROVED',
          title: `${client?.company_name ?? 'Cliente'} aprobó ${target.code}`,
          description: `Confirmado por ${approvedByName.trim()} desde el link público.`,
          created_at: now,
          read: false,
        };

        return {
          ...prev,
          quotes: prev.quotes.map((q) =>
            q.id === quoteId
              ? {
                  ...q,
                  status: 'Aprobado',
                  approved_at: now,
                  approved_by_name: approvedByName.trim(),
                }
              : q
          ),
          events: [newEvent, ...prev.events],
          notifications: [notification, ...prev.notifications].slice(0, 20),
        };
      });
    },
    []
  );

  const submitClientAdjustment = useCallback(
    (quoteId: string, commentText: string, device: DeviceType, city = 'Buenos Aires') => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.quotes.find((q) => q.id === quoteId);
        if (!target) return prev;
        const client = prev.clients.find((c) => c.id === target.client_id);

        const newEvent: TrackingEvent = {
          id: `ev_${Date.now()}`,
          quote_id: quoteId,
          event_type: 'ADJUSTMENT_REQUESTED',
          metadata: { device, city, comment_text: commentText.trim() },
          created_at: now,
        };

        const notification: NotificationItem = {
          id: `ntf_${Date.now()}`,
          quoteId: target.id,
          quoteCode: target.code,
          type: 'ADJUSTMENT_REQUESTED',
          title: `${client?.company_name ?? 'Cliente'} solicitó ajuste en ${target.code}`,
          description: `“${commentText.trim().slice(0, 90)}${commentText.trim().length > 90 ? '…' : ''}”`,
          created_at: now,
          read: false,
        };

        return {
          ...prev,
          quotes: prev.quotes.map((q) =>
            q.id === quoteId ? { ...q, status: 'Ajuste pedido' } : q
          ),
          events: [newEvent, ...prev.events],
          notifications: [notification, ...prev.notifications].slice(0, 20),
        };
      });
    },
    []
  );

  const dismissAlert = useCallback((alertId: string) => {
    setState((prev) => ({
      ...prev,
      dismissedAlertIds: prev.dismissedAlertIds.includes(alertId)
        ? prev.dismissedAlertIds
        : [...prev.dismissedAlertIds, alertId],
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedData();
    setState({ ...fresh, dismissedAlertIds: [] });
    pushToast({
      title: 'Datos de demostración restaurados',
      description: 'Se reiniciaron los presupuestos, clientes y eventos de ejemplo.',
    });
  }, [pushToast]);

  const value = useMemo<FaroContextValue>(
    () => ({
      workspace: state.workspace,
      clients: state.clients,
      catalog: state.catalog,
      quotes: state.quotes,
      events: state.events,
      notifications: state.notifications,
      dismissedAlertIds: state.dismissedAlertIds,
      toasts,
      pushToast,
      dismissToast,
      updateWorkspace,
      createClient,
      updateClient,
      deleteClient,
      createCatalogItem,
      updateCatalogItem,
      deleteCatalogItem,
      saveQuote,
      updateQuoteStatus,
      recordClientView,
      submitClientApproval,
      submitClientAdjustment,
      dismissAlert,
      markAllNotificationsRead,
      markNotificationRead,
      resetDemoData,
    }),
    [
      state,
      toasts,
      pushToast,
      dismissToast,
      updateWorkspace,
      createClient,
      updateClient,
      deleteClient,
      createCatalogItem,
      updateCatalogItem,
      deleteCatalogItem,
      saveQuote,
      updateQuoteStatus,
      recordClientView,
      submitClientApproval,
      submitClientAdjustment,
      dismissAlert,
      markAllNotificationsRead,
      markNotificationRead,
      resetDemoData,
    ]
  );

  return <FaroContext.Provider value={value}>{children}</FaroContext.Provider>;
};

export function useFaro(): FaroContextValue {
  const ctx = useContext(FaroContext);
  if (!ctx) {
    throw new Error('useFaro debe utilizarse dentro de FaroProvider');
  }
  return ctx;
}
