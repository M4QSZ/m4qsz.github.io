// Use the studio clock so all reactions freeze with the scene.
export function plushFox(scene: HTMLElement) {
  const root = scene.querySelector<SVGGElement>('.fox')!;
  const part = (id: string) => root.querySelector<SVGElement>('.fox-' + id)!;
  const body = part('stuffing'), head = part('head'), heart = part('heart');
  const left = part('left'), right = part('right'), eyes = part('eyes'), smile = part('smile');
  const duration = 1.25;
  let time = 0, elapsed = duration, inside = false;
  let resting = false;

  function notice(event: PointerEvent) {
    const matrix = root.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const hit = p.x >= 6 && p.x <= 155 && p.y >= 5 && p.y <= 170;
    if (hit && (!inside || event.type === 'pointerdown') && elapsed > .32) elapsed = 0;
    inside = hit;
  }

  function advance(dt: number) {
    time += dt;
    const idle = time % 7.6;
    // Leave the SVG untouched between ear wiggles and pointer reactions.
    if (resting && elapsed === duration && idle > 1.2) return;
    elapsed = Math.min(duration, elapsed + dt);
    resting = elapsed === duration && idle > 1.2;
    if (resting) {
      resetPose();
      return;
    }
    const pulse = (at: number, width: number) => Math.exp(-(((elapsed - at) / width) ** 2));
    const wiggle = idle < 1.2 ? Math.sin(idle * 5 * Math.PI) * Math.sin(idle / 1.2 * Math.PI) ** 2 : 0;
    const squeeze = .11 * pulse(.14, .075) - .025 * pulse(.32, .10) + .014 * pulse(.5, .09);
    const tilt = 6 * pulse(.55, .26);
    const happy = elapsed > .09 && elapsed < .84;
    body.setAttribute('transform', `translate(76 169) scale(${1+squeeze*.45} ${1-squeeze}) translate(-76 -169)`);
    head.setAttribute('transform', `rotate(${-tilt} 76 106)`);
    left.setAttribute('transform', `rotate(${-7*wiggle-tilt} 30 44)`);
    right.setAttribute('transform', `rotate(${4*wiggle+tilt} 122 44)`);
    eyes.setAttribute('opacity', happy ? '0' : '1');
    smile.setAttribute('opacity', happy ? '1' : '0');
    const progress = Math.max(0, (elapsed - .16) / (duration - .16));
    heart.setAttribute('opacity', String(Math.min(1, progress*7, (1-progress)*4)));
    heart.setAttribute('transform', `translate(${150+11*progress} ${45-45*progress}) rotate(14) scale(${Math.min(1,progress*6)})`);
  }

  function resetPose() {
    for (const el of [body, head, left, right, heart]) el.removeAttribute('transform');
    eyes.setAttribute('opacity', '1');
    smile.setAttribute('opacity', '0');
    heart.setAttribute('opacity', '0');
  }

  function reset() {
    time = 0;
    elapsed = duration;
    inside = false;
    resetPose();
  }
  return { advance, notice, reset };
}
