# Stripe-Launch-Checkliste für teelotse

Das Checkout-Backend (`api/checkout.ts`, `api/webhook.ts`, `api/order-status.ts`) ist bereits vollständig im Repository vorbereitet. Solange die Preise in `src/shop-config.ts` auf `null` stehen oder `STRIPE_SECRET_KEY` fehlt, läuft der Shop automatisch im ruhigen Vorschaumodus (`/danke?demo=1`).

Mit den folgenden 5 Schritten schaltest du am Launch-Tag echte Zahlungen live.

---

## 1. Preise & Versand in `src/shop-config.ts` eintragen

Öffne `src/shop-config.ts` und trage echte Euro-Cent-Werte (Ganzzahlen) ein:

- `SHOP_PRODUCTS`: Für jede Sorte `priceCents` setzen (z. B. `1490` für `14,90 €`).
- `SHOP_SHIPPING`:
  - `standardCents`: Standardversand innerhalb Deutschlands (z. B. `490` für `4,90 €`).
  - `freeShippingThresholdCents`: Bestellwert für kostenlosen Versand (z. B. `4500` für `45,00 €`, oder `null` zum Deaktivieren).
  - `deliveryMinBusinessDays` / `deliveryMaxBusinessDays`: Lieferzeit-Anzeige im Stripe Checkout (Standard: 2–4 Werktage).

Sobald alle drei Daily-Line-Sorten einen gültigen `priceCents`-Wert haben, zeigt das Frontend die Preise automatisch auf `/tee/*` und `/warenkorb` an und wechselt von `preview` auf `stripe`.

---

## 2. Stripe-Konto einrichten & Zahlungsarten aktivieren

1. Stripe-Konto unter [dashboard.stripe.com](https://dashboard.stripe.com/) erstellen und Unternehmens-/Bankdaten verifizieren.
2. Für den ersten Probelauf zunächst im **Testmodus** (Schalter oben rechts) bleiben.
3. Unter **Einstellungen → Zahlungen → Zahlungsmethoden** (Default-Konfiguration für Checkout) die gewünschten Methoden einschalten:
   - **Karten** (Visa, Mastercard, Girocard/Debit)
   - **Apple Pay** & **Google Pay** (unter *Einstellungen → Zahlungen → Zahlungsmethoden-Domains* die Domain `teelotse.de` hinzufügen und verifizieren)
   - **PayPal** (PayPal-Geschäftskonto in Stripe verknüpfen)
   - **Klarna** (sofern gewünscht, direkt im Stripe-Dashboard aktivieren)
4. Der Code nutzt Stripe Automatic Payment Methods (ohne hart codierte `payment_method_types`): Jede im Dashboard aktivierte Zahlungsart erscheint automatisch, und deaktivierte Methoden verursachen keinen Fehler.

---

## 3. Umgebungsvariablen in Vercel hinterlegen

Im Vercel-Dashboard unter **Project → Settings → Environment Variables** anlegen:

| Variable | Bedeutung | Beispiel |
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | Geheimer API-Schlüssel aus Stripe (*Entwickler → API-Schlüssel*) | Test: `sk_test_...` / Live: `sk_live_...` |
| `STRIPE_WEBHOOK_SECRET` | Signatur-Geheimnis des Webhooks aus Schritt 4 | `whsec_...` |
| `SITE_URL` | Kanonische Shop-URL ohne abschließenden Slash | `https://teelotse.de` |

Empfehlung:
- Für **Preview**-Deployments `sk_test_...` und das Test-Webhook-Secret hinterlegen.
- Für **Production** erst nach erfolgreichem Testlauf auf `sk_live_...` und das Live-Webhook-Secret umstellen und neu deployen.

---

## 4. Webhook in Stripe anlegen

1. Im Stripe-Dashboard unter **Entwickler → Webhooks → Endpunkt hinzufügen** öffnen.
2. **Endpunkt-URL:** `https://teelotse.de/api/webhook`
3. **Ereignisse auswählen:**
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`
4. Endpunkt speichern, das angezeigte **Signaturgeheimnis** (`whsec_...`) kopieren und als `STRIPE_WEBHOOK_SECRET` in Vercel eintragen.
5. Danach ein frisches Deployment auslösen und eine Testbestellung über `/warenkorb` → „Zur Kasse“ bis `/danke?session_id=...` durchlaufen. Im Stripe-Webhook-Protokoll muss `200 OK` erscheinen.

---

## 5. Bestellungen im Tagesgeschäft verwalten

- **Bestellungen & Lieferadressen:** Im Stripe-Dashboard unter **Zahlungen** siehst du jede bezahlte Bestellung inklusive Artikelpositionen, Mengen, Versandart, Kunden-E-Mail und deutscher Lieferadresse.
- **Rechnungen & Belege:** Durch `invoice_creation: { enabled: true }` erstellt Stripe automatisch eine PDF-Rechnung / Zahlungsquittung je Bestellung (in den Stripe-Einstellungen unter *Rechnungsstellung → Branding* Logo, Anschrift und Steuernummer/Kleinunternehmerhinweis hinterlegen).
- **Erstattungen:** Direkt in der jeweiligen Zahlung im Stripe-Dashboard über **Zurückerstatten** (Voll- oder Teilerstattung).
- **Versand- & Tracking-Notizen:** Versandstatus oder Sendungsnummer lassen sich direkt als interne Notiz / Metadaten an der Zahlung im Stripe-Dashboard dokumentieren (oder per Versanddienstleister-E-Mail an die Kundenadresse schicken).
- **Spätere Automatisierung:** Alle Webhook-Bestellungen laufen im Code über den gekapselten Adapter `recordOrder(order)` in `src/stripe-backend.ts`. Aktuell schreibt er ein strukturiertes JSON-Log (`[teelotse:order]`) in die Vercel Runtime Logs; später lassen sich dort ohne Änderung am Checkout z. B. eine Supabase-Tabelle oder eine Bestell-E-Mail andocken.
