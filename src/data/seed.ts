import {
  CatalogItem,
  Client,
  NotificationItem,
  Quote,
  TrackingEvent,
  Workspace,
} from '../types/faro';

function isoOffset(daysOffset: number, hoursOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(d.getHours() + hoursOffset);
  return d.toISOString();
}

function dateOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

export interface FaroSeedData {
  workspace: Workspace;
  clients: Client[];
  catalog: CatalogItem[];
  quotes: Quote[];
  events: TrackingEvent[];
  notifications: NotificationItem[];
}

export function createSeedData(): FaroSeedData {
  const workspace: Workspace = {
    id: 'ws_nexo_01',
    name: 'Julián Morales',
    role: 'Director de Producto',
    business_name: 'Estudio Nexo Digital',
    email: 'julian@estudionexo.com.ar',
    phone_whatsapp: '+54 9 11 5482-3910',
    location: 'Buenos Aires, Argentina',
    logo_url: '',
    avatar_url: '/src/assets/images/avatar_founder_julian_1795994316866.jpg',
    default_currency: 'USD',
    default_validity_days: 10,
    default_terms:
      '• Forma de pago: 50% al aprobar la propuesta para reservar agenda y 50% contra entrega final.\n• Plazo estimado: sujeto a entrega de materiales e insumos por parte del cliente.\n• Revisiones: incluye hasta 2 rondas de ajustes por entregable.\n• Los valores no incluyen impuestos locales ni costos de licencias o servidores de terceros.',
  };

  const clients: Client[] = [
    {
      id: 'cli_01',
      workspace_id: workspace.id,
      company_name: 'Bodega Altos del Valle',
      contact_name: 'Camila Echeverría',
      email: 'camila@altosdelvalle.com.ar',
      phone_whatsapp: '+54 9 261 482-9104',
      private_notes:
        'Decide junto a su socio Federico los días martes. Prefiere presupuestos en USD cerrados por hito. Muy puntuales con el anticipo.',
      created_at: isoOffset(-160),
    },
    {
      id: 'cli_02',
      workspace_id: workspace.id,
      company_name: 'Clínica Dental Belgrano',
      contact_name: 'Dr. Martín Salgado',
      email: 'msalgado@clinicabelgrano.com.ar',
      phone_whatsapp: '+54 9 11 6320-1180',
      private_notes:
        'Suele pedir ajustes de alcance para dividir el proyecto en 2 fases. Responde más rápido por WhatsApp después de las 17 hs.',
      created_at: isoOffset(-135),
    },
    {
      id: 'cli_03',
      workspace_id: workspace.id,
      company_name: 'Kova Logística',
      contact_name: 'Luciana Ferreyra',
      email: 'lferreyra@kovalogistica.com',
      phone_whatsapp: '+54 9 11 4918-7742',
      private_notes:
        'Cliente recurrente de alto valor. Requiere orden de compra interna tras aprobar el link público.',
      created_at: isoOffset(-190),
    },
    {
      id: 'cli_04',
      workspace_id: workspace.id,
      company_name: 'Aroma Tostadores',
      contact_name: 'Tomás Quiroga',
      email: 'tomas@aromatostadores.com.ar',
      phone_whatsapp: '+54 9 351 504-8821',
      private_notes:
        'Operan en pesos argentinos. Interesados en rediseñar tienda online antes de la campaña de fin de año.',
      created_at: isoOffset(-95),
    },
    {
      id: 'cli_05',
      workspace_id: workspace.id,
      company_name: 'Estudio Arquitectónico Sur',
      contact_name: 'Arq. Valeria Méndez',
      email: 'valeria@estudiosur.arq.ar',
      phone_whatsapp: '+54 9 11 5890-2214',
      private_notes:
        'Exigentes con la tipografía y el portfolio visual. Referidos por Camila de Altos del Valle.',
      created_at: isoOffset(-48),
    },
    {
      id: 'cli_06',
      workspace_id: workspace.id,
      company_name: 'FinanzApp LATAM',
      contact_name: 'Diego Santoro',
      email: 'dsantoro@finanzapp.io',
      phone_whatsapp: '+54 9 11 3844-0912',
      private_notes:
        'Startup fintech en etapa seed. Evalúan sumar un sprint mensual de UX Research.',
      created_at: isoOffset(-115),
    },
  ];

  const catalog: CatalogItem[] = [
    {
      id: 'cat_01',
      workspace_id: workspace.id,
      title: 'Discovery & Arquitectura UX',
      description:
        'Auditoría de producto, entrevistas con usuarios clave, arquitectura de información y flujos principales en FigJam.',
      unit_price: 1200,
      currency: 'USD',
    },
    {
      id: 'cat_02',
      workspace_id: workspace.id,
      title: 'Diseño UI & Sistema de Componentes',
      description:
        'Diseño en alta fidelidad desktop y mobile en Figma con librería de tokens, componentes reutilizables y prototipo navegable.',
      unit_price: 2200,
      currency: 'USD',
    },
    {
      id: 'cat_03',
      workspace_id: workspace.id,
      title: 'Desarrollo Frontend Next.js + Tailwind',
      description:
        'Maquetación responsive, animaciones fluidas, integración de CMS/APIs, SEO técnico y optimización Core Web Vitals.',
      unit_price: 2600,
      currency: 'USD',
    },
    {
      id: 'cat_04',
      workspace_id: workspace.id,
      title: 'Identidad Visual & Manual de Marca',
      description:
        'Logotipo, sistema tipográfico, paleta cromática, aplicaciones digitales y guía de uso en formato editable.',
      unit_price: 1450000,
      currency: 'ARS',
    },
    {
      id: 'cat_05',
      workspace_id: workspace.id,
      title: 'Landing Page de Conversión',
      description:
        'Diseño y desarrollo de página orientada a captación de leads con analítica configurada y formularios integrados.',
      unit_price: 980000,
      currency: 'ARS',
    },
    {
      id: 'cat_06',
      workspace_id: workspace.id,
      title: 'Consultoría UX / Revisión Heurística',
      description:
        'Diagnóstico accionable de fricciones de conversión en flujos críticos con informe priorizado y sesión de cierre.',
      unit_price: 650,
      currency: 'USD',
    },
  ];

  const quotes: Quote[] = [
    // 1. Visto con 3 aperturas en últimas 24hs -> Dispara Alerta Inteligente #1
    {
      id: 'q_048',
      workspace_id: workspace.id,
      client_id: 'cli_05',
      code: 'PR-048',
      title: 'Rediseño Web Institucional y Portfolio Interactivo',
      public_slug: 'f9a4b2c8-7e11-4d93-a8c1-9023e54f81a2',
      status: 'Visto',
      currency: 'USD',
      expires_at: dateOffset(6),
      created_at: isoOffset(-3),
      current_version_id: 'qv_048_1',
      versions: [
        {
          id: 'qv_048_1',
          quote_id: 'q_048',
          version_number: 1,
          items: [
            {
              id: 'li_48_1',
              title: 'Discovery & Arquitectura UX',
              description:
                'Definición de estructura de obras, taxonomía por tipología arquitectónica y wireframes desktop/mobile.',
              qty: 1,
              unit_price: 1200,
            },
            {
              id: 'li_48_2',
              title: 'Diseño UI & Sistema de Componentes',
              description:
                'Dirección de arte editorial, fichas de proyecto a pantalla completa y librería de componentes en Figma.',
              qty: 1,
              unit_price: 2200,
            },
            {
              id: 'li_48_3',
              title: 'Desarrollo Frontend Next.js + CMS',
              description:
                'Implementación en Next.js con gestor autoadministrable de obras, optimización de imágenes y SEO.',
              qty: 1,
              unit_price: 2400,
            },
          ],
          discount_type: 'percent',
          discount_value: 5,
          subtotal_amount: 5800,
          discount_amount: 290,
          total_amount: 5510,
          terms: workspace.default_terms,
          created_at: isoOffset(-3),
        },
      ],
    },
    // 2. Por vencer (<= 48hs) -> Dispara Alerta Inteligente #2
    {
      id: 'q_047',
      workspace_id: workspace.id,
      client_id: 'cli_01',
      code: 'PR-047',
      title: 'Plataforma de Reservas de Enoturismo y Catas',
      public_slug: 'c18e3b91-42fa-4b10-9c71-22a0f11b7e40',
      status: 'Visto',
      currency: 'USD',
      expires_at: dateOffset(1),
      created_at: isoOffset(-8),
      current_version_id: 'qv_047_1',
      versions: [
        {
          id: 'qv_047_1',
          quote_id: 'q_047',
          version_number: 1,
          items: [
            {
              id: 'li_47_1',
              title: 'Diseño UX/UI Flujo de Reserva Multi-idioma',
              description:
                'Experiencia de selección de experiencias, calendario de disponibilidad y confirmación en ES/EN/PT.',
              qty: 1,
              unit_price: 2400,
            },
            {
              id: 'li_47_2',
              title: 'Integración Frontend + Panel de Cupos',
              description:
                'Desarrollo web responsive con vista rápida de cupos disponibles y envío automático de comprobante.',
              qty: 1,
              unit_price: 2100,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 4500,
          discount_amount: 0,
          total_amount: 4500,
          terms: workspace.default_terms,
          created_at: isoOffset(-8),
        },
      ],
    },
    // 3. Ajuste pedido (con historial v1 -> v2 listo para crear o revisar)
    {
      id: 'q_046',
      workspace_id: workspace.id,
      client_id: 'cli_02',
      code: 'PR-046',
      title: 'Sistema de Turnos Online y Portal de Pacientes',
      public_slug: '84d91a03-65c2-4ef2-b107-79d2a1c409eb',
      status: 'Ajuste pedido',
      currency: 'USD',
      expires_at: dateOffset(5),
      created_at: isoOffset(-6),
      current_version_id: 'qv_046_2',
      versions: [
        {
          id: 'qv_046_1',
          quote_id: 'q_046',
          version_number: 1,
          items: [
            {
              id: 'li_46_1a',
              title: 'Diseño UX/UI Portal de Pacientes',
              description: 'Flujo completo de agenda, historial clínico resumido y recordatorios.',
              qty: 1,
              unit_price: 2600,
            },
            {
              id: 'li_46_1b',
              title: 'Desarrollo Web Responsive',
              description: 'Frontend completo con panel de recepción.',
              qty: 1,
              unit_price: 3200,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 5800,
          discount_amount: 0,
          total_amount: 5800,
          terms: workspace.default_terms,
          created_at: isoOffset(-6),
        },
        {
          id: 'qv_046_2',
          quote_id: 'q_046',
          version_number: 2,
          items: [
            {
              id: 'li_46_2a',
              title: 'Fase 1: Diseño UX/UI Turnero Inteligente',
              description:
                'Reserva en 3 pasos por especialidad y profesional, optimizado para mobile.',
              qty: 1,
              unit_price: 1800,
            },
            {
              id: 'li_46_2b',
              title: 'Fase 1: Implementación Frontend & WhatsApp',
              description:
                'Integración de agenda y confirmación automática por mensaje.',
              qty: 1,
              unit_price: 2100,
            },
          ],
          discount_type: 'fixed',
          discount_value: 150,
          subtotal_amount: 3900,
          discount_amount: 150,
          total_amount: 3750,
          terms: workspace.default_terms,
          created_at: isoOffset(-2),
        },
      ],
    },
    // 4. Enviado (0 lecturas) en ARS
    {
      id: 'q_045',
      workspace_id: workspace.id,
      client_id: 'cli_04',
      code: 'PR-045',
      title: 'Rediseño Tienda Online y Suscripción de Café',
      public_slug: '3e7a9012-1b84-49d0-94c3-5f20a88b12de',
      status: 'Enviado',
      currency: 'ARS',
      expires_at: dateOffset(8),
      created_at: isoOffset(-1),
      current_version_id: 'qv_045_1',
      versions: [
        {
          id: 'qv_045_1',
          quote_id: 'q_045',
          version_number: 1,
          items: [
            {
              id: 'li_45_1',
              title: 'Identidad Digital & Kit E-commerce',
              description:
                'Renovación de sistema visual para catálogo, fichas de molienda y banners de campaña.',
              qty: 1,
              unit_price: 1450000,
            },
            {
              id: 'li_45_2',
              title: 'Landing de Suscripción Mensual',
              description:
                'Selector interactivo de perfil de tueste, frecuencia de envío y calculadora de ahorro.',
              qty: 1,
              unit_price: 980000,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 2430000,
          discount_amount: 0,
          total_amount: 2430000,
          terms: workspace.default_terms,
          created_at: isoOffset(-1),
        },
      ],
    },
    // 5. Aprobado este mes (USD)
    {
      id: 'q_044',
      workspace_id: workspace.id,
      client_id: 'cli_03',
      code: 'PR-044',
      title: 'Dashboard Operativo de Flota y Despachos',
      public_slug: '72b14cd9-98f2-4a22-8f61-103ae99b4c11',
      status: 'Aprobado',
      currency: 'USD',
      expires_at: dateOffset(12),
      created_at: isoOffset(-11),
      approved_at: isoOffset(-4),
      approved_by_name: 'Luciana Ferreyra',
      current_version_id: 'qv_044_1',
      versions: [
        {
          id: 'qv_044_1',
          quote_id: 'q_044',
          version_number: 1,
          items: [
            {
              id: 'li_44_1',
              title: 'Discovery & Arquitectura UX',
              description: 'Mapeo de flujo de coordinadores de tráfico y KPIs operativos.',
              qty: 1,
              unit_price: 1400,
            },
            {
              id: 'li_44_2',
              title: 'Diseño UI & Sistema de Componentes',
              description:
                'Tableros de seguimiento, filtros de flota, alertas de desvío y librería en Figma.',
              qty: 1,
              unit_price: 3200,
            },
            {
              id: 'li_44_3',
              title: 'Handoff Técnico & QA de Implementación',
              description: 'Acompañamiento a equipo frontend durante 2 sprints.',
              qty: 2,
              unit_price: 900,
            },
          ],
          discount_type: 'fixed',
          discount_value: 200,
          subtotal_amount: 6400,
          discount_amount: 200,
          total_amount: 6200,
          terms: workspace.default_terms,
          created_at: isoOffset(-11),
        },
      ],
    },
    // 6. Aprobado este mes (USD) #2
    {
      id: 'q_043',
      workspace_id: workspace.id,
      client_id: 'cli_06',
      code: 'PR-043',
      title: 'Auditoría UX de Onboarding y Activación Mobile',
      public_slug: 'b902f4d1-3c87-41b4-ae65-672c0091ed30',
      status: 'Aprobado',
      currency: 'USD',
      expires_at: dateOffset(4),
      created_at: isoOffset(-18),
      approved_at: isoOffset(-12),
      approved_by_name: 'Diego Santoro',
      current_version_id: 'qv_043_1',
      versions: [
        {
          id: 'qv_043_1',
          quote_id: 'q_043',
          version_number: 1,
          items: [
            {
              id: 'li_43_1',
              title: 'Consultoría UX / Revisión Heurística',
              description: 'Análisis completo de embudo KYC, pruebas con 6 usuarios y reporte.',
              qty: 2,
              unit_price: 850,
            },
            {
              id: 'li_43_2',
              title: 'Rediseño de Pantallas Críticas',
              description: 'Propuesta rediseñada de los 8 pasos con mayor abandono.',
              qty: 1,
              unit_price: 1500,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 3200,
          discount_amount: 0,
          total_amount: 3200,
          terms: workspace.default_terms,
          created_at: isoOffset(-18),
        },
      ],
    },
    // 7. Aprobado este mes (ARS)
    {
      id: 'q_042',
      workspace_id: workspace.id,
      client_id: 'cli_04',
      code: 'PR-042',
      title: 'Landing Campaña Mayorista Café de Especialidad',
      public_slug: '6f239d10-81bc-4e92-88a5-4c00b1e2349a',
      status: 'Aprobado',
      currency: 'ARS',
      expires_at: dateOffset(2),
      created_at: isoOffset(-21),
      approved_at: isoOffset(-15),
      approved_by_name: 'Tomás Quiroga',
      current_version_id: 'qv_042_1',
      versions: [
        {
          id: 'qv_042_1',
          quote_id: 'q_042',
          version_number: 1,
          items: [
            {
              id: 'li_42_1',
              title: 'Landing Page de Conversión B2B',
              description:
                'Diseño y desarrollo de landing para cafeterías y hoteles con formulario de muestras.',
              qty: 1,
              unit_price: 1150000,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 1150000,
          discount_amount: 0,
          total_amount: 1150000,
          terms: workspace.default_terms,
          created_at: isoOffset(-21),
        },
      ],
    },
    // 8. Borrador
    {
      id: 'q_049',
      workspace_id: workspace.id,
      client_id: 'cli_06',
      code: 'PR-049',
      title: 'Design System Multi-plataforma v2',
      public_slug: 'a44f1289-72c0-4a11-9d20-5811c67de09f',
      status: 'Borrador',
      currency: 'USD',
      expires_at: dateOffset(10),
      created_at: isoOffset(0, -3),
      current_version_id: 'qv_049_1',
      versions: [
        {
          id: 'qv_049_1',
          quote_id: 'q_049',
          version_number: 1,
          items: [
            {
              id: 'li_49_1',
              title: 'Auditoría de Tokens y Componentes',
              description: 'Inventario de inconsistencias en iOS, Android y Web.',
              qty: 1,
              unit_price: 1400,
            },
            {
              id: 'li_49_2',
              title: 'Librería Core en Figma + Documentación',
              description: '35 componentes base con estados, accesibilidad y guía de uso.',
              qty: 1,
              unit_price: 2900,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 4300,
          discount_amount: 0,
          total_amount: 4300,
          terms: workspace.default_terms,
          created_at: isoOffset(0, -3),
        },
      ],
    },
    // 9. Vencido
    {
      id: 'q_041',
      workspace_id: workspace.id,
      client_id: 'cli_02',
      code: 'PR-041',
      title: 'Micrositio Campaña Estética Dental',
      public_slug: 'd8821b04-551c-4d30-a1f9-0432a99c7f12',
      status: 'Visto',
      currency: 'ARS',
      expires_at: dateOffset(-5),
      created_at: isoOffset(-19),
      current_version_id: 'qv_041_1',
      versions: [
        {
          id: 'qv_041_1',
          quote_id: 'q_041',
          version_number: 1,
          items: [
            {
              id: 'li_41_1',
              title: 'Landing Page de Conversión',
              description: 'Diseño de página promocional y formulario de evaluación.',
              qty: 1,
              unit_price: 980000,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 980000,
          discount_amount: 0,
          total_amount: 980000,
          terms: workspace.default_terms,
          created_at: isoOffset(-19),
        },
      ],
    },
    // 10. Mes anterior - Aprobado (para variación % y gráfico 6 meses)
    {
      id: 'q_039',
      workspace_id: workspace.id,
      client_id: 'cli_01',
      code: 'PR-039',
      title: 'Identidad Digital y Tienda Club de Vinos',
      public_slug: 'e7123c90-2a41-4099-92b1-801f33a9021d',
      status: 'Aprobado',
      currency: 'USD',
      expires_at: dateOffset(-25),
      created_at: isoOffset(-38),
      approved_at: isoOffset(-34),
      approved_by_name: 'Camila Echeverría',
      current_version_id: 'qv_039_1',
      versions: [
        {
          id: 'qv_039_1',
          quote_id: 'q_039',
          version_number: 1,
          items: [
            {
              id: 'li_39_1',
              title: 'Diseño UI Club de Membresías',
              description: 'Flujo de suscripción trimestral y área privada de socios.',
              qty: 1,
              unit_price: 4200,
            },
            {
              id: 'li_39_2',
              title: 'Desarrollo Frontend Next.js',
              description: 'Implementación completa con pasarela externa.',
              qty: 1,
              unit_price: 3600,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 7800,
          discount_amount: 0,
          total_amount: 7800,
          terms: workspace.default_terms,
          created_at: isoOffset(-38),
        },
      ],
    },
    // 11. Mes anterior - Rechazado
    {
      id: 'q_038',
      workspace_id: workspace.id,
      client_id: 'cli_05',
      code: 'PR-038',
      title: 'App Móvil de Seguimiento de Obra',
      public_slug: '11a4f782-6c10-4b88-9022-3e49c1a22871',
      status: 'Rechazado',
      currency: 'USD',
      expires_at: dateOffset(-31),
      created_at: isoOffset(-42),
      current_version_id: 'qv_038_1',
      versions: [
        {
          id: 'qv_038_1',
          quote_id: 'q_038',
          version_number: 1,
          items: [
            {
              id: 'li_38_1',
              title: 'Prototipo Funcional Mobile',
              description: 'Diseño UX/UI para inspectores de obra en terreno.',
              qty: 1,
              unit_price: 4900,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 4900,
          discount_amount: 0,
          total_amount: 4900,
          terms: workspace.default_terms,
          created_at: isoOffset(-42),
        },
      ],
    },
    // 12. Hace 2 meses - Aprobado (para gráfico histórico 6 meses)
    {
      id: 'q_035',
      workspace_id: workspace.id,
      client_id: 'cli_03',
      code: 'PR-035',
      title: 'Portal de Tracking para Clientes Finales',
      public_slug: '54b9e112-8a70-4c91-b033-712a98f440e2',
      status: 'Aprobado',
      currency: 'USD',
      expires_at: dateOffset(-55),
      created_at: isoOffset(-68),
      approved_at: isoOffset(-64),
      approved_by_name: 'Luciana Ferreyra',
      current_version_id: 'qv_035_1',
      versions: [
        {
          id: 'qv_035_1',
          quote_id: 'q_035',
          version_number: 1,
          items: [
            {
              id: 'li_35_1',
              title: 'Diseño UX/UI & Frontend Portal Tracking',
              description: 'Consulta pública de envíos en tiempo real y notificaciones.',
              qty: 1,
              unit_price: 5400,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 5400,
          discount_amount: 0,
          total_amount: 5400,
          terms: workspace.default_terms,
          created_at: isoOffset(-68),
        },
      ],
    },
    // 13. Hace 3 meses - Aprobado (USD)
    {
      id: 'q_031',
      workspace_id: workspace.id,
      client_id: 'cli_06',
      code: 'PR-031',
      title: 'Sitio Web Corporativo y Centro de Ayuda',
      public_slug: '93c11d45-0f82-47d1-90a2-661c88b312f0',
      status: 'Aprobado',
      currency: 'USD',
      expires_at: dateOffset(-82),
      created_at: isoOffset(-95),
      approved_at: isoOffset(-91),
      approved_by_name: 'Diego Santoro',
      current_version_id: 'qv_031_1',
      versions: [
        {
          id: 'qv_031_1',
          quote_id: 'q_031',
          version_number: 1,
          items: [
            {
              id: 'li_31_1',
              title: 'Diseño Web & Centro de Conocimiento',
              description: 'Landing institucional, precios y base de documentación.',
              qty: 1,
              unit_price: 4600,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 4600,
          discount_amount: 0,
          total_amount: 4600,
          terms: workspace.default_terms,
          created_at: isoOffset(-95),
        },
      ],
    },
    // 14. Hace 4 meses - Aprobado (USD)
    {
      id: 'q_027',
      workspace_id: workspace.id,
      client_id: 'cli_01',
      code: 'PR-027',
      title: 'Catálogo Digital de Exportación',
      public_slug: '21f88a91-4d30-46e2-81c9-903a11e742b5',
      status: 'Aprobado',
      currency: 'USD',
      expires_at: dateOffset(-114),
      created_at: isoOffset(-126),
      approved_at: isoOffset(-121),
      approved_by_name: 'Camila Echeverría',
      current_version_id: 'qv_027_1',
      versions: [
        {
          id: 'qv_027_1',
          quote_id: 'q_027',
          version_number: 1,
          items: [
            {
              id: 'li_27_1',
              title: 'Diseño & Desarrollo Catálogo B2B',
              description: 'Fichas técnicas descargables por etiqueta en inglés y español.',
              qty: 1,
              unit_price: 3900,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 3900,
          discount_amount: 0,
          total_amount: 3900,
          terms: workspace.default_terms,
          created_at: isoOffset(-126),
        },
      ],
    },
    // 15. Hace 5 meses - Aprobado (USD & ARS)
    {
      id: 'q_022',
      workspace_id: workspace.id,
      client_id: 'cli_03',
      code: 'PR-022',
      title: 'Rediseño Marca Corporativa & Deck Comercial',
      public_slug: '09a72b14-3e19-4c88-b452-119e77a304c8',
      status: 'Aprobado',
      currency: 'USD',
      expires_at: dateOffset(-142),
      created_at: isoOffset(-154),
      approved_at: isoOffset(-149),
      approved_by_name: 'Luciana Ferreyra',
      current_version_id: 'qv_022_1',
      versions: [
        {
          id: 'qv_022_1',
          quote_id: 'q_022',
          version_number: 1,
          items: [
            {
              id: 'li_22_1',
              title: 'Rebranding & Presentación Comercial',
              description: 'Sistema visual corporativo y deck interactivo para clientes B2B.',
              qty: 1,
              unit_price: 3100,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 3100,
          discount_amount: 0,
          total_amount: 3100,
          terms: workspace.default_terms,
          created_at: isoOffset(-154),
        },
      ],
    },
    // 16. Histórico ARS mes pasado
    {
      id: 'q_037',
      workspace_id: workspace.id,
      client_id: 'cli_04',
      code: 'PR-037',
      title: 'Identidad Visual Packaging Edición Limitada',
      public_slug: '78c90a11-5b23-4119-8a74-330f22b819e1',
      status: 'Aprobado',
      currency: 'ARS',
      expires_at: dateOffset(-29),
      created_at: isoOffset(-40),
      approved_at: isoOffset(-36),
      approved_by_name: 'Tomás Quiroga',
      current_version_id: 'qv_037_1',
      versions: [
        {
          id: 'qv_037_1',
          quote_id: 'q_037',
          version_number: 1,
          items: [
            {
              id: 'li_37_1',
              title: 'Diseño de Etiquetas y Estuches',
              description: 'Línea de 4 varietales con archivos listos para imprenta.',
              qty: 1,
              unit_price: 1650000,
            },
          ],
          discount_type: 'fixed',
          discount_value: 0,
          subtotal_amount: 1650000,
          discount_amount: 0,
          total_amount: 1650000,
          terms: workspace.default_terms,
          created_at: isoOffset(-40),
        },
      ],
    },
  ];

  const events: TrackingEvent[] = [
    // PR-048: 3 aperturas en las últimas 24hs
    {
      id: 'ev_01',
      quote_id: 'q_048',
      event_type: 'SENT',
      metadata: { version_number: 1 },
      created_at: isoOffset(-3),
    },
    {
      id: 'ev_02',
      quote_id: 'q_048',
      event_type: 'VIEWED',
      metadata: { device: 'Mobile', city: 'Buenos Aires' },
      created_at: isoOffset(0, -14),
    },
    {
      id: 'ev_03',
      quote_id: 'q_048',
      event_type: 'VIEWED',
      metadata: { device: 'Desktop', city: 'Buenos Aires' },
      created_at: isoOffset(0, -5),
    },
    {
      id: 'ev_04',
      quote_id: 'q_048',
      event_type: 'VIEWED',
      metadata: { device: 'Desktop', city: 'Buenos Aires' },
      created_at: isoOffset(0, -1),
    },
    // PR-046: Ajuste pedido
    {
      id: 'ev_05',
      quote_id: 'q_046',
      event_type: 'SENT',
      metadata: { version_number: 1 },
      created_at: isoOffset(-6),
    },
    {
      id: 'ev_06',
      quote_id: 'q_046',
      event_type: 'VIEWED',
      metadata: { device: 'Desktop', city: 'CABA' },
      created_at: isoOffset(-5, -2),
    },
    {
      id: 'ev_07',
      quote_id: 'q_046',
      event_type: 'ADJUSTMENT_REQUESTED',
      metadata: {
        device: 'Desktop',
        city: 'CABA',
        comment_text:
          'Julián, nos encanta la propuesta. ¿Podemos separar el portal completo en Fase 1 (solo turnero + WhatsApp) para arrancar este mes?',
      },
      created_at: isoOffset(-4, -3),
    },
    {
      id: 'ev_08',
      quote_id: 'q_046',
      event_type: 'VERSION_CREATED',
      metadata: { version_number: 2 },
      created_at: isoOffset(-2),
    },
    {
      id: 'ev_09',
      quote_id: 'q_046',
      event_type: 'VIEWED',
      metadata: { device: 'Mobile', city: 'CABA' },
      created_at: isoOffset(-1, -4),
    },
    {
      id: 'ev_10',
      quote_id: 'q_046',
      event_type: 'ADJUSTMENT_REQUESTED',
      metadata: {
        device: 'Mobile',
        city: 'CABA',
        comment_text:
          'Esta v2 está mucho más cerca. ¿Podríamos sumar la carga de obras sociales dentro de Fase 1 y confirmamos?',
      },
      created_at: isoOffset(0, -7),
    },
    // PR-047: Por vencer
    {
      id: 'ev_11',
      quote_id: 'q_047',
      event_type: 'SENT',
      metadata: { version_number: 1 },
      created_at: isoOffset(-8),
    },
    {
      id: 'ev_12',
      quote_id: 'q_047',
      event_type: 'VIEWED',
      metadata: { device: 'Desktop', city: 'Mendoza' },
      created_at: isoOffset(-6),
    },
    // PR-045: Enviado
    {
      id: 'ev_13',
      quote_id: 'q_045',
      event_type: 'SENT',
      metadata: { version_number: 1 },
      created_at: isoOffset(-1),
    },
    // PR-044: Aprobado
    {
      id: 'ev_14',
      quote_id: 'q_044',
      event_type: 'SENT',
      metadata: { version_number: 1 },
      created_at: isoOffset(-11),
    },
    {
      id: 'ev_15',
      quote_id: 'q_044',
      event_type: 'VIEWED',
      metadata: { device: 'Desktop', city: 'Vicente López' },
      created_at: isoOffset(-8),
    },
    {
      id: 'ev_16',
      quote_id: 'q_044',
      event_type: 'APPROVED',
      metadata: {
        device: 'Desktop',
        city: 'Vicente López',
        approved_by_name: 'Luciana Ferreyra',
      },
      created_at: isoOffset(-4),
    },
    // PR-043: Aprobado
    {
      id: 'ev_17',
      quote_id: 'q_043',
      event_type: 'APPROVED',
      metadata: {
        device: 'Desktop',
        city: 'Buenos Aires',
        approved_by_name: 'Diego Santoro',
      },
      created_at: isoOffset(-12),
    },
    // PR-042: Aprobado
    {
      id: 'ev_18',
      quote_id: 'q_042',
      event_type: 'APPROVED',
      metadata: {
        device: 'Mobile',
        city: 'Córdoba',
        approved_by_name: 'Tomás Quiroga',
      },
      created_at: isoOffset(-15),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'ntf_01',
      quoteId: 'q_048',
      quoteCode: 'PR-048',
      type: 'VIEWED',
      title: 'Estudio Arquitectónico Sur abrió PR-048',
      description: '3ª apertura en 24 hs desde Desktop (Buenos Aires).',
      created_at: isoOffset(0, -1),
      read: false,
    },
    {
      id: 'ntf_02',
      quoteId: 'q_046',
      quoteCode: 'PR-046',
      type: 'ADJUSTMENT_REQUESTED',
      title: 'Clínica Dental Belgrano solicitó un ajuste',
      description: '“¿Podríamos sumar la carga de obras sociales dentro de Fase 1?”',
      created_at: isoOffset(0, -7),
      read: false,
    },
    {
      id: 'ntf_03',
      quoteId: 'q_044',
      quoteCode: 'PR-044',
      type: 'APPROVED',
      title: 'Kova Logística aprobó PR-044',
      description: 'Confirmado por Luciana Ferreyra (USD 6.200).',
      created_at: isoOffset(-4),
      read: true,
    },
  ];

  return { workspace, clients, catalog, quotes, events, notifications };
}
