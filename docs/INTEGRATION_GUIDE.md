# Kowri WebPOS Integration Guide

## Two Integration Paths

### Option 1: Redirect to Kowri WebPOS

1. Call `createInvoice` with order details
2. Redirect the customer to the `checkoutUrl` in the response
3. Customer completes payment on Kowri checkout page
4. Kowri redirects back with `status`, `cust_ref`, `pay_token` query params

### Option 2: Direct Capture (In-App)

1. Call `listPayOptions` to show available payment methods
2. Call `payNow` with the selected provider
3. If `payNow` returns `redirectUrl`, redirect the customer (e.g. for card 3DS/VBV)
4. Otherwise, payment request is sent to customer's phone (mobile money)

## Status Updates

| Method | Use Case |
|--------|----------|
| **Polling** | Fallback; use exponential backoff, max 5 min |
| **Callbacks** | Preferred; configure webhookUrl or pre-configured URL |
| **WebSocket** | Subscribe to `/queue/order/<invoiceNum>` for real-time |

## API Versions

- **V1**: `/webpos/` + appReference + secret
- **V2**: `/webpos/v2/` + X-API-Key + HMAC-SHA256 signature
