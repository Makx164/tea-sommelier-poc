import { handleStripeWebhook } from '../src/checkout-handler';

export const config = { runtime: 'edge' };

export default function handler(request: Request): Response {
  return handleStripeWebhook(request);
}
