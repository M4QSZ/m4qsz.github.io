import {
  getGreetingMessage,
  type BotReply,
  type MiniMiguelMood,
} from '../data/miniMiguelKnowledge';
import { probeAiEndpoint, resolveMiniMiguelReply, type AiSource, type ChatTurn } from './miniMiguelAi';

type ExtendedMood = MiniMiguelMood | 'sleepy';

let supportsDisplayTransition: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

export function initMiniMiguel() {
  const root = document.querySelector<HTMLElement>('.mm-root');
  if (!root || root.dataset.ready === 'true') return;
  root.dataset.ready = 'true';

  const en = root.dataset.lang === 'en';
  const launcher = root.querySelector<HTMLButtonElement>('#mm-launcher');
  const panel = root.querySelector<HTMLElement>('#mini-miguel-panel');
  const closeBtn = root.querySelector<HTMLButtonElement>('#mm-close-btn');
  const motionBtn = root.querySelector<HTMLButtonElement>('#mm-motion-btn');
  const avatarBtn = root.querySelector<HTMLButtonElement>('#mm-avatar-btn');
  const peek = root.querySelector<HTMLElement>('#mm-peek');
  const peekTrigger = root.querySelector<HTMLButtonElement>('#mm-peek-trigger');
  const peekDismiss = root.querySelector<HTMLButtonElement>('#mm-peek-dismiss');
  const messagesEl = root.querySelector<HTMLElement>('#mm-messages');
  const chipsEl = root.querySelector<HTMLElement>('#mm-chips');
  const form = root.querySelector<HTMLFormElement>('#mm-form');
  const input = root.querySelector<HTMLInputElement>('#mm-chat-input');
  const sendBtn = root.querySelector<HTMLButtonElement>('.mm-send');
  const statusText = root.querySelector<HTMLElement>('#mm-status-text');
  const svgs = Array.from(root.querySelectorAll<SVGSVGElement>('.mm-svg'));

  if (!launcher || !panel || !messagesEl || !chipsEl || !form || !input) return;

  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const nativePopover = Object.hasOwn(HTMLElement.prototype, 'popover');
  const nativeInvoker = 'commandForElement' in HTMLButtonElement.prototype;

  // =========================================================================
  // NATURAL LIVING RIG STATE (spring-damper physics + organic cadence)
  // =========================================================================
  let paused = false;
  let initializedChat = false;
  let currentMood: ExtendedMood = 'idle';
  let moodTimer = 0;
  let heartTimer = 0;
  let peekTimer = 0;
  let boopCount = 0;
  let lastOpenedByKeyboard = false;
  let lastSource: AiSource = 'local';
  const history: ChatTurn[] = [];

  // Continuous physics state
  let rafId = 0;
  let lastNow = 0;
  let clock = 0;
  let lastActiveAt = performance.now();
  let busyThinking = false;

  // Gaze & head spring state
  let ptrX = 0;
  let ptrY = 0;
  let eyeX = 0;
  let eyeY = 0;
  let headX = 0;
  let headY = 0;
  let headRot = 0;
  let headRotVel = 0;

  // Organic two-joint wave pulse (decays smoothly to rest!)
  let waveEnergy = 0;
  let wavePhase = 0;
  let lastHoverWaveAt = 0;

  // Squish bounce pulse (for clicks / wakeups / boops)
  let squishElapsed = 1;
  const SQUISH_DUR = 0.62;

  // Natural blinking (single + occasional double blink)
  let nextBlinkAt = 2.4 + Math.random() * 2.5;
  let blinkPhase = 1; // 0..1 when active, >=1 when open
  let doubleBlinkQueued = false;

  // Organic syllable speaking cadence
  let speakingUntil = 0;
  let talkTarget = 0.25;
  let talkCurrent = 0.25;
  let nextSyllableAt = 0;

  // User typing attentiveness
  let typingUntil = 0;

  const sourceLabel = () => {
    if (lastSource === 'cloud-free') return en ? 'Online · Live AI' : 'En línea · IA activa';
    return en ? "Online · Miguel's assistant" : 'En línea · Asistente de Miguel';
  };

  const statusLabels: Record<ExtendedMood | 'typing', () => string> = en
    ? {
        idle: sourceLabel,
        wave: () => 'Waving hello!',
        happy: () => 'Happy to help!',
        thinking: () => 'Thinking…',
        coding: () => 'Tech mode active',
        sleepy: () => 'Resting quietly…',
        typing: () => 'Listening closely…',
      }
    : {
        idle: sourceLabel,
        wave: () => '¡Saludando!',
        happy: () => '¡Con mucho gusto!',
        thinking: () => 'Pensando…',
        coding: () => 'Modo técnico activo',
        sleepy: () => 'Descansando un poco…',
        typing: () => 'Escuchando…',
      };

  const isOpen = () =>
    nativePopover ? panel.matches(':popover-open') : panel.classList.contains(':popover-open');

  function triggerBlink(allowDouble = false) {
    if (blinkPhase < 1) return;
    blinkPhase = 0;
    doubleBlinkQueued = allowDouble && Math.random() < 0.24;
  }

  function triggerWave(strength = 1) {
    waveEnergy = Math.min(1.25, Math.max(waveEnergy, strength));
  }

  function triggerSquish(withHeart = false) {
    squishElapsed = 0;
    if (withHeart) {
      window.clearTimeout(heartTimer);
      for (const svg of svgs) svg.dataset.heart = 'false';
      void root!.offsetWidth;
      for (const svg of svgs) svg.dataset.heart = 'true';
      heartTimer = window.setTimeout(() => {
        for (const svg of svgs) svg.dataset.heart = 'false';
      }, 1100);
    }
  }

  function markActive() {
    lastActiveAt = performance.now();
    if (currentMood === 'sleepy') {
      triggerSquish(false);
      triggerBlink(false);
      setMood('happy', 1300);
    }
  }

  function setMood(mood: ExtendedMood, holdMs = 0) {
    window.clearTimeout(moodTimer);
    if (currentMood !== mood && mood !== 'happy') {
      // Natural micro-blink on mood shift makes transitions look lifelike!
      triggerBlink(false);
    }
    currentMood = mood;
    root!.dataset.state = mood;
    for (const svg of svgs) svg.dataset.mood = mood;
    if (statusText) {
      statusText.textContent =
        mood === 'thinking' && !busyThinking ? sourceLabel() : statusLabels[mood]();
    }
    if (mood === 'wave') triggerWave(1.0);
    if (holdMs > 0) {
      moodTimer = window.setTimeout(() => {
        if (!busyThinking) setMood('idle');
      }, holdMs);
    }
  }

  function startSpeaking(durationMs: number) {
    if (paused || reducedQuery.matches) return;
    speakingUntil = performance.now() + durationMs;
    nextSyllableAt = performance.now();
    for (const svg of svgs) svg.dataset.speaking = 'true';
  }

  function stopSpeaking() {
    speakingUntil = 0;
    for (const svg of svgs) {
      svg.dataset.speaking = 'false';
      svg.style.setProperty('--mm-talk-sy', '0.6');
    }
  }

  // =========================================================================
  // MAIN ORGANIC ANIMATION LOOP (60fps compositor vars, pauses cleanly!)
  // =========================================================================
  function stepRig(now: number) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    clock += dt;

    // Gentle sleepy idle after 45s untouched (only when chat panel is closed)
    if (
      currentMood === 'idle' &&
      !isOpen() &&
      !busyThinking &&
      now - lastActiveAt > 45000
    ) {
      setMood('sleepy');
    }

    // 1. Organic chest breathing (calmer & deeper when sleepy)
    const breathFreq = currentMood === 'sleepy' ? 1.3 : 2.05;
    const breathAmp = currentMood === 'sleepy' ? 2.6 : 1.9;
    const breathWave = Math.sin(clock * breathFreq);
    const breathY = -breathAmp * breathWave;

    // 2. Elastic squish pulse (boop / click / wake)
    let sx = 1;
    let sy = 1 + breathWave * 0.009;
    if (squishElapsed < SQUISH_DUR) {
      squishElapsed = Math.min(SQUISH_DUR, squishElapsed + dt);
      const p = (at: number, w: number) => Math.exp(-(((squishElapsed - at) / w) ** 2));
      const sq = 0.1 * p(0.12, 0.07) - 0.045 * p(0.3, 0.1) + 0.018 * p(0.47, 0.09);
      sx = 1 + sq * 0.72;
      sy = 1 - sq;
    }

    // 3. Natural gaze & head targets based on current living state
    let targetEyeX = ptrX;
    let targetEyeY = ptrY;
    let targetHeadRot = ptrX * 0.42;
    let targetHeadX = ptrX * 0.45;
    let targetHeadY = ptrY * 0.32;

    if (currentMood === 'thinking') {
      targetEyeX = -6.2 + Math.sin(clock * 1.4) * 1.1;
      targetEyeY = -5.2 + Math.cos(clock * 1.1) * 0.8;
      targetHeadRot = -5.4 + Math.sin(clock * 1.5) * 1.4;
      targetHeadX = -2.2;
      targetHeadY = -2.4;
    } else if (currentMood === 'sleepy') {
      targetEyeX = 0;
      targetEyeY = 3.2;
      targetHeadRot = -3.8 + Math.sin(clock * 0.9) * 1.4;
      targetHeadX = 0;
      targetHeadY = 4.2 + breathWave * 1.2;
    } else if (currentMood === 'coding') {
      targetEyeX = ptrX * 0.6;
      targetEyeY = ptrY * 0.4;
      targetHeadRot = 3.4 + Math.sin(clock * 1.8) * 0.8;
      targetHeadY = -1.2;
    } else if (now < typingUntil && isOpen()) {
      // Lean gently & look toward the chat input while visitor types!
      targetEyeX = -4.2;
      targetEyeY = 4.4;
      targetHeadRot = -3.0 + Math.sin(clock * 3.2) * 0.6;
      targetHeadX = -2.5;
      targetHeadY = 2.0;
    } else if (now < speakingUntil) {
      // Conversational head nods while talking
      targetHeadRot = Math.sin(clock * 4.4) * 2.2 + ptrX * 0.22;
      targetHeadY = Math.sin(clock * 6.2) * 1.4;
    } else if (currentMood === 'wave') {
      targetHeadRot = 4.2 + Math.sin(clock * 3.8) * 1.3;
    } else {
      // Subtle organic idle micro-sway so he never freezes like plastic
      targetHeadRot += Math.sin(clock * 0.85) * 1.1;
    }

    // Smooth exponential eye glide + spring-damper head rotation
    const eyeLerp = 1 - Math.exp(-13 * dt);
    eyeX += (targetEyeX - eyeX) * eyeLerp;
    eyeY += (targetEyeY - eyeY) * eyeLerp;

    const headLerp = 1 - Math.exp(-7.5 * dt);
    headX += (targetHeadX - headX) * headLerp;
    headY += (targetHeadY - headY) * headLerp;

    const springForce = (targetHeadRot - headRot) * 52;
    headRotVel = (headRotVel + springForce * dt) * Math.exp(-9.2 * dt);
    headRot += headRotVel * dt;

    // 4. Two-joint natural waving follow-through (shoulder leads, wrist follows!)
    let armRot = Math.sin(clock * 1.4) * 1.2; // gentle resting breathing sway
    let handRot = Math.sin(clock * 1.4 - 0.5) * 1.8;
    if (waveEnergy > 0.01) {
      wavePhase += dt * 11.2;
      waveEnergy *= Math.exp(-1.25 * dt);
      armRot += Math.sin(wavePhase) * 6.5 * waveEnergy - 4.5 * waveEnergy;
      handRot += Math.sin(wavePhase - 0.55) * 15.5 * waveEnergy;
    }

    // 5. Natural blinking + sleepy drooping eyelids
    if (clock >= nextBlinkAt && currentMood !== 'happy' && currentMood !== 'sleepy') {
      triggerBlink(true);
      nextBlinkAt = clock + 3.2 + Math.random() * 3.6;
    }
    let lidScale = currentMood === 'sleepy' ? 0.62 + breathWave * 0.04 : 0;
    if (blinkPhase < 1) {
      blinkPhase += dt / 0.21;
      const b = blinkPhase < 0.42 ? blinkPhase / 0.42 : Math.max(0, 1 - (blinkPhase - 0.42) / 0.58);
      lidScale = Math.max(lidScale, Math.min(1, b * 1.06));
      if (blinkPhase >= 1 && doubleBlinkQueued) {
        doubleBlinkQueued = false;
        blinkPhase = 0;
      }
    }

    // 6. Natural variable-syllable mouth movement while talking
    if (now < speakingUntil) {
      if (now >= nextSyllableAt) {
        talkTarget = 0.26 + Math.random() * 0.84;
        nextSyllableAt = now + 85 + Math.random() * 95;
      }
      talkCurrent += (talkTarget - talkCurrent) * (1 - Math.exp(-24 * dt));
    } else if (speakingUntil > 0) {
      stopSpeaking();
    }

    // Push compositor CSS variables cleanly
    for (const svg of svgs) {
      const s = svg.style;
      s.setProperty('--mm-breath-y', `${breathY.toFixed(2)}px`);
      s.setProperty('--mm-sx', sx.toFixed(4));
      s.setProperty('--mm-sy', sy.toFixed(4));
      s.setProperty('--mm-px', `${eyeX.toFixed(2)}px`);
      s.setProperty('--mm-py', `${eyeY.toFixed(2)}px`);
      s.setProperty('--mm-hx', `${headX.toFixed(2)}px`);
      s.setProperty('--mm-hy', `${headY.toFixed(2)}px`);
      s.setProperty('--mm-hrot', `${headRot.toFixed(2)}deg`);
      s.setProperty('--mm-arm-rot', `${armRot.toFixed(2)}deg`);
      s.setProperty('--mm-hand-rot', `${handRot.toFixed(2)}deg`);
      s.setProperty('--mm-lid', lidScale.toFixed(3));
      s.setProperty('--mm-lid-op', lidScale > 0.03 ? '1' : '0');
      if (now < speakingUntil) {
        s.setProperty('--mm-talk-sy', talkCurrent.toFixed(3));
      }
    }

    rafId = window.requestAnimationFrame(stepRig);
  }

  function resetNeutralPose() {
    for (const svg of svgs) {
      const s = svg.style;
      s.setProperty('--mm-breath-y', '0px');
      s.setProperty('--mm-sx', '1');
      s.setProperty('--mm-sy', '1');
      s.setProperty('--mm-px', '0px');
      s.setProperty('--mm-py', '0px');
      s.setProperty('--mm-hx', '0px');
      s.setProperty('--mm-hy', '0px');
      s.setProperty('--mm-hrot', '0deg');
      s.setProperty('--mm-arm-rot', '0deg');
      s.setProperty('--mm-hand-rot', '0deg');
      s.setProperty('--mm-lid', '0');
      s.setProperty('--mm-lid-op', '0');
    }
    stopSpeaking();
  }

  function syncLoop() {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
    if (paused || reducedQuery.matches || document.hidden) {
      if (paused || reducedQuery.matches) resetNeutralPose();
      return;
    }
    lastNow = performance.now();
    rafId = window.requestAnimationFrame(stepRig);
  }

  // =========================================================================
  // POPOVER & ACCESSIBLE TOP-LAYER CONTROL
  // =========================================================================
  function hidePeek() {
    window.clearTimeout(peekTimer);
    if (peek) peek.dataset.visible = 'false';
  }

  function syncExpanded(open: boolean) {
    launcher!.setAttribute('aria-expanded', open ? 'true' : 'false');
    markActive();
    if (open) {
      hidePeek();
      ensureWelcome();
      if (!paused && !reducedQuery.matches) setMood('wave', 1400);
      window.setTimeout(() => {
        input!.focus({ preventScroll: true });
      }, 60);
    } else {
      stopSpeaking();
      setMood('idle');
    }
  }

  function openPanel() {
    panel!.removeAttribute('data-closing');
    if (nativePopover) {
      if (!panel!.matches(':popover-open')) panel!.showPopover();
    } else {
      panel!.classList.add(':popover-open');
      syncExpanded(true);
    }
  }

  async function closePanel(returnFocus = false) {
    if (!isOpen()) return;
    if (nativePopover) {
      if (!supportsTopLayerExit() && !reducedQuery.matches) {
        panel!.setAttribute('data-closing', '');
        const animations = panel!.getAnimations({ subtree: true });
        if (animations.length > 0) {
          await Promise.race([
            Promise.allSettled(animations.map((a) => a.finished)),
            new Promise((r) => window.setTimeout(r, 420)),
          ]);
        }
        if (!panel!.hasAttribute('data-closing')) return;
        panel!.removeAttribute('data-closing');
      }
      panel!.hidePopover();
    } else {
      panel!.classList.remove(':popover-open');
      syncExpanded(false);
    }
    if (returnFocus || lastOpenedByKeyboard) {
      launcher!.focus({ preventScroll: true });
    }
  }

  function togglePanel() {
    if (isOpen()) {
      void closePanel(false);
    } else {
      openPanel();
    }
  }

  if (nativePopover) {
    panel.addEventListener('toggle', (event) => {
      const e = event as ToggleEvent;
      syncExpanded(e.newState === 'open');
    });
  }

  if (!nativeInvoker || !nativePopover) {
    launcher.addEventListener('click', (e) => {
      e.preventDefault();
      togglePanel();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      if (!nativePopover || !supportsTopLayerExit() || !nativeInvoker) {
        e.preventDefault();
        void closePanel(true);
      } else {
        window.setTimeout(() => {
          launcher.focus({ preventScroll: true });
        }, 0);
      }
    });
  }

  if (!nativePopover) {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) void closePanel(true);
    });
    document.addEventListener('click', (e) => {
      if (!isOpen()) return;
      const target = e.target as Node | null;
      if (target && !panel.contains(target) && !launcher.contains(target)) {
        void closePanel(false);
      }
    });
  }

  launcher.addEventListener('keydown', () => {
    lastOpenedByKeyboard = true;
  });
  launcher.addEventListener('pointerenter', () => {
    markActive();
    const now = performance.now();
    if (now - lastHoverWaveAt > 2600 && !isOpen()) {
      lastHoverWaveAt = now;
      triggerWave(0.95);
    }
  });
  launcher.addEventListener('pointerdown', () => {
    lastOpenedByKeyboard = false;
    markActive();
    triggerSquish(true);
  });

  if (peekTrigger) {
    peekTrigger.addEventListener('click', () => {
      hidePeek();
      openPanel();
    });
  }
  if (peekDismiss) {
    peekDismiss.addEventListener('click', () => {
      hidePeek();
      try {
        sessionStorage.setItem('mm-peek-dismissed', '1');
      } catch {
        // Ignore storage errors
      }
    });
  }

  // Header avatar boop easter egg
  if (avatarBtn) {
    avatarBtn.addEventListener('click', () => {
      markActive();
      boopCount += 1;
      triggerSquish(true);
      setMood('happy', 1900);
      if (boopCount === 3) {
        appendBotReply({
          id: 'boop-egg',
          mood: 'happy',
          text: en
            ? 'Easy on the MQ cap. Want to check Cockpit Suite or Miguel’s résumé?'
            : 'Cuidado con la gorra MQ. ¿Quieres ver Cockpit Suite o el CV de Miguel?',
          followUps: en
            ? ['What is Cockpit Suite?', 'Download PDF résumé']
            : ['¿Qué es Cockpit Suite?', 'Descargar CV en PDF'],
        });
      }
    });
  }

  // WCAG 2.2.2 Pause / Play animation control
  function updateMotionUi() {
    root!.classList.toggle('mm-paused', paused || reducedQuery.matches);
    if (motionBtn) {
      const label = paused
        ? en
          ? 'Resume assistant animations'
          : 'Reanudar animaciones del asistente'
        : en
          ? 'Pause assistant animations'
          : 'Pausar animaciones del asistente';
      motionBtn.setAttribute('aria-label', label);
      motionBtn.title = label;
      motionBtn.dataset.paused = paused ? 'true' : 'false';
    }
    syncLoop();
  }

  if (motionBtn) {
    motionBtn.addEventListener('click', () => {
      paused = !paused;
      updateMotionUi();
    });
  }

  const studioScene = document.querySelector<HTMLElement>('.workspace');
  if (studioScene) {
    new MutationObserver(() => {
      if (studioScene.classList.contains('paused')) {
        paused = true;
        updateMotionUi();
      }
    }).observe(studioScene, { attributes: true, attributeFilter: ['class'] });
  }
  reducedQuery.addEventListener('change', updateMotionUi);
  document.addEventListener('visibilitychange', syncLoop);

  // =========================================================================
  // CHAT RENDERING & FREE AI + LOCAL CONVERSATION LOOP
  // =========================================================================
  function renderChips(chips: string[]) {
    chipsEl!.replaceChildren();
    for (const label of chips) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mm-chip';
      btn.textContent = label;
      btn.addEventListener('click', () => void submitUserMessage(label));
      chipsEl!.appendChild(btn);
    }
  }

  function scrollToBottom() {
    messagesEl!.scrollTop = messagesEl!.scrollHeight;
  }

  function appendUserBubble(text: string) {
    const item = document.createElement('div');
    item.className = 'mm-msg mm-msg--user';
    const bubble = document.createElement('p');
    bubble.className = 'mm-bubble';
    bubble.textContent = text;
    item.appendChild(bubble);
    messagesEl!.appendChild(item);
    scrollToBottom();
  }

  function appendBotReply(reply: BotReply) {
    const item = document.createElement('div');
    item.className = 'mm-msg mm-msg--bot';

    const bubble = document.createElement('p');
    bubble.className = 'mm-bubble';
    bubble.textContent = reply.text;
    item.appendChild(bubble);

    if (reply.links && reply.links.length > 0) {
      const linksRow = document.createElement('div');
      linksRow.className = 'mm-links';

      for (const link of reply.links) {
        if (link.copyEmail) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mm-link-pill';
          btn.textContent = link.label;
          btn.addEventListener('click', async () => {
            try {
              await navigator.clipboard.writeText(link.copyEmail!);
              const orig = btn.textContent;
              btn.textContent = en ? 'Copied!' : '¡Copiado!';
              triggerSquish(true);
              setMood('happy', 1600);
              window.setTimeout(() => {
                btn.textContent = orig;
              }, 1600);
            } catch {
              window.location.href = `mailto:${link.copyEmail}`;
            }
          });
          linksRow.appendChild(btn);
        } else if (link.href) {
          const a = document.createElement('a');
          a.className = 'mm-link-pill';
          a.href = link.href;
          a.textContent = link.label;
          if (link.external) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          if (link.download) {
            a.setAttribute('download', '');
          }
          linksRow.appendChild(a);
        }
      }
      item.appendChild(linksRow);
    }

    messagesEl!.appendChild(item);
    scrollToBottom();

    if (reply.followUps) {
      renderChips(reply.followUps);
    }
  }

  function ensureWelcome() {
    if (initializedChat) return;
    initializedChat = true;
    appendBotReply(getGreetingMessage(en));
  }

  async function submitUserMessage(raw: string) {
    const text = raw.trim();
    if (!text || busyThinking) return;

    markActive();
    ensureWelcome();
    appendUserBubble(text);
    history.push({ role: 'user', text });
    input!.value = '';
    busyThinking = true;

    // Natural thinking state while resolving live AI / local answer
    setMood('thinking');
    messagesEl!.setAttribute('aria-busy', 'true');
    sendBtn?.setAttribute('aria-disabled', 'true');
    const typing = document.createElement('div');
    typing.className = 'mm-typing';
    typing.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) {
      typing.appendChild(document.createElement('span'));
    }
    messagesEl!.appendChild(typing);
    scrollToBottom();

    const minBeatMs = reducedQuery.matches || paused ? 60 : 420;
    const started = performance.now();
    const { reply, source } = await resolveMiniMiguelReply(text, en, history);
    lastSource = source;

    const remaining = minBeatMs - (performance.now() - started);
    if (remaining > 0) {
      await new Promise((r) => window.setTimeout(r, remaining));
    }

    typing.remove();
    busyThinking = false;
    messagesEl!.removeAttribute('aria-busy');
    sendBtn?.removeAttribute('aria-disabled');
    history.push({ role: 'assistant', text: reply.text });
    appendBotReply(reply);

    setMood(reply.mood, 3800);
    if (reply.mood === 'happy') triggerSquish(false);
    startSpeaking(Math.min(1850, Math.max(650, reply.text.length * 7)));
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void submitUserMessage(input.value);
  });

  // Attentive lean & gaze while user types
  input.addEventListener('input', () => {
    markActive();
    if (input.value.trim().length > 0) {
      typingUntil = performance.now() + 1800;
      if (statusText && !busyThinking) statusText.textContent = statusLabels.typing();
    } else {
      typingUntil = 0;
      if (statusText && !busyThinking) statusText.textContent = statusLabels[currentMood]();
    }
  });

  // Natural cursor gaze & head tracking
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || paused || reducedQuery.matches) return;
      const rect = launcher.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.52;
      const cy = rect.top + rect.height * 0.44;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 260) markActive();
      const factor = Math.min(1, dist / 280);
      ptrX = (dx / dist) * 6.8 * factor;
      ptrY = (dy / dist) * 5.0 * factor;
    },
    { passive: true },
  );

  // Brief natural welcome wave on initial load
  if (!reducedQuery.matches) {
    window.setTimeout(() => {
      if (!paused && !isOpen()) triggerWave(0.9);
    }, 650);
  }

  let alreadyDismissed = false;
  try {
    alreadyDismissed = sessionStorage.getItem('mm-peek-dismissed') === '1';
  } catch {
    alreadyDismissed = false;
  }

  if (peek && !alreadyDismissed) {
    peekTimer = window.setTimeout(() => {
      if (!isOpen()) peek.dataset.visible = 'true';
    }, 1700);
  }

  void probeAiEndpoint().then((status) => {
    if (status.configured) {
      lastSource = 'cloud-free';
      if (statusText && currentMood === 'idle' && !busyThinking) {
        statusText.textContent = sourceLabel();
      }
    }
  });

  updateMotionUi();
}
