import { addToCart, cartCount, clearCart, namedCart, readCart, setCartQty } from './cart';
import { isProductId, productById, shopMode, type ProductId } from './shop-config';

const buttonTimers = new WeakMap<HTMLButtonElement, number>();
let repaintCartPage: (() => void) | null = null;

export function initCartUi(): void {
  renderCartCount();
  bindAddButtons();
  renderCartPage();
  renderThanksPage();
  window.addEventListener('storage', () => {
    renderCartCount();
    repaintCartPage?.();
  });
}

function renderCartCount(bump = false): void {
  const count = cartCount();
  for (const node of document.querySelectorAll<HTMLElement>('[data-cart-count]')) {
    node.textContent = String(count);
    if (bump) {
      node.classList.remove('is-bumped');
      void node.offsetWidth;
      node.classList.add('is-bumped');
    }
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
    renderCartCount(true);
    const label = button.dataset.label ?? (button.textContent?.trim() || 'In den Warenkorb');
    button.dataset.label = label;
    button.dataset.added = 'true';
    button.textContent = 'Im Warenkorb';
    const previousTimer = buttonTimers.get(button);
    if (previousTimer !== undefined) window.clearTimeout(previousTimer);
    buttonTimers.set(
      button,
      window.setTimeout(() => {
        button.textContent = label;
        delete button.dataset.added;
        buttonTimers.delete(button);
      }, 1500),
    );
    const actions = button.closest('.daily-cart-actions');
    const goCart = actions?.querySelector<HTMLAnchorElement>('[data-go-cart]');
    if (goCart) goCart.hidden = false;
    const status = actions?.querySelector<HTMLElement>('[data-cart-status]');
    if (status) {
      const name = productById(id)?.name ?? 'Artikel';
      status.textContent = `${name} wurde in den Warenkorb gelegt.`;
    }
  });
}

type FocusHint = { id: ProductId; control: 'minus' | 'plus' } | { fallbackIndex: number };

function renderCartPage(): void {
  const root = document.querySelector<HTMLElement>('[data-cart-page]');
  if (!root) return;
  const list = root.querySelector<HTMLElement>('[data-cart-list]');
  const empty = root.querySelector<HTMLElement>('[data-cart-empty]');
  const footer = root.querySelector<HTMLElement>('[data-cart-footer]');
  const itemsField = root.querySelector<HTMLInputElement>('[data-cart-items]');
  const sum = root.querySelector<HTMLElement>('[data-cart-sum]');
  const title = root.querySelector<HTMLElement>('#cart-title');
  if (!list || !empty || !footer || !itemsField || !sum) return;

  const paint = (focus?: FocusHint): void => {
    const lines = namedCart();
    const count = lines.reduce((total, line) => total + line.qty, 0);
    list.replaceChildren();
    empty.hidden = lines.length > 0;
    footer.hidden = lines.length === 0;
    sum.textContent = count === 1 ? '1 Artikel' : `${count} Artikel`;
    itemsField.value = JSON.stringify(readCart());

    lines.forEach((line, index) => {
      const item = document.createElement('li');
      item.className = 'cart-line';
      item.dataset.cartItem = line.id;

      const mediaLink = document.createElement('a');
      mediaLink.className = 'cart-thumb-link';
      mediaLink.href = line.path;
      mediaLink.tabIndex = -1;
      mediaLink.setAttribute('aria-hidden', 'true');
      const img = document.createElement('img');
      img.className = 'cart-thumb';
      img.src = line.thumb;
      img.alt = '';
      img.width = 88;
      img.height = 88;
      mediaLink.append(img);

      const copy = document.createElement('div');
      copy.className = 'cart-copy';
      const nameLink = document.createElement('a');
      nameLink.className = 'cart-name-link';
      nameLink.href = line.path;
      nameLink.textContent = line.name;
      copy.append(nameLink);

      const controls = document.createElement('div');
      controls.className = 'cart-controls';

      const stepper = document.createElement('div');
      stepper.className = 'cart-stepper';

      const minus = document.createElement('button');
      minus.type = 'button';
      minus.className = 'cart-step';
      minus.dataset.control = 'minus';
      minus.setAttribute('aria-label', `${line.name} weniger`);
      minus.textContent = '−';
      minus.addEventListener('click', () => {
        const nextQty = line.qty - 1;
        setCartQty(line.id, nextQty);
        renderCartCount();
        paint(nextQty > 0 ? { id: line.id, control: 'minus' } : { fallbackIndex: index });
      });

      const value = document.createElement('span');
      value.className = 'cart-qty-value';
      value.setAttribute('aria-label', `Menge: ${line.qty}`);
      value.textContent = String(line.qty);

      const plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'cart-step';
      plus.dataset.control = 'plus';
      plus.setAttribute('aria-label', `${line.name} mehr`);
      plus.textContent = '+';
      plus.disabled = line.qty >= 99;
      plus.addEventListener('click', () => {
        setCartQty(line.id, line.qty + 1);
        renderCartCount();
        paint({ id: line.id, control: 'plus' });
      });

      stepper.append(minus, value, plus);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'cart-remove';
      remove.textContent = 'Entfernen';
      remove.setAttribute('aria-label', `${line.name} entfernen`);
      remove.addEventListener('click', () => {
        setCartQty(line.id, 0);
        renderCartCount();
        paint({ fallbackIndex: index });
      });

      controls.append(stepper, remove);
      item.append(mediaLink, copy, controls);
      list.append(item);
    });

    if (focus) {
      if ('id' in focus) {
        const selector = `[data-cart-item="${CSS.escape(focus.id)}"] [data-control="${focus.control}"]`;
        list.querySelector<HTMLButtonElement>(selector)?.focus();
      } else {
        const remaining = [...list.querySelectorAll<HTMLElement>('[data-cart-item]')];
        const nextRow = remaining[Math.min(focus.fallbackIndex, remaining.length - 1)];
        const target = nextRow?.querySelector<HTMLButtonElement>('.cart-remove') ?? title;
        if (target) {
          if (target === title && !target.hasAttribute('tabindex')) target.tabIndex = -1;
          target.focus();
        }
      }
    }
  };

  repaintCartPage = () => paint();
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
    clearCart();
    renderCartCount();
  }
}
