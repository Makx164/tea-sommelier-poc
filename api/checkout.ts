import { handleCheckout } from '../src/checkout-handler';

export const config = { runtime: 'edge' };

export default function handler(request: Request): Promise<Response> {
  return handleCheckout(request);
}
