import { initCartUi } from './cart-ui';
import { initReveal } from './reveal';
import { initWebMcp } from './webmcp';

if (typeof window !== 'undefined') {
  const cleanPath = window.location.pathname.replace(/\/+$/, '');
  if (cleanPath === '/entdecken' || cleanPath === '/entdecken.html') {
    window.location.replace('/finden');
  } else if (
    cleanPath === '/blog/cold-brew-flasche' ||
    cleanPath === '/blog/cold-brew-flasche.html' ||
    cleanPath === '/blog/matcha-starterset' ||
    cleanPath === '/blog/matcha-starterset.html'
  ) {
    window.location.replace('/blog');
  }
}

/** Kopfzeile bleibt stehen und wird nach dem Scrollen kompakter. */
export function initHeader(): void {
  const head = document.querySelector<HTMLElement>('.site-head');
  if (!head) return;
  const onScroll = (): void => {
    head.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

function initBackToTop(): void {
  const existing = document.querySelector<HTMLButtonElement>('.back-to-top');
  const button = existing ?? document.createElement('button');
  if (!existing) {
    button.type = 'button';
    button.className = 'back-to-top';
    button.setAttribute('aria-label', 'Nach oben scrollen');
    button.innerHTML =
      '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 13V3.5M3.8 7.2 8 3l4.2 4.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    document.body.append(button);
  }
  const sync = (): void => {
    const visible = window.scrollY > 360;
    button.classList.toggle('is-visible', visible);
    button.tabIndex = visible ? 0 : -1;
    button.setAttribute('aria-hidden', visible ? 'false' : 'true');
  };
  button.addEventListener('click', () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
  sync();
  window.addEventListener('scroll', sync, { passive: true });
}

initHeader();
initCartUi();
initWebMcp();
initReveal();
initBackToTop();
