import { handleWebhook } from '../src/stripe-backend';

export async function POST(request: Request): Promise<Response> {
  try {
    return await handleWebhook(request);
  } catch (error) {
    console.error('[api/webhook] Unerwarteter Fehler:', error);
    return Response.json({ error: 'Webhook-Verarbeitung fehlgeschlagen.' }, { status: 500 });
  }
}
