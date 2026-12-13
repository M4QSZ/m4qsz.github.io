export const suiteUrl = 'https://cockpit-web.pages.dev/';
export const suiteDate = '2026-12-12';
export const suiteVersions = {
  cockpit: '0.2.99',
  cluster: '0.2.44',
  kepler: '0.7.1',
  tess: '0.7.1',
  obliterate: '0.3.1',
};

export function showcase(en: boolean) {
  const local = en ? '/en/projects/' : '/proyectos/';
  return [
    {
      id: 'cockpit',
      name: 'Cockpit',
      icon: 'LogoCockpit',
      color: '#a284ff',
      image: 'desktop-cockpit-graphite',
      stack: 'Rust · GPUI · MCP',
      heading: en
        ? 'A workspace for coding agents'
        : 'Un escritorio para agentes de IA',
      text: en
        ? 'I built a native app that lets a developer delegate a fix, review the diff and run tests in one place. The same conversation can continue on a phone.'
        : 'Construí una app nativa para delegar una corrección, revisar los cambios y ejecutar pruebas junto al chat. La conversación puede continuar desde el móvil.',
      alt: en ? 'Code review in Cockpit' : 'Revisión de código en Cockpit',
      url: local + 'cockpit/',
    },
    {
      id: 'cluster',
      name: 'Cluster',
      icon: 'LogoCluster',
      color: '#6cdecf',
      image: 'cluster-board',
      stack: 'Rust · GPUI · SQLite',
      heading: en
        ? 'From client request to invoice'
        : 'Del mensaje del cliente a la factura',
      text: en
        ? 'I connected project conversations, tasks and time tracking. A team can turn a message into an assignment and trace billed hours back to the request.'
        : 'Conecté los canales de conversación con las tareas y el registro de tiempo. El equipo puede convertir un mensaje en una tarea y rastrear las horas facturadas hasta la solicitud original.',
      alt: en ? 'Cluster team board' : 'Tablero de tareas en Cluster',
      url: suiteUrl + '#cluster',
    },
    {
      id: 'kepler',
      name: 'Kepler',
      icon: 'kepler',
      color: '#7dbdff',
      stack: 'Rust · GPUI · SQLite',
      heading: en
        ? 'Shift planning and time tracking'
        : 'Turnos y control de horas',
      text: en
        ? 'I designed a weekly view that checks availability before a shift is assigned. Managers can spot missing clock-ins, compare actual hours with the plan and export a CSV. This preview stores data locally.'
        : 'Diseñé una vista semanal que permite consultar la disponibilidad antes de asignar un turno. El encargado puede detectar fichajes pendientes, comparar horas y exportar el informe a CSV. Esta versión preliminar guarda los datos en el dispositivo.',
      url: suiteUrl + '#kepler',
    },
    {
      id: 'tess',
      name: 'Tess',
      icon: 'tess',
      color: '#ff9b74',
      stack: 'Rust · GPUI · SQLite',
      heading: en
        ? 'From the dining room to the kitchen'
        : 'Del salón a la cocina',
      text: en
        ? 'I adapted Meson’s floor plan, order and kitchen logic for a native restaurant app. The preview connects reservations, ingredients and checkout on a single device per location.'
        : 'Adapté la lógica de planos, comandas y cocina de Meson a una aplicación nativa para restaurantes. La versión preliminar conecta reservas, consumo de ingredientes y cierre de caja en un dispositivo por local.',
      url: suiteUrl + '#tess',
    },
    {
      id: 'obliterate',
      name: 'Obliterate',
      icon: 'obliterate',
      color: '#d4a2ec',
      stack: 'Rust · GPUI',
      heading: en
        ? 'Disk usage and file analysis'
        : 'Análisis de archivos y espacio en disco',
      text: en
        ? 'I connected an interactive disk map to Cockpit. Users can inspect file sizes, follow references and authorize access for a single scan.'
        : 'Conecté un mapa de disco interactivo con Cockpit. Permite comparar tamaños, seguir referencias entre archivos y autorizar el acceso para un solo análisis.',
      url: local + 'cockpit/#updates',
    },
  ];
}
