import { handleOrderStatus } from '../src/stripe-backend';

export async function GET(request: Request): Promise<Response> {
  try {
    return await handleOrderStatus(request);
  } catch (error) {
    console.error('[api/order-status] Unerwarteter Fehler:', error);
    return Response.json(
      { error: 'Bestellstatus konnte nicht geladen werden.' },
      { status: 500 },
    );
  }
}
