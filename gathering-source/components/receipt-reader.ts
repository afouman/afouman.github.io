// Sends a receipt photo to the Nights server, which has Gemini itemize it, and
// returns the items ready to review and split. The server logic lives in
// domain-worker/receipt-reading.js.

const RECEIPT_API_URL = 'https://gaemaj.tech/api/receipts/read';

export type ReadReceipt = {
  title: string;
  items: { name: string; amountCents: number }[];
  taxCents: number;
  feesCents: number;
  tipCents: number;
  receiptTotalCents: number | null;
  splitTotalCents: number;
  isReturn: boolean;
  warnings: string[];
  notes: string[];
};

export async function readReceiptPhoto(eventId: string, image: string): Promise<ReadReceipt> {
  const [{ getApp }, { getAuth }] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const user = getAuth(getApp()).currentUser;
  if (!user) throw new Error('Sign in again to read receipts.');
  let response: Response;
  try {
    response = await fetch(RECEIPT_API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${await user.getIdToken()}` },
      body: JSON.stringify({ eventId, image }),
    });
  } catch {
    // Safari reports any failed request as "Load failed".
    throw new Error('Could not reach the receipt reader. Check the connection and try again.');
  }
  const result = await response.json().catch(() => null) as { expense?: ReadReceipt; error?: string } | null;
  if (!response.ok || !result?.expense) throw new Error(result?.error || 'The receipt could not be read.');
  return result.expense;
}
