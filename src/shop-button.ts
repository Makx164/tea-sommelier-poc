function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

const ARROW = `<svg class="shop-btn-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 12L12 4M6 4h6v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Prominenter Kauf-Button. Das Ziel bleibt die interne /go/-Weiterleitung. */
export function shopButtonHtml(href: string, name: string): string {
  const label = `Bei Amazon ansehen: ${name}`;
  return `<div class="tea-buy"><a class="shop-btn" href="${escapeHtml(href)}" target="_blank" rel="sponsored noopener" aria-describedby="affiliate-hinweis" aria-label="${escapeHtml(label)}">Bei Amazon ansehen${ARROW}</a><span class="shop-note">Partnerlink</span></div>`;
}
