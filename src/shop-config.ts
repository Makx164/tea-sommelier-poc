/**
 * Zentrale Shop-, Preis- und Versandkonfiguration für die Daily Line.
 *
 * Solange `priceCents` auf `null` steht, läuft die Seite ruhig im Vorschaumodus
 * ohne sichtbare Preise. Sobald echte Cent-Preise (z. B. 1490 für 14,90 €)
 * eingetragen und die Stripe-Umgebungsvariablen in Vercel gesetzt sind,
 * zeigen Produktseiten & Warenkorb die Preise automatisch an und `POST /api/checkout`
 * erstellt echte Stripe Checkout Sessions.
 */
export type ShopMode = 'preview' | 'stripe';

export const SHOP_CURRENCY = 'eur' as const;

export const PRICE_LABEL = 'Preis folgt';

export const CART_STORAGE_KEY = 'teelotse-warenkorb';

export type ShippingConfig = {
  readonly allowedCountries: readonly ['DE'];
  /** Standardversandkosten in Cent (z. B. 490 = 4,90 €). */
  readonly standardCents: number;
  /** Schwellenwert in Cent für kostenlosen Versand (null deaktiviert Gratisversand). */
  readonly freeShippingThresholdCents: number | null;
  readonly standardLabel: string;
  readonly freeLabel: string;
  readonly deliveryMinBusinessDays: number;
  readonly deliveryMaxBusinessDays: number;
};

export const SHOP_SHIPPING: ShippingConfig = {
  allowedCountries: ['DE'],
  standardCents: 490,
  freeShippingThresholdCents: 4500,
  standardLabel: 'Standardversand (Deutschland)',
  freeLabel: 'Kostenloser Versand (Deutschland)',
  deliveryMinBusinessDays: 2,
  deliveryMaxBusinessDays: 4,
};

export type ProductId =
  | 'first-light'
  | 'midday-pause'
  | 'slow-down'
  | 'daily-line-set'
  | 'daily-line-set-sieb';

export type ShopProduct = {
  readonly id: ProductId;
  readonly name: string;
  readonly subtitle: string;
  readonly kind: 'sorte' | 'set';
  readonly path: string;
  readonly image: string;
  /** Preis in Euro-Cent (z. B. 1490 = 14,90 €). `null` hält den Vorschaumodus aktiv. */
  readonly priceCents: number | null;
  readonly priceLabel: string;
};

export const SHOP_PRODUCTS: readonly ShopProduct[] = [
  {
    id: 'first-light',
    name: 'First Light',
    subtitle: '100 g · Morgens · Grüntee-Kräuter-Mischung',
    kind: 'sorte',
    path: '/tee/first-light',
    image: '/bilder/daily-line/first-light-1280.webp',
    priceCents: null,
    priceLabel: PRICE_LABEL,
  },
  {
    id: 'midday-pause',
    name: 'Midday Pause',
    subtitle: '100 g · Mittags · Koffeinfreie Kräutermischung',
    kind: 'sorte',
    path: '/tee/midday-pause',
    image: '/bilder/daily-line/midday-pause-1280.webp',
    priceCents: null,
    priceLabel: PRICE_LABEL,
  },
  {
    id: 'slow-down',
    name: 'Slow Down',
    subtitle: '100 g · Abends · Koffeinfreie Kräutermischung',
    kind: 'sorte',
    path: '/tee/slow-down',
    image: '/bilder/daily-line/slow-down-1280.webp',
    priceCents: null,
    priceLabel: PRICE_LABEL,
  },
  {
    id: 'daily-line-set',
    name: 'Daily Line 3er-Set',
    subtitle: '3 × 100 g · First Light, Midday Pause & Slow Down',
    kind: 'set',
    path: '/#daily-sorten',
    image: '/bilder/daily-line/first-light-1280.webp',
    priceCents: null,
    priceLabel: PRICE_LABEL,
  },
  {
    id: 'daily-line-set-sieb',
    name: 'Daily Line 3er-Set mit Teesieb',
    subtitle: '3 × 100 g + Edelstahl-Teesieb',
    kind: 'set',
    path: '/#daily-sorten',
    image: '/bilder/daily-line/midday-pause-1280.webp',
    priceCents: null,
    priceLabel: PRICE_LABEL,
  },
];

const EUR_FORMATTER = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
});

export function isValidPriceCents(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

export function formatPriceCents(priceCents: number | null | undefined): string | null {
  if (typeof priceCents !== 'number' || !Number.isInteger(priceCents) || priceCents < 0) return null;
  return EUR_FORMATTER.format(priceCents / 100);
}

export function hasActivePrices(products: readonly ShopProduct[] = SHOP_PRODUCTS): boolean {
  const blends = products.filter((product) => product.kind === 'sorte');
  return blends.length > 0 && blends.every((product) => isValidPriceCents(product.priceCents));
}

export const shopMode: ShopMode = hasActivePrices() ? 'stripe' : 'preview';

export function productById(
  id: string,
  products: readonly ShopProduct[] = SHOP_PRODUCTS,
): ShopProduct | undefined {
  return products.find((product) => product.id === id);
}

export function isProductId(id: string): id is ProductId {
  return SHOP_PRODUCTS.some((product) => product.id === id);
}

export function calculateShippingCents(
  subtotalCents: number,
  shipping: ShippingConfig = SHOP_SHIPPING,
): number {
  if (subtotalCents <= 0) return 0;
  if (
    shipping.freeShippingThresholdCents !== null &&
    subtotalCents >= shipping.freeShippingThresholdCents
  ) {
    return 0;
  }
  return shipping.standardCents;
}

export type CartTotals = {
  priced: boolean;
  subtotalCents: number | null;
  shippingCents: number | null;
  totalCents: number | null;
  freeShippingRemainingCents: number | null;
};

export function calculateCartTotals(
  items: readonly { id: ProductId; qty: number }[],
  products: readonly ShopProduct[] = SHOP_PRODUCTS,
  shipping: ShippingConfig = SHOP_SHIPPING,
): CartTotals {
  if (items.length === 0) {
    return {
      priced: false,
      subtotalCents: null,
      shippingCents: null,
      totalCents: null,
      freeShippingRemainingCents: null,
    };
  }
  let subtotal = 0;
  for (const item of items) {
    const product = productById(item.id, products);
    if (!product || !isValidPriceCents(product.priceCents)) {
      return {
        priced: false,
        subtotalCents: null,
        shippingCents: null,
        totalCents: null,
        freeShippingRemainingCents: null,
      };
    }
    subtotal += product.priceCents * item.qty;
  }
  const shippingCents = calculateShippingCents(subtotal, shipping);
  const freeShippingRemainingCents =
    shipping.freeShippingThresholdCents !== null && subtotal < shipping.freeShippingThresholdCents
      ? shipping.freeShippingThresholdCents - subtotal
      : 0;
  return {
    priced: true,
    subtotalCents: subtotal,
    shippingCents,
    totalCents: subtotal + shippingCents,
    freeShippingRemainingCents,
  };
}
