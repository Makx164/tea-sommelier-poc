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
      item.innerHTML = `<img class="cart-thumb" src="${escapeHtml(line.thumb)}" alt="" width="72" height="72"><div class="cart-copy"><strong>${escapeHtml(line.name)}</strong><p>${escapeHtml(line.priceLabel)}</p></div>`;
      const stepper = document.createElement('div');
      stepper.className = 'cart-stepper';
      const minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'cart-step';
      minus.setAttribute('aria-label', `${line.name} weniger`);
      minus.textContent = '−';
      minus.addEventListener('click', () => {
        setCartQty(line.id, line.qty - 1);
        renderCartCount();
        paint();
      });
      const value = document.createElement('span');
      value.className = 'cart-qty-value';
      value.textContent = String(line.qty);
      const plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'cart-step';
      plus.setAttribute('aria-label', `${line.name} mehr`);
      plus.textContent = '+';
      plus.addEventListener('click', () => {
        setCartQty(line.id, line.qty + 1);
        renderCartCount();
        paint();
      });
      stepper.append(minus, value, plus);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'cart-remove';
      remove.textContent = 'Entfernen';
      remove.addEventListener('click', () => {
        setCartQty(line.id, 0);
        renderCartCount();
        paint();
      });
      item.append(stepper, remove);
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
