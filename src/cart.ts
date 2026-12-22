import { CART_STORAGE_KEY, isProductId, productById, type ProductId } from './shop-config';

export type CartLine = { id: ProductId; qty: number };

const MAX_QTY = 99;

function clampQty(qty: number): number {
  if (!Number.isFinite(qty)) return 1;
  return Math.min(MAX_QTY, Math.max(1, Math.floor(qty)));
}

export function readCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const totals = new Map<ProductId, number>();
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const id = 'id' in item ? String(item.id) : '';
      const qty = 'qty' in item ? Number(item.qty) : 0;
      if (!isProductId(id) || !Number.isFinite(qty) || qty < 1) continue;
      const next = Math.min(MAX_QTY, (totals.get(id) ?? 0) + Math.floor(qty));
      totals.set(id, next);
    }
    return [...totals.entries()].map(([id, qty]) => ({ id, qty }));
  } catch {
    return [];
  }
}

export function writeCart(lines: readonly CartLine[]): void {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
  } catch {
    /* Privater Modus kann den Speicher sperren. Die Seite bleibt nutzbar. */
  }
}

export function clearCart(): void {
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    /* Privater Modus kann den Speicher sperren. Die Seite bleibt nutzbar. */
  }
}

export function cartCount(lines: readonly CartLine[] = readCart()): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

export function addToCart(id: ProductId, qty = 1): CartLine[] {
  const amount = clampQty(qty);
  const lines = readCart();
  const existing = lines.find((line) => line.id === id);
  if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + amount);
  else lines.push({ id, qty: amount });
  writeCart(lines);
  return lines;
}

export function setCartQty(id: ProductId, qty: number): CartLine[] {
  const bounded = Number.isFinite(qty) ? Math.min(MAX_QTY, Math.floor(qty)) : 0;
  const next = readCart()
    .map((line) => (line.id === id ? { id, qty: bounded } : line))
    .filter((line) => line.qty > 0);
  writeCart(next);
  return next;
}

const THUMBS: Record<ProductId, string> = {
  'first-light': '/bilder/daily-line/first-light-640.webp',
  'midday-pause': '/bilder/daily-line/midday-pause-640.webp',
  'slow-down': '/bilder/daily-line/slow-down-640.webp',
  'daily-line-set': '/bilder/daily-line/first-light-640.webp',
  'daily-line-set-sieb': '/bilder/daily-line/midday-pause-640.webp',
};

export function namedCart(
  lines: readonly CartLine[] = readCart(),
): {
  id: ProductId;
  name: string;
  path: string;
  qty: number;
  priceCents: number | null;
  priceLabel: string;
  thumb: string;
}[] {
  return lines.flatMap((line) => {
    const product = productById(line.id);
    if (!product) return [];
    return [
      {
        id: line.id,
        name: product.name,
        path: product.path,
        qty: line.qty,
        priceCents: product.priceCents,
        priceLabel: product.priceLabel,
        thumb: THUMBS[line.id],
      },
    ];
  });
}
