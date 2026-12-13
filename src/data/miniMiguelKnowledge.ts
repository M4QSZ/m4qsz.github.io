import { profile } from './profile';
import { suiteUrl } from './showcase';

export type MiniMiguelMood = 'idle' | 'wave' | 'happy' | 'thinking' | 'coding';

export interface BotActionLink {
  label: string;
  href?: string;
  external?: boolean;
  download?: boolean;
  copyEmail?: string;
}

export interface BotReply {
  id: string;
  mood: MiniMiguelMood;
  text: string;
  links?: BotActionLink[];
  followUps?: string[];
}

interface KnowledgeEntry {
  id: string;
  mood: MiniMiguelMood;
  keywords: string[];
  phrases?: string[];
  es: {
    text: string;
    links?: BotActionLink[];
    followUps?: string[];
  };
  en: {
    text: string;
    links?: BotActionLink[];
    followUps?: string[];
  };
}

function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s#+_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function trigrams(text: string): Set<string> {
  const padded = `  ${text} `;
  const set = new Set<string>();
  for (let i = 0; i <= padded.length - 3; i++) {
    set.add(padded.slice(i, i + 3));
  }
  return set;
}

function trigramOverlap(a: string, b: string): number {
  if (a.length < 3 || b.length < 3) return 0;
  const ta = trigrams(a);
  const tb = trigrams(b);
  let hits = 0;
  for (const gram of ta) {
    if (tb.has(gram)) hits++;
  }
  return hits / Math.max(ta.size, tb.size, 1);
}

const ENTRIES: KnowledgeEntry[] = [
  {
    id: 'greeting',
    mood: 'wave',
    keywords: ['hola', 'hello', 'hey', 'hi', 'buenas', 'saludos', 'que tal', 'quien eres', 'who are you', 'mq', 'asistente', 'chatbot', 'bot'],
    phrases: ['quien eres', 'who are you', 'hola', 'hello', 'como estas', 'how are you'],
    es: {
      text: 'Hola. Soy MQ, el asistente con IA del portafolio de Miguel Quevedo. Puedo responder sobre Cockpit Suite, Meson, su stack en Rust/Flutter/IA, sus repos públicos, sus 21 informes técnicos o cómo contactarlo.',
      followUps: ['¿Por qué contratar a Miguel?', '¿Qué es Cockpit Suite?', '¿Cuál es su stack?'],
    },
    en: {
      text: "Hey. I'm MQ, Miguel Quevedo's AI portfolio assistant. Ask me about Cockpit Suite, Meson, his Rust/Flutter/AI stack, public GitHub repos, 21 technical reports, or how to get in touch.",
      followUps: ['Why hire Miguel?', 'What is Cockpit Suite?', "What's his tech stack?"],
    },
  },
  {
    id: 'about',
    mood: 'happy',
    keywords: ['miguel', 'sobre', 'acerca', 'biografia', 'bio', 'quien es', 'about', 'donde', 'vive', 'venezuela', 'aragua', 'universidad', 'estudios', 'titulo', 'carrera', 'ingenieria', 'education', 'degree', 'study', 'uba'],
    phrases: ['sobre miguel', 'acerca de miguel', 'quien es miguel', 'about miguel', 'tell me about', 'cuentame de el', 'donde vive', 'que estudio'],
    es: {
      text: 'Miguel Antonio Quevedo Simoza (@M4QSZ) es desarrollador de software en Aragua, Venezuela (UTC−4). Culminó Ingeniería en Sistemas (mención Programación) en la Universidad Bicentenaria de Aragua (título en julio de 2027). Destaca por su curva de aprendizaje acelerada, arquitectura multiplataforma en Rust y Flutter, infraestructura de agentes de IA y sistemas que operan sin Internet.',
      links: [
        { label: 'Ver currículum', href: '/cv/' },
        { label: 'GitHub ↗', href: profile.github, external: true },
      ],
      followUps: ['¿Por qué contratar a Miguel?', '¿Qué idiomas habla?', '¿Cómo lo contacto?'],
    },
    en: {
      text: 'Miguel Antonio Quevedo Simoza (@M4QSZ) is a software developer based in Aragua, Venezuela (UTC−4). He completed Systems Engineering (Programming track) at Universidad Bicentenaria de Aragua (diploma issued July 2027). He stands out for fast stack-agnostic adaptability, native Rust and Flutter engineering, AI agent tooling, and offline-first systems.',
      links: [
        { label: 'View résumé', href: '/en/cv/' },
        { label: 'GitHub ↗', href: profile.github, external: true },
      ],
      followUps: ['Why hire Miguel?', 'What languages does he speak?', 'How can I contact him?'],
    },
  },
  {
    id: 'why-hire',
    mood: 'happy',
    keywords: ['por que', 'contratar', 'fortalezas', 'destaca', 'diferencia', 'valor', 'perfil', 'senior', 'nivel', 'strengths', 'why hire', 'stand out', 'fit', 'arquitectura', 'blandas', 'soft', 'debilidad', 'debilidades', 'defecto', 'defectos', 'weakness', 'weaknesses', 'malo', 'negativo', 'critica'],
    phrases: ['por que contratar', 'que lo diferencia', 'why hire', 'what makes him', 'puntos fuertes', 'puntos debiles', 'habilidades blandas', 'soft skills'],
    es: {
      text: 'Miguel combina profundidad de sistemas (Rust, FFI, sincronización P2P cifrada, verificación formal en Lean 4) con entrega de producto completo (escritorio GPUI, móvil Flutter/Kotlin/SwiftUI, web Next.js/Astro y PostgreSQL/RLS). Aprende nuevos stacks en tiempo récord, lidera revisiones de código y respalda su trabajo con pruebas automatizadas, auditorías y 21 informes con benchmarks reales.',
      links: [
        { label: 'Ver currículum', href: '/cv/' },
        { label: 'Caso Cockpit', href: '/proyectos/cockpit/' },
      ],
      followUps: ['¿Cuál es su stack?', 'Ver 21 informes', '¿Cómo lo contacto?'],
    },
    en: {
      text: 'Miguel pairs deep systems engineering (Rust, C-ABI/FFI, encrypted P2P sync, Lean 4 formal proofs) with end-to-end product shipping (native GPUI desktop, Flutter/Kotlin/SwiftUI mobile, Next.js/Astro web, PostgreSQL/RLS). He picks up new stacks rapidly, leads code reviews cleanly, and backs his work with automated tests, security audits, and 21 benchmarked reports.',
      links: [
        { label: 'View résumé', href: '/en/cv/' },
        { label: 'Cockpit case study', href: '/en/projects/cockpit/' },
      ],
      followUps: ["What's his tech stack?", 'Browse 21 reports', 'How can I contact him?'],
    },
  },
  {
    id: 'cockpit',
    mood: 'coding',
    keywords: ['cockpit', 'suite', 'cluster', 'kepler', 'tess', 'obliterate', 'agentes', 'agents', 'gpui', 'mcp', 'orquestador', 'orchestrator', 'tokens', 'rtk', 'proyectos', 'projects', 'destacado', 'flagship'],
    phrases: ['que es cockpit', 'cockpit suite', 'proyectos principales', 'flagship project', 'que construyo', 'agentes de ia', 'ai agents'],
    es: {
      text: 'Cockpit Suite es su ecosistema nativo en Rust + GPUI: Cockpit (código abierto en agent-orchestrator) coordina Claude Code, Codex, Antigravity y OpenCode con servidor MCP, 40+ puentes integrados, diffs, apps Android/iOS E2EE y filtrado RTK que ahorró 84,94 % de tokens; Cluster conecta mensajes con tareas y facturación; Kepler gestiona turnos; Tess adapta restaurantes y Obliterate analiza disco.',
      links: [
        { label: 'Caso Cockpit', href: '/proyectos/cockpit/' },
        { label: 'Explorar suite ↗', href: suiteUrl, external: true },
      ],
      followUps: ['¿Y qué fue Meson?', 'Háblame de sus papers', '¿Qué código abierto tiene?'],
    },
    en: {
      text: 'Cockpit Suite is his native Rust + GPUI product line: Cockpit (open-source in agent-orchestrator) orchestrates Claude Code, Codex, Antigravity, and OpenCode with an MCP server, 40+ built-in bridges, diffs, E2EE Android/iOS companion apps, and RTK filtering saving 84.94% tokens; Cluster links messages to tasks and billing; Kepler handles shifts; Tess powers restaurant ops; Obliterate maps disk usage.',
      links: [
        { label: 'Cockpit case study', href: '/en/projects/cockpit/' },
        { label: 'Explore suite ↗', href: suiteUrl, external: true },
      ],
      followUps: ['Tell me about Meson', 'What about research papers?', 'Show open-source repos'],
    },
  },
  {
    id: 'stack',
    mood: 'coding',
    keywords: ['stack', 'tecnologias', 'skills', 'habilidades', 'lenguajes', 'rust', 'flutter', 'dart', 'typescript', 'python', 'kotlin', 'swift', 'nextjs', 'astro', 'supabase', 'postgres', 'sqlite', 'herramientas', 'sabe', 'usa', 'domina', 'tech', 'ia', 'onnx', 'whisper', 'llm', 'laravel', 'java'],
    phrases: ['que tecnologias usa', 'cual es su stack', 'tech stack', 'programming languages', 'que lenguajes sabe', 'sabe rust', 'inteligencia artificial'],
    es: {
      text: 'Su núcleo es Rust (78k+ LOC), GPUI, Flutter/Dart, C/C++, C-ABI/FFI, Kotlin y Swift para apps nativas y sincronización P2P cifrada (Iroh QUIC, HLC/CRDT, ChaCha20). En web, datos e IA domina TypeScript, React, Next.js, Astro, Python, PostgreSQL/Supabase (RLS), SQLite, MCP, ONNX/Whisper; en juegos Unity C#, Luau y Flame; y en verificación formal Lean 4 + VeriPB 3.0.',
      links: [
        { label: 'Ver laboratorio', href: '/laboratorio/' },
        { label: 'Muestras de código', href: '/muestras/sync-local/' },
      ],
      followUps: ['¿Tiene código abierto?', '¿Qué es Cockpit Suite?', 'Ver investigación formal'],
    },
    en: {
      text: 'His core stack is Rust (78k+ LOC), GPUI, Flutter/Dart, C/C++, C-ABI/FFI, Kotlin, and Swift for native apps and encrypted P2P sync (Iroh QUIC, HLC/CRDT, ChaCha20). Across web, data & AI he uses TypeScript, React, Next.js, Astro, Python, PostgreSQL/Supabase (RLS), SQLite, MCP, and ONNX/Whisper; Unity C#/Luau/Flame for games; and Lean 4 + VeriPB 3.0 for formal verification.',
      links: [
        { label: 'Open lab', href: '/en/lab/' },
        { label: 'Code samples', href: '/en/samples/local-sync/' },
      ],
      followUps: ['Show open-source repos', 'What is Cockpit Suite?', 'Tell me about Lean 4 / SAT'],
    },
  },
  {
    id: 'meson',
    mood: 'coding',
    keywords: ['meson', 'pos', 'restaurante', 'restaurant', 'offline', 'p2p', 'crdt', 'hlc', 'balanzas', 'impresoras', 'atelier', 'reparto', 'delivery', 'rls', 'firestore', 'mesas', 'kiosco', 'erp'],
    phrases: ['que es meson', 'proyecto meson', 'red local p2p', 'offline first'],
    es: {
      text: 'Meson fue el ecosistema multiplataforma (~963k LOC) que Miguel lideró y que dio paso a Cockpit Suite: POS con balanzas e impresoras ESC/POS, editor isométrico de mesas (Flame), sincronización LAN P2P sin Internet (Rust HLC + CRDT), ERP contable, Atelier HR, app de reparto y supervisión de entregas en Flutter. Además migró Firestore a PostgreSQL y auditó 411 políticas RLS en 112 tablas.',
      links: [
        { label: 'Caso Meson', href: '/proyectos/meson/' },
        { label: 'Red local P2P', href: '/proyectos/red-p2p/' },
      ],
      followUps: ['¿Cómo evolucionó a Cockpit?', '¿Qué código abierto publicó?', '¿Cómo contactarlo?'],
    },
    en: {
      text: 'Meson is the cross-platform ecosystem (~963k LOC) Miguel led before Cockpit Suite: POS with scales & ESC/POS printers, an isometric floor editor (Flame), offline LAN P2P sync (Rust HLC + CRDT), accounting ERP, Atelier HR, a delivery mesh app, and Flutter code review leadership. He also migrated Firestore to PostgreSQL and audited 411 RLS policies across 112 tables.',
      links: [
        { label: 'Meson case study', href: '/en/projects/meson/' },
        { label: 'Local P2P network', href: '/en/projects/red-p2p/' },
      ],
      followUps: ['How did it lead to Cockpit?', 'Show open-source crates', 'How to hire him?'],
    },
  },
  {
    id: 'research',
    mood: 'coding',
    keywords: ['papers', 'paper', 'investigacion', 'research', 'informes', 'reportes', 'lean', 'lean4', 'veripb', 'sat', 'smt', 'teoremas', 'formal', 'verificacion', 'krajicek', 'witt', 'kneser', 'axion', 'laboratorio', 'lab', 'matematicas'],
    phrases: ['informes tecnicos', 'verificacion formal', 'technical reports', 'formal verification', 'lean 4'],
    es: {
      text: 'Publicó 21 informes técnicos bilingües con PDF descargable: 6 sobre agentes de IA (telemetría RTK, compresión de contexto, recuperación), 6 de sistemas/datos offline, 3 de IA local, juegos y biomecánica (Axion Mouse Lab) y 6 de verificación formal donde formalizó 61 teoremas en Lean 4 y validó 31 pruebas con VeriPB 3.0.',
      links: [
        { label: 'Explorar 21 informes', href: '/laboratorio/' },
        { label: 'Paper de Cockpit', href: '/laboratorio/cockpit-paper/' },
      ],
      followUps: ['¿Qué código abierto tiene?', '¿Qué videojuegos hizo?', 'Descargar CV'],
    },
    en: {
      text: 'He authored 21 bilingual technical reports with PDFs: 6 on AI agents (RTK telemetry, context compression, session recovery), 6 on offline systems and data, 3 on edge NLU, games, and mouse biomechanics (Axion Mouse Lab), and 6 on formal verification featuring 61 Lean 4 theorems and 31 VeriPB 3.0 certified proofs.',
      links: [
        { label: 'Browse 21 reports', href: '/en/lab/' },
        { label: 'Cockpit report', href: '/en/lab/cockpit-paper/' },
      ],
      followUps: ['Show open-source repos', 'What games did he build?', 'Download résumé'],
    },
  },
  {
    id: 'games',
    mood: 'happy',
    keywords: ['juegos', 'videojuegos', 'games', 'game', 'brasas', 'unity', 'roblox', 'luau', 'pueblo', 'faro', 'bevy', 'snake', 'flame', '3d', 'blender', 'simulacion', 'gamedev'],
    phrases: ['videojuegos', 'game dev', 'que juegos hizo', 'what games'],
    es: {
      text: 'También construye videojuegos: creó Brasas en dos versiones (Unity 6.3 LTS en C# con reglas desacopladas para tests automatizados + versión Flutter Canvas), El Pueblo del Faro en Roblox Studio (Luau + Rojo + Python), un prototipo ECS en Rust con Bevy, y pipelines 3D headless en Blender Python.',
      links: [
        { label: 'Ver Brasas', href: '/proyectos/brasas/' },
        { label: 'El Pueblo del Faro', href: '/proyectos/el-pueblo-del-faro/' },
      ],
      followUps: ['¿Qué webs ha desarrollado?', '¿Cuál es su stack?', '¿Quién es Kitsu?'],
    },
    en: {
      text: 'He builds games too: Brasas in two versions (Unity 6.3 LTS in C# with decoupled testable rules + a Flutter Canvas version), El Pueblo del Faro in Roblox Studio (Luau + Rojo + Python), a 2D ECS prototype in Rust + Bevy, plus headless Blender Python pipelines.',
      links: [
        { label: 'View Brasas', href: '/en/projects/brasas/' },
        { label: 'El Pueblo del Faro', href: '/en/projects/el-pueblo-del-faro/' },
      ],
      followUps: ['What web apps has he built?', "What's his stack?", 'Who is Kitsu?'],
    },
  },
  {
    id: 'web',
    mood: 'coding',
    keywords: ['web', 'webs', 'sitios', 'paginas', 'alma', 'ecommerce', 'tienda', 'set', 'ingenieria', 'medpulse', 'pulseras', 'qr', 'nfc', 'nextjs', 'react', 'astro', 'frontend', 'fullstack'],
    phrases: ['desarrollo web', 'web development', 'proyectos web', 'web projects'],
    es: {
      text: 'En desarrollo web creó la tienda Alma (Next.js, React, TypeScript, Supabase, Fuse.js), el sitio profesional de SET Ingeniería (Astro + Tailwind con casa interactiva y calculadora de BTU), la plataforma QR/NFC MedPulse SOS, el sitio bilingüe de Cockpit Suite y este portafolio en Astro.',
      links: [
        { label: 'SET Ingeniería ↗', href: 'https://set-ingenieria.vercel.app/', external: true },
        { label: 'Alma (Next.js)', href: '/proyectos/comercio-nextjs/' },
        { label: 'MedPulse SOS', href: '/proyectos/pulseras-emergencia/' },
      ],
      followUps: ['¿Qué es Cockpit Suite?', '¿Cómo estás hecho tú?', '¿Está disponible?'],
    },
    en: {
      text: 'On the web side he built Alma (Next.js, React, TypeScript, Supabase, Fuse.js e-commerce), SET Ingeniería (Astro + Tailwind with an interactive house view and BTU calculator), MedPulse SOS (QR/NFC emergency wristband platform), the bilingual Cockpit Suite site, and this Astro portfolio.',
      links: [
        { label: 'SET Ingeniería ↗', href: 'https://set-ingenieria.vercel.app/', external: true },
        { label: 'Alma (Next.js)', href: '/en/projects/comercio-nextjs/' },
        { label: 'MedPulse SOS', href: '/en/projects/pulseras-emergencia/' },
      ],
      followUps: ['What is Cockpit Suite?', 'How were you built?', 'Is he available to hire?'],
    },
  },
  {
    id: 'opensource',
    mood: 'coding',
    keywords: ['github', 'repo', 'repos', 'repositorio', 'codigo abierto', 'open source', 'crates', 'crate', 'lan-delta-sync', 'ffi-arena-bridge', 'dart-offline-outbox', 'buco', 'codigo', 'code'],
    phrases: ['codigo abierto', 'open source', 'ver github', 'public repos', 'crates rust'],
    es: {
      text: 'En github.com/M4QSZ publica repos con CI en verde (Linux y Windows): agent-orchestrator (Cockpit), lan-delta-sync (HLC + CRDT + ChaCha20 en Rust), ffi-arena-bridge (puente C99/dart:ffi anti-pánico), dart-offline-outbox, certified-arith-preproc (Lean 4/VeriPB), BUCO y este portafolio.',
      links: [
        { label: 'Perfil GitHub ↗', href: profile.github, external: true },
        { label: 'Muestra Rust', href: '/muestras/sync-local/' },
      ],
      followUps: ['Háblame de Cockpit', 'Ver sus 21 informes', 'Descargar CV'],
    },
    en: {
      text: 'On github.com/M4QSZ you’ll find public repos with green Linux & Windows CI: agent-orchestrator (Cockpit), lan-delta-sync (Rust HLC + CRDT + ChaCha20), ffi-arena-bridge (panic-safe C99/dart:ffi), dart-offline-outbox, certified-arith-preproc (Lean 4/VeriPB), BUCO, and this portfolio.',
      links: [
        { label: 'GitHub profile ↗', href: profile.github, external: true },
        { label: 'Rust code sample', href: '/en/samples/local-sync/' },
      ],
      followUps: ['Tell me about Cockpit', 'Browse 21 reports', 'Download résumé'],
    },
  },
  {
    id: 'languages',
    mood: 'happy',
    keywords: ['idiomas', 'idioma', 'ingles', 'english', 'espanol', 'spanish', 'portugues', 'italiano', 'aleman', 'japones', 'habla', 'speak', 'languages', 'c2'],
    phrases: ['que idiomas habla', 'what languages', 'habla ingles', 'speaks english'],
    es: {
      text: 'Habla español nativo, inglés nivel C2 (bilingüe técnico y profesional), portugués e italiano avanzados, y bases de alemán y japonés. Por eso todo su portafolio y sus 21 papers están publicados en español e inglés.',
      links: [{ label: 'Ver CV completo', href: '/cv/' }],
      followUps: ['¿Está disponible para remoto?', '¿Cómo lo contacto?'],
    },
    en: {
      text: 'He speaks native Spanish, C2 English (fluent technical & professional), advanced Portuguese and Italian, plus basic German and Japanese—which is why this entire portfolio and all 21 reports are bilingual.',
      links: [{ label: 'View full résumé', href: '/en/cv/' }],
      followUps: ['Is he open to remote/relocation?', 'How do I contact him?'],
    },
  },
  {
    id: 'contact',
    mood: 'happy',
    keywords: ['contacto', 'contactar', 'contact', 'email', 'correo', 'mail', 'linkedin', 'contratar', 'hire', 'trabajo', 'trabajar', 'disponible', 'available', 'remoto', 'remote', 'reubicacion', 'relocation', 'freelance', 'hibrido', 'presencial', 'entrevista', 'tarifa', 'precio', 'salario', 'rate', 'salary', 'horario', 'timezone'],
    phrases: ['como contactarlo', 'esta disponible', 'how to contact', 'hire miguel', 'open to work', 'trabajar juntos', 'cuanto cobra'],
    es: {
      text: `Está disponible para jornada completa o parcial: remoto, híbrido, presencial o reubicación (zona horaria UTC−4). Escríbele directo a ${profile.email} o por LinkedIn para conversar alcance, rol o presupuesto.`,
      links: [
        { label: 'Copiar correo', copyEmail: profile.email },
        { label: 'Enviar correo ↗', href: `mailto:${profile.email}` },
        { label: 'LinkedIn ↗', href: profile.linkedin, external: true },
      ],
      followUps: ['Descargar CV en PDF', '¿Qué idiomas habla?', 'Ver Cockpit Suite'],
    },
    en: {
      text: `He's open to full-time or part-time roles—remote, hybrid, on-site, or relocation (UTC−4 timezone). Reach him directly at ${profile.email} or on LinkedIn to discuss scope, role, or rates.`,
      links: [
        { label: 'Copy email', copyEmail: profile.email },
        { label: 'Send email ↗', href: `mailto:${profile.email}` },
        { label: 'LinkedIn ↗', href: profile.linkedin, external: true },
      ],
      followUps: ['Download PDF résumé', 'What languages does he speak?', 'Explore Cockpit Suite'],
    },
  },
  {
    id: 'cv',
    mood: 'wave',
    keywords: ['cv', 'curriculum', 'resume', 'pdf', 'hoja de vida', 'descargar', 'download', 'experiencia', 'experience', 'trayectoria'],
    phrases: ['descargar cv', 'ver curriculum', 'download resume', 'view cv'],
    es: {
      text: 'Puedes revisar su currículum interactivo en línea o descargar el PDF listo para imprimir en español o inglés.',
      links: [
        { label: 'Descargar CV (PDF)', href: '/cv-miguel-quevedo-es.pdf', download: true },
        { label: 'Abrir página CV', href: '/cv/' },
      ],
      followUps: ['¿Está disponible para trabajar?', '¿Cuál es su stack?'],
    },
    en: {
      text: 'You can view his formatted résumé online or download the print-ready PDF directly in English or Spanish.',
      links: [
        { label: 'Download CV (PDF)', href: '/cv-miguel-quevedo-en.pdf', download: true },
        { label: 'Open résumé page', href: '/en/cv/' },
      ],
      followUps: ['Is he open to work?', "What's his tech stack?"],
    },
  },
  {
    id: 'kitsu',
    mood: 'happy',
    keywords: ['zorro', 'zorrito', 'kitsu', 'fox', 'peluche', 'plush', 'estrella', 'star', 'mascota', 'escritorio', 'desk'],
    phrases: ['quien es el zorro', 'el peluche', 'fox plushie', 'kitsu'],
    es: {
      text: 'Es Kitsu, el zorro de peluche con estrella en el escritorio del inicio. Si pasas el cursor o haces clic sobre él en la escena de arriba, reacciona al instante.',
      followUps: ['¿Cómo estás hecho tú?', '¿Qué es Cockpit Suite?'],
    },
    en: {
      text: "That's Kitsu, the plush fox holding a star on the studio desk up top. Hover or click on it in the hero scene to see its reaction.",
      followUps: ['How were you built?', 'What is Cockpit Suite?'],
    },
  },
  {
    id: 'meta-svg',
    mood: 'coding',
    keywords: ['como estas hecho', 'svg', 'animaciones', 'animacion', 'animations', 'built', 'made', 'api', 'modelo', 'gorra', 'lentes', 'gafas', 'glasses', 'cap'],
    phrases: ['como estas hecho', 'how were you made', 'how were you built', 'eres una ia', 'are you ai', 'tus lentes'],
    es: {
      text: 'Soy un SVG vectorial articulado en 4 capas con física continua en CSS + TypeScript, conectado en vivo a un Worker de Cloudflare Workers AI (Llama 3.3) entrenado con el CV, portafolio y repos públicos de Miguel, con respaldo offline instantáneo.',
      followUps: ['¿Qué hace Miguel en Rust?', '¿Quién es Kitsu?', '¿Cómo lo contacto?'],
    },
    en: {
      text: "I'm a 4-layer articulated inline SVG driven by continuous spring physics in CSS + TypeScript, connected live to a Cloudflare Workers AI backend (Llama 3.3) grounded in Miguel's CV, portfolio, and public GitHub repos, with instant offline fallback.",
      followUps: ['What does Miguel build in Rust?', 'Who is Kitsu?', 'How do I contact him?'],
    },
  },
  {
    id: 'compliment',
    mood: 'happy',
    keywords: ['genial', 'cool', 'increible', 'awesome', 'love', 'encanta', 'gracias', 'thanks', 'thank you', 'chido', 'brutal', 'fino', 'excelente', 'bueno'],
    phrases: ['muchas gracias', 'thank you', 'buen trabajo', 'nice work'],
    es: {
      text: 'Gracias. Si quieres revisar algún proyecto concreto, los 21 informes técnicos o contactar directo con Miguel, dime qué buscas.',
      followUps: ['Ver Cockpit Suite', 'Descargar CV', '¿Cómo contactarlo?'],
    },
    en: {
      text: 'Thanks. If you want to inspect a specific project, browse the 21 technical reports, or reach Miguel directly, let me know.',
      followUps: ['Explore Cockpit Suite', 'Download résumé', 'How to contact him?'],
    },
  },
];

export function getTopicExtras(
  topic: string | undefined,
  en: boolean,
): { links?: BotActionLink[]; followUps?: string[] } {
  if (!topic) return { followUps: getStarterChips(en) };
  const entry = ENTRIES.find((e) => e.id === topic);
  if (!entry) return { followUps: getStarterChips(en) };
  const localized = en ? entry.en : entry.es;
  return {
    links: localized.links,
    followUps: localized.followUps ?? getStarterChips(en),
  };
}

export function getStarterChips(en: boolean): string[] {
  return en
    ? ['Why hire Miguel?', 'What is Cockpit Suite?', "What's his tech stack?", 'Is he open to work?']
    : ['¿Por qué contratar a Miguel?', '¿Qué es Cockpit Suite?', '¿Cuál es su stack?', '¿Está disponible?'];
}

export function getGreetingMessage(en: boolean): BotReply {
  return {
    id: 'welcome',
    mood: 'wave',
    text: en
      ? "Hey. I'm MQ, Miguel's AI portfolio assistant. Ask anything about Cockpit Suite, Meson, his Rust/Flutter stack, GitHub repos, 21 reports, or availability."
      : 'Hola. Soy MQ, el asistente con IA del portafolio de Miguel. Pregúntame lo que quieras sobre Cockpit Suite, Meson, su stack Rust/Flutter, repos en GitHub, sus 21 informes o disponibilidad.',
    followUps: getStarterChips(en),
  };
}

export function answerQuestion(rawQuery: string, en: boolean): BotReply {
  const query = normalize(rawQuery);
  if (!query) return getGreetingMessage(en);

  const tokens = query.split(' ').filter((w) => w.length >= 2);
  let bestEntry: KnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of ENTRIES) {
    let score = 0;

    if (entry.phrases) {
      for (const phrase of entry.phrases) {
        const normPhrase = normalize(phrase);
        if (query.includes(normPhrase)) score += 6;
      }
    }

    for (const kw of entry.keywords) {
      const normKw = normalize(kw);
      if (normKw.includes(' ')) {
        if (query.includes(normKw)) score += 4.5;
        continue;
      }
      if (tokens.includes(normKw)) {
        score += 3.5;
      } else if (normKw.length >= 4 && tokens.some((t) => t.startsWith(normKw) || normKw.startsWith(t))) {
        score += 2.2;
      } else if (normKw.length >= 4) {
        for (const t of tokens) {
          if (t.length >= 4 && trigramOverlap(t, normKw) >= 0.55) {
            score += 1.4;
            break;
          }
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (bestEntry && bestScore >= 1.4) {
    const localized = en ? bestEntry.en : bestEntry.es;
    return {
      id: bestEntry.id,
      mood: bestEntry.mood,
      text: localized.text,
      links: localized.links,
      followUps: localized.followUps,
    };
  }

  return {
    id: 'fallback',
    mood: 'thinking',
    text: en
      ? "I can share details on Cockpit Suite, Meson, Miguel's tech stack, public GitHub repos, 21 research papers, languages, and hiring availability—try one of these:"
      : 'Puedo contarte sobre Cockpit Suite, Meson, su stack técnico, repos públicos en GitHub, sus 21 informes, idiomas o cómo contactarlo:',
    followUps: en
      ? ['Why hire Miguel?', 'What is Cockpit Suite?', "What's his tech stack?", 'How can I contact him?']
      : ['¿Por qué contratar a Miguel?', '¿Qué es Cockpit Suite?', '¿Cuál es su stack?', '¿Cómo lo contacto?'],
  };
}
