import { CART_STORAGE_KEY, isProductId, productById, type ProductId } from './shop-config';

export type CartLine = { id: ProductId; qty: number };

export function readCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const lines: CartLine[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const id = 'id' in item ? String(item.id) : '';
      const qty = 'qty' in item ? Number(item.qty) : 0;
      if (!isProductId(id) || !Number.isFinite(qty) || qty < 1) continue;
      lines.push({ id, qty: Math.min(99, Math.floor(qty)) });
    }
    return lines;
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

export function cartCount(lines: readonly CartLine[] = readCart()): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

export function addToCart(id: ProductId, qty = 1): CartLine[] {
  const lines = readCart();
  const existing = lines.find((line) => line.id === id);
  if (existing) existing.qty = Math.min(99, existing.qty + qty);
  else lines.push({ id, qty });
  writeCart(lines);
  return lines;
}

export function setCartQty(id: ProductId, qty: number): CartLine[] {
  const next = readCart()
    .map((line) => (line.id === id ? { id, qty: Math.floor(qty) } : line))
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
): { id: ProductId; name: string; qty: number; priceLabel: string; thumb: string }[] {
  return lines.flatMap((line) => {
    const product = productById(line.id);
    if (!product) return [];
    return [{ id: line.id, name: product.name, qty: line.qty, priceLabel: product.priceLabel, thumb: THUMBS[line.id] }];
  });
}
