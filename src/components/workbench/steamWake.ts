// Carve a soft trail in the existing luminance mask. The animated wisps keep
// rising on either side, so fresh vapor fills the gap from below.
export function steamWake(scene: HTMLElement) {
  const plume = scene.querySelector<SVGGElement>('.coffee-steam')!;
  const mask = scene.querySelector<SVGGElement>('.steam-wake')!;
  const gaps: { node: SVGCircleElement; x: number; y: number; age: number; sway: number }[] = [];

  function cross(from: PointerEvent, to: PointerEvent) {
    const matrix = plume.getScreenCTM();
    if (!matrix) return;
    const inverse = matrix.inverse();
    const a = new DOMPoint(from.clientX, from.clientY).matrixTransform(inverse);
    const b = new DOMPoint(to.clientX, to.clientY).matrixTransform(inverse);
    const dx = b.x-a.x, dy = b.y-a.y;
    // Sample the whole stroke, including quick passes between consecutive events.
    const steps = Math.max(1, Math.ceil(Math.hypot(dx,dy)/12));
    for (let i=1; i<=steps; i++) {
      const x = a.x + dx*i/steps, y = a.y + dy*i/steps;
      if (x<320 || x>442 || y<458 || y>635) continue;
      const last = gaps[gaps.length-1];
      if (last && last.age<.12 && Math.hypot(x-last.x,y-last.y)<10) continue;

      if (gaps.length >= 24) gaps.shift()!.node.remove();
      const node = document.createElementNS('http://www.w3.org/2000/svg','circle');
      node.setAttribute('r','1');
      node.setAttribute('opacity','0');
      mask.append(node);
      gaps.push({node,x,y,age:0,sway:Math.tanh(dx/12)*19});
    }
  }

  function advance(dt: number) {
    for (let i=gaps.length-1; i>=0; i--) {
      const gap = gaps[i];
      gap.age += dt;
      const t = gap.age/1.12;
      if (t>=1) {
        gap.node.remove();
        gaps.splice(i,1);
        continue;
      }
      const x = gap.x + gap.sway*(1-Math.exp(-4*t)) + 5*t;
      const y = gap.y - 52*t;
      gap.node.setAttribute('transform',`translate(${x} ${y}) scale(${24+15*t} ${16+9*t})`);
      gap.node.setAttribute('opacity',String(1-t*t*(3-2*t)));
    }
  }

  function clear() {
    mask.replaceChildren();
    gaps.length = 0;
  }
  return {cross, advance, clear};
}
