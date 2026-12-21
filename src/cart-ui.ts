import { addToCart, cartCount, namedCart, readCart, setCartQty } from './cart';
import { isProductId, shopMode } from './shop-config';

export function initCartUi(): void {
  renderCartCount();
  bindAddButtons();
  renderCartPage();
  renderThanksPage();
  window.addEventListener('storage', renderCartCount);
}

function renderCartCount(): void {
  const count = cartCount();
  for (const node of document.querySelectorAll<HTMLElement>('[data-cart-count]')) {
    node.textContent = String(count);
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-cart-link]')) {
    link.setAttribute('aria-label', count === 1 ? 'Warenkorb, 1 Artikel' : `Warenkorb, ${count} Artikel`);
  }
}

function bindAddButtons(): void {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const button = target.closest<HTMLButtonElement>('[data-add-cart]');
    if (!button) return;
    const id = button.dataset.addCart ?? '';
    if (!isProductId(id)) return;
    addToCart(id);
    renderCartCount();
    button.dataset.added = 'true';
    const previous = button.textContent;
    button.textContent = 'Im Warenkorb';
    window.setTimeout(() => {
      button.textContent = previous;
      delete button.dataset.added;
    }, 1400);
  });
}

function renderCartPage(): void {
  const root = document.querySelector<HTMLElement>('[data-cart-page]');
  if (!root) return;
  const list = root.querySelector<HTMLElement>('[data-cart-list]');
  const empty = root.querySelector<HTMLElement>('[data-cart-empty]');
  const checkout = root.querySelector<HTMLFormElement>('[data-cart-checkout]');
  const itemsField = root.querySelector<HTMLInputElement>('[data-cart-items]');
  if (!list || !empty || !checkout || !itemsField) return;

  const paint = (): void => {
    const lines = namedCart();
    list.replaceChildren();
    empty.hidden = lines.length > 0;
    checkout.hidden = lines.length === 0;
    itemsField.value = JSON.stringify(readCart());
    for (const line of lines) {
      const item = document.createElement('li');
      item.className = 'cart-line';
      item.innerHTML = `<div><strong>${escapeHtml(line.name)}</strong><p>${escapeHtml(line.priceLabel)}</p></div>`;
      const qty = document.createElement('label');
      qty.className = 'cart-qty';
      qty.innerHTML = `<span>Menge</span>`;
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.max = '99';
      input.value = String(line.qty);
      input.addEventListener('change', () => {
        setCartQty(line.id, Number(input.value));
        renderCartCount();
        paint();
      });
      qty.append(input);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'daily-link';
      remove.textContent = 'Entfernen';
      remove.addEventListener('click', () => {
        setCartQty(line.id, 0);
        renderCartCount();
        paint();
      });
      item.append(qty, remove);
      list.append(item);
    }
  };

  paint();
}

function renderThanksPage(): void {
  const demo = document.querySelector<HTMLElement>('[data-demo-thanks]');
  const plain = document.querySelector<HTMLElement>('[data-plain-thanks]');
  if (!demo || !plain) return;
  const isDemo = new URLSearchParams(window.location.search).get('demo') === '1';
  demo.hidden = !isDemo;
  plain.hidden = isDemo;
  if (isDemo && shopMode === 'preview') {
    try {
      localStorage.removeItem('teelotse-warenkorb');
    } catch {
      /* Speicher kann gesperrt sein. */
    }
    renderCartCount();
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
