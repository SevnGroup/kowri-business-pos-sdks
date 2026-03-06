# Kowri Payment App for Shopify

Shopify app integration for Kowri WebPOS payments.

## Setup

1. Create a Shopify app
2. Configure Kowri API credentials (appReference, secret or API key)
3. Implement order creation and redirect to `checkoutUrl`

## Flow

- **Redirect**: Create invoice via Kowri API → redirect customer to `checkoutUrl`
- **Webhooks**: Handle payment completion callbacks to update order status
