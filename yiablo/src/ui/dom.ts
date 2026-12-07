/** Utilidades mínimas de DOM para la interfaz (sin frameworks). */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls = '',
  html = '',
  parent?: HTMLElement,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  parent?.appendChild(e);
  return e;
}

/** Botón que responde al primer toque (sin el retardo de click en iOS). */
export function button(cls: string, html: string, onPress: () => void, parent?: HTMLElement, label?: string): HTMLButtonElement {
  const b = el('button', cls, html, parent);
  b.type = 'button';
  if (label) b.setAttribute('aria-label', label);
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!b.disabled) onPress();
  });
  return b;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export function fmt(n: number): string {
  return Math.round(n).toLocaleString('es-ES');
}

export function pct(v: number, digits = 0): string {
  return `${(v * 100).toFixed(digits)} %`;
}
