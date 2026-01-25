#!/usr/bin/env node
// Uses global `fetch` available in Node 18+ (GitHub Actions runs Node 20 in workflow)

/*
Env vars required:
 - WA_PHONE_NUMBER_ID: the WhatsApp Cloud API phone number ID
 - WA_ACCESS_TOKEN: bearer token for the WhatsApp Cloud API
 - WA_TO_PHONE: destination phone number in international format (e.g. 9199xxxx)

This script fetches ProductVariants for a known SKU (2.5kg variant sample SKU 11654613)
and sends the display price via the WhatsApp Cloud API.
*/

const SKU = 11654613; // change if you have another SKU for 2.5kg

async function fetchVariants(sku = SKU) {
  const url = 'https://www.myprotein.co.in/api/operation/ProductVariants/';
  const body = {
    operationName: 'ProductVariants',
    variables: { sku, currency: 'INR', shippingDestination: 'IN', buyNowPayLater: false }
  };

  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`Fetch failed ${res.status} ${res.statusText}`);
  const json = await res.json();
  return json?.data?.product?.variants ?? [];
}

function formatPrice(variant) {
  return variant?.price?.price?.displayValue ?? (variant?.price?.price?.amount ? String(variant.price.price.amount) : '—');
}

async function sendWhatsAppMessage(text) {
  const phoneId = process.env.WA_PHONE_NUMBER_ID;
  const token = process.env.WA_ACCESS_TOKEN;
  const to = process.env.WA_TO_PHONE;

  if (!phoneId || !token || !to) {
    throw new Error('Missing one of WA_PHONE_NUMBER_ID, WA_ACCESS_TOKEN, WA_TO_PHONE in environment');
  }

  const url = `https://graph.facebook.com/v17.0/${phoneId}/messages`;
  const payload = {
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body: text }
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`WhatsApp send failed: ${res.status} ${res.statusText} ${JSON.stringify(data)}`);
  return data;
}

async function main() {
  try {
    const variants = await fetchVariants();
    if (!variants.length) {
      console.log('No variants found');
      return;
    }

    // prefer a variant with 2.5kg in title if present
    const bySize = variants.find(v => (v.title || '').toLowerCase().includes('2.5kg')) ?? variants[0];
    const price = formatPrice(bySize);
    const msg = `Price for 2.5kg variant (SKU ${bySize.sku}): ${price}`;

    console.log('Sending message:', msg);
    const resp = await sendWhatsAppMessage(msg);
    console.log('Sent:', resp);
  } catch (err) {
    console.error('Error:', err?.message ?? err);
    process.exitCode = 1;
  }
}

// Execute
main();
