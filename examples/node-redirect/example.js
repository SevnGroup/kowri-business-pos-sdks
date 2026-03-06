/**
 * Redirect flow example - Node.js
 * 1. Create invoice 2. Redirect to checkoutUrl
 * Run: node example.js (from repo root, after npm install in sdk-node)
 */
const { KowriClient } = require('../sdk-node/dist/cjs/index.js');

const client = new KowriClient({
  baseUrl: process.env.KOWRI_BASE_URL || 'https://kbposapi.mykowri.com',
  appReference: process.env.KOWRI_APP_REFERENCE || 'your-app-ref',
  secret: process.env.KOWRI_SECRET || 'your-secret',
});

async function main() {
  const res = await client.createInvoice({
    merchantOrderId: 'order-' + Date.now(),
    currency: 'GHS',
    reference: 'customer-123',
    amount: 10.50,
    webhookUrl: 'https://yoursite.com/webhook/kowri',
  });
  if (res.success && res.result?.checkoutUrl) {
    console.log('Redirect user to:', res.result.checkoutUrl);
  } else {
    console.error('Failed:', res.statusMessage);
  }
}

main().catch(console.error);
