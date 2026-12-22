import { handleCheckout } from '../src/stripe-backend';

export async function POST(request: Request): Promise<Response> {
  try {
    return await handleCheckout(request);
  } catch (error) {
    console.error('[api/checkout] Unerwarteter Fehler:', error);
    return Response.json(
      { error: 'Die Kasse konnte gerade nicht geöffnet werden.' },
      { status: 500 },
    );
  }
}
