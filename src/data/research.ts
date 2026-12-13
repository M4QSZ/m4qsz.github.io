export function research(en: boolean) {
  const t = (es: string, eng: string) => (en ? eng : es);
  return [
    {
      topic: t(
        'Agentes de IA y sistemas distribuidos',
        'AI agents and distributed systems',
      ),
      papers: [
        [
          'cockpit-paper',
          t('Orquestación de agentes en Rust', 'Agent orchestration in Rust'),
        ],
        [
          'cockpit-zero-vision',
          t(
            'Automatización de escritorio y 3D con MCP',
            'Desktop and 3D automation with MCP',
          ),
        ],
        [
          'cockpit-distributed',
          t('Coordinación entre dispositivos', 'Cross-device coordination'),
        ],
        [
          'cockpit-algebraic-compression',
          t(
            'Compresión de contexto y caché KV',
            'Context compression and KV caching',
          ),
        ],
        [
          'cockpit-resilience-fingerprinting',
          t(
            'Recuperación de sesiones y detección de bucles',
            'Session recovery and loop detection',
          ),
        ],
        [
          'cockpit-rtk-telemetry-pipelines',
          t(
            'Filtrado RTK y telemetría de tokens',
            'RTK filtering and token telemetry',
          ),
        ],
      ],
    },
    {
      topic: t(
        'Verificación formal y complejidad de pruebas',
        'Formal verification and proof complexity',
      ),
      papers: [
        [
          'witt-kneser-2adic-torsion',
          t(
            'Torsión 2-ádica y grafos de Kneser',
            '2-adic torsion and Kneser graphs',
          ),
        ],
        [
          'krajicek-cf-approx-dichotomy',
          t(
            'Dicotomía de Krajíček y recompresión de Jeż',
            'Krajíček’s dichotomy and Jeż recompression',
          ),
        ],
        [
          'certified-lifted-zassenhaus-v08',
          'Zassenhaus · Witt–Hensel · VeriPB',
        ],
        [
          'certified-arith-preproc',
          t(
            'Preprocesamiento aritmético certificado',
            'Certified arithmetic preprocessing',
          ),
        ],
        [
          'certified-disjunctive-interpolants',
          t(
            'Interpolantes disyuntivos en VeriPB',
            'Disjunctive interpolants in VeriPB',
          ),
        ],
        [
          'certified-veronese-homological-prg',
          t('Veronese y homología sobre F₂', 'Veronese and homology over F₂'),
        ],
      ],
    },
    {
      topic: t(
        'Sistemas, datos y operación sin conexión',
        'Systems, data and offline operation',
      ),
      papers: [
        [
          'meson-offline-mesh',
          t(
            'Sincronización local y redes de reparto',
            'Local sync and delivery networks',
          ),
        ],
        [
          'meson-rust-edge',
          t(
            'Memoria compartida y motores en Rust',
            'Shared memory and Rust engines',
          ),
        ],
        [
          'meson-nosql-to-sql',
          t(
            'Migración de Firestore a PostgreSQL',
            'Migrating Firestore to PostgreSQL',
          ),
        ],
        [
          'meson-baas-rls-telemetry-audit',
          t(
            'Auditoría de acceso a datos en 112 tablas',
            'Auditing data access across 112 tables',
          ),
        ],
        [
          'meson-finance-erp',
          t(
            'Contabilidad multimoneda y partida doble',
            'Multi-currency double-entry accounting',
          ),
        ],
        [
          'meson-management-erp',
          t(
            'ERP modular y conexión de dispositivos',
            'Modular ERP and device integration',
          ),
        ],
      ],
    },
    {
      topic: t(
        'IA local, videojuegos y biomecánica',
        'On-device AI, games and biomechanics',
      ),
      papers: [
        [
          'meson-edge-nlu-automation',
          t(
            'Lenguaje natural en el dispositivo',
            'On-device language understanding',
          ),
        ],
        [
          'meson-brasas-game-architecture',
          t(
            'Simulación y animación 2D en Brasas',
            'Simulation and 2D animation in Brasas',
          ),
        ],
        [
          'axion-biomechanical-input-telemetry',
          t(
            'Axion Mouse Lab y telemetría de movimiento',
            'Axion Mouse Lab and motion telemetry',
          ),
        ],
      ],
    },
  ];
}
