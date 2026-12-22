import { addToCart, cartCount, clearCart, namedCart, readCart, setCartQty } from './cart';
import {
  calculateCartTotals,
  formatPriceCents,
  isProductId,
  productById,
  shopMode,
  type ProductId,
} from './shop-config';
import type { PublicOrderStatus } from './stripe-backend';

const SESSION_ID_PATTERN = /^cs_(?:test|live)_[A-Za-z0-9]+$/;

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

function isSafeRedirectUrl(url: string): boolean {
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function appendTotalRow(
  container: HTMLElement,
  label: string,
  value: string,
  emphasis = false,
): void {
  const row = document.createElement('div');
  row.className = emphasis ? 'cart-total-row is-total' : 'cart-total-row';
  const left = document.createElement('span');
  left.textContent = label;
  const right = document.createElement('span');
  right.textContent = value;
  row.append(left, right);
  container.append(row);
}

function renderCartPage(): void {
  const root = document.querySelector<HTMLElement>('[data-cart-page]');
  if (!root) return;
  const list = root.querySelector<HTMLElement>('[data-cart-list]');
  const empty = root.querySelector<HTMLElement>('[data-cart-empty]');
  const footer = root.querySelector<HTMLElement>('[data-cart-footer]');
  const itemsField = root.querySelector<HTMLInputElement>('[data-cart-items]');
  const sum = root.querySelector<HTMLElement>('[data-cart-sum]');
  const totalsBox = root.querySelector<HTMLElement>('[data-cart-totals]');
  const errorBox = root.querySelector<HTMLElement>('[data-cart-error]');
  const form = root.querySelector<HTMLFormElement>('[data-cart-checkout]');
  const submitButton = form?.querySelector<HTMLButtonElement>('button[type="submit"]') ?? null;
  const title = root.querySelector<HTMLElement>('#cart-title');
  if (!list || !empty || !footer || !itemsField || !sum) return;

  const setError = (message: string | null): void => {
    if (!errorBox) return;
    if (!message) {
      errorBox.textContent = '';
      errorBox.hidden = true;
      return;
    }
    errorBox.textContent = message;
    errorBox.hidden = false;
  };

  const paint = (focus?: FocusHint): void => {
    const rawLines = readCart();
    const lines = namedCart(rawLines);
    const count = lines.reduce((total, line) => total + line.qty, 0);
    const totals = calculateCartTotals(rawLines);

    list.replaceChildren();
    empty.hidden = lines.length > 0;
    footer.hidden = lines.length === 0;
    sum.textContent = count === 1 ? '1 Artikel' : `${count} Artikel`;
    itemsField.value = JSON.stringify(rawLines);

    if (totalsBox) {
      totalsBox.replaceChildren();
      if (totals.priced && totals.subtotalCents !== null && totals.shippingCents !== null && totals.totalCents !== null) {
        const subText = formatPriceCents(totals.subtotalCents);
        const shipText = totals.shippingCents === 0 ? 'Kostenlos' : formatPriceCents(totals.shippingCents);
        const totalText = formatPriceCents(totals.totalCents);
        if (subText) appendTotalRow(totalsBox, 'Zwischensumme', subText);
        if (shipText) appendTotalRow(totalsBox, 'Versand (DE)', shipText);
        if (totalText) appendTotalRow(totalsBox, 'Gesamt', totalText, true);
        if (totals.freeShippingRemainingCents && totals.freeShippingRemainingCents > 0) {
          const remaining = formatPriceCents(totals.freeShippingRemainingCents);
          if (remaining) {
            const hint = document.createElement('p');
            hint.className = 'cart-total-hint';
            hint.textContent = `Noch ${remaining} bis zum kostenlosen Versand innerhalb Deutschlands.`;
            totalsBox.append(hint);
          }
        }
        totalsBox.hidden = false;
      } else {
        totalsBox.hidden = true;
      }
    }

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

      if (line.priceCents !== null) {
        const linePriceText = formatPriceCents(line.priceCents * line.qty);
        const unitPriceText = formatPriceCents(line.priceCents);
        if (linePriceText) {
          const priceNode = document.createElement('span');
          priceNode.className = 'cart-line-price';
          priceNode.textContent =
            line.qty > 1 && unitPriceText ? `${linePriceText} (${unitPriceText} / Stück)` : linePriceText;
          copy.append(priceNode);
        }
      }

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
        setError(null);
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
        setError(null);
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
        setError(null);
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

  if (form && submitButton) {
    const idleLabel = submitButton.textContent?.trim() || 'Zur Kasse';
    let inFlight = false;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (inFlight) return;
      const items = readCart();
      if (items.length === 0) return;

      inFlight = true;
      setError(null);
      submitButton.disabled = true;
      submitButton.setAttribute('aria-busy', 'true');
      submitButton.textContent = 'Weiterleitung …';

      const resetButton = (): void => {
        inFlight = false;
        submitButton.disabled = false;
        submitButton.removeAttribute('aria-busy');
        submitButton.textContent = idleLabel;
      };

      void (async () => {
        try {
          const response = await fetch('/api/checkout', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({ items }),
          });

          if (!response.ok) {
            if (shopMode === 'preview' && (response.status === 404 || response.status === 405)) {
              window.location.assign('/danke?demo=1');
              return;
            }
            let message = 'Die Kasse konnte gerade nicht geöffnet werden. Bitte versuche es gleich noch einmal.';
            try {
              const payload = (await response.json()) as { error?: unknown };
              if (typeof payload.error === 'string' && payload.error.trim()) {
                message = payload.error.trim();
              }
            } catch {
              /* Standardmeldung bleibt stehen */
            }
            resetButton();
            setError(message);
            return;
          }

          const payload = (await response.json()) as { mode?: string; url?: unknown };
          if (typeof payload.url === 'string' && isSafeRedirectUrl(payload.url)) {
            window.location.assign(payload.url);
            return;
          }

          resetButton();
          setError('Die Kasse konnte gerade nicht geöffnet werden. Bitte versuche es gleich noch einmal.');
        } catch {
          if (shopMode === 'preview') {
            window.location.assign('/danke?demo=1');
            return;
          }
          resetButton();
          setError('Keine Verbindung zur Kasse. Bitte prüfe deine Internetverbindung und versuche es erneut.');
        }
      })();
    });
  }

  repaintCartPage = () => paint();
  paint();
}

function renderOrderSummary(container: HTMLElement, order: PublicOrderStatus): void {
  container.replaceChildren();

  const refRow = document.createElement('p');
  refRow.className = 'thanks-order-ref';
  refRow.textContent = `Bestellnummer ${order.orderRef}`;
  container.append(refRow);

  if (order.items.length > 0) {
    const list = document.createElement('ul');
    list.className = 'thanks-order-list';
    for (const item of order.items) {
      const li = document.createElement('li');
      const left = document.createElement('span');
      left.textContent = `${item.quantity} × ${item.name}`;
      const right = document.createElement('span');
      right.textContent = formatPriceCents(item.amountTotalCents) ?? '';
      li.append(left, right);
      list.append(li);
    }
    container.append(list);
  }

  const summary = document.createElement('div');
  summary.className = 'thanks-order-totals';
  const shipLabel =
    order.amountShippingCents === 0 ? 'Kostenlos' : (formatPriceCents(order.amountShippingCents) ?? '');
  if (shipLabel) appendTotalRow(summary, 'Versand (DE)', shipLabel);
  const totalLabel = formatPriceCents(order.amountTotalCents);
  if (totalLabel) appendTotalRow(summary, 'Gesamt', totalLabel, true);
  container.append(summary);

  container.hidden = false;
}

function renderThanksPage(): void {
  const demo = document.querySelector<HTMLElement>('[data-demo-thanks]');
  const plain = document.querySelector<HTMLElement>('[data-plain-thanks]');
  if (!demo || !plain) return;

  const params = new URLSearchParams(window.location.search);
  const isDemo = params.get('demo') === '1';
  const sessionId = params.get('session_id')?.trim() ?? '';

  demo.hidden = !isDemo;
  plain.hidden = isDemo;

  if (isDemo && shopMode === 'preview') {
    clearCart();
    renderCartCount();
    return;
  }

  if (!SESSION_ID_PATTERN.test(sessionId)) return;

  const lead = document.querySelector<HTMLElement>('[data-thanks-lead]');
  const orderBox = document.querySelector<HTMLElement>('[data-order-summary]');

  void (async () => {
    try {
      const response = await fetch(`/api/order-status?session_id=${encodeURIComponent(sessionId)}`, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) return;
      const order = (await response.json()) as PublicOrderStatus;
      if (order.status === 'paid' || order.status === 'pending') {
        clearCart();
        renderCartCount();
        if (lead) {
          const greeting = order.firstName ? `Vielen Dank, ${order.firstName}.` : 'Vielen Dank.';
          lead.textContent =
            order.status === 'paid'
              ? `${greeting} Deine Bestellung ist eingegangen.`
              : `${greeting} Deine Bestellung ist eingegangen – die Zahlungsbestätigung folgt in Kürze.`;
        }
        if (orderBox) renderOrderSummary(orderBox, order);
      } else if (lead) {
        lead.textContent = 'Deine Zahlung wurde noch nicht abgeschlossen. Dein Warenkorb bleibt für dich gespeichert.';
      }
    } catch {
      /* Ruhige Standard-Bestätigung bleibt stehen */
    }
  })();
}
