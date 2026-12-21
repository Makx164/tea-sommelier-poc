import { shopMode } from './shop-config';

const PREVIEW_TARGET = '/danke?demo=1';

export async function handleCheckout(request: Request): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'POST') {
    return new Response('Methode nicht erlaubt.', { status: 405, headers: { Allow: 'GET, POST' } });
  }

  if (shopMode === 'preview') {
    return Response.redirect(new URL(PREVIEW_TARGET, request.url), 303);
  }

  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) {
    return new Response('Stripe ist vorbereitet, der Schlüssel fehlt noch.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const origin = new URL(request.url).origin;
  const body = new URLSearchParams({
    mode: 'payment',
    success_url: `${origin}/danke`,
    cancel_url: `${origin}/warenkorb`,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'eur',
    'line_items[0][price_data][product_data][name]': 'Daily Line',
    'line_items[0][price_data][unit_amount]': '0',
  });

  const stripe = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  if (!stripe.ok) {
    return new Response('Die Checkout-Sitzung konnte nicht angelegt werden.', {
      status: 502,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const session = (await stripe.json()) as { url?: string };
  if (!session.url) {
    return new Response('Die Checkout-Sitzung enthält keine Weiterleitung.', {
      status: 502,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  return Response.redirect(session.url, 303);
}

export function handleStripeWebhook(request: Request): Response {
  if (shopMode === 'preview') {
    return new Response('Webhook im Vorschaumodus deaktiviert.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  if (request.method !== 'POST') {
    return new Response('Methode nicht erlaubt.', { status: 405, headers: { Allow: 'POST' } });
  }
  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    return new Response('Webhook vorbereitet, das Geheimnis fehlt noch.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  return new Response('Bestätigung angenommen.', {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
