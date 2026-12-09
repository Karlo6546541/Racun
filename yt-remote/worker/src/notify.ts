/** Push obavijesti dolaze u fazi 2 (web-push + push_subscriptions). Zasad samo log. */
export async function notify(title: string, body: string): Promise<void> {
  console.log(`[push:faza2] ${title} — ${body}`);
}
