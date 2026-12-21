/** Shop-Vorschau für die Daily Line. Standard ist der Vorschaumodus ohne Zahlung. */
export type ShopMode = 'preview' | 'stripe';

export const shopMode: ShopMode = 'preview';

export const PRICE_LABEL = 'Preis folgt';

export const CART_STORAGE_KEY = 'teelotse-warenkorb';

export type ProductId =
  | 'first-light'
  | 'midday-pause'
  | 'slow-down'
  | 'daily-line-set'
  | 'daily-line-set-sieb';

export type ShopProduct = {
  id: ProductId;
  name: string;
  kind: 'sorte' | 'set';
  path: string;
  priceLabel: string;
};

export const SHOP_PRODUCTS: readonly ShopProduct[] = [
  { id: 'first-light', name: 'First Light', kind: 'sorte', path: '/tee/first-light', priceLabel: PRICE_LABEL },
  { id: 'midday-pause', name: 'Midday Pause', kind: 'sorte', path: '/tee/midday-pause', priceLabel: PRICE_LABEL },
  { id: 'slow-down', name: 'Slow Down', kind: 'sorte', path: '/tee/slow-down', priceLabel: PRICE_LABEL },
  { id: 'daily-line-set', name: 'Daily Line 3er-Set', kind: 'set', path: '/#daily-set', priceLabel: PRICE_LABEL },
  {
    id: 'daily-line-set-sieb',
    name: 'Daily Line 3er-Set mit Teesieb',
    kind: 'set',
    path: '/#daily-set',
    priceLabel: PRICE_LABEL,
  },
];

export function productById(id: string): ShopProduct | undefined {
  return SHOP_PRODUCTS.find((product) => product.id === id);
}

export function isProductId(id: string): id is ProductId {
  return SHOP_PRODUCTS.some((product) => product.id === id);
}
