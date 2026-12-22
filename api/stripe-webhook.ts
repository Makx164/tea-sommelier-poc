import { handleWebhook } from '../src/stripe-backend';

/** Rückwärtskompatibler Alias für `/api/webhook`. */
export async function POST(request: Request): Promise<Response> {
  try {
    return await handleWebhook(request);
  } catch (error) {
    console.error('[api/stripe-webhook] Unerwarteter Fehler:', error);
    return Response.json({ error: 'Webhook-Verarbeitung fehlgeschlagen.' }, { status: 500 });
  }
}
