# Kowri Business POS SDKs

Multi-language SDKs and ecommerce platform adapters for integrating with the Kowri WebPOS payment platform.

## Integration Options

1. **Redirect flow**: Create invoice → redirect to `checkoutUrl`
2. **Direct capture**: List payment options → `payNow` (optionally redirect for card/3DS)

## Status Updates

- **Polling**: `checkPaymentStatus` with exponential backoff (max 5 min)
- **Callbacks**: Server-to-server webhooks (supports future HMAC verification)
- **WebSocket**: Subscribe to `/queue/order/<invoiceNum>`

## SDKs

| Language | Package | Path |
|----------|---------|------|
| Node.js | `@kowri/pos-sdk-node` | [sdk-node](sdk-node) |
| Python | `kowri-pos-sdk` | [sdk-python](sdk-python) |
| Go | `github.com/kowri/pos-sdk-go` | [sdk-go](sdk-go) |
| Java | `app.kowri.pos` | [sdk-java](sdk-java) |
| PHP | `kowri/pos-sdk-php` | [sdk-php](sdk-php) |
| Flutter | `kowri_pos_sdk` | [sdk-flutter](sdk-flutter) |
| Kotlin | `app.kowri.pos` | [sdk-kotlin](sdk-kotlin) |

## Platform Adapters

| Platform | Path |
|----------|------|
| Shopify | [platform-shopify](platform-shopify) |
| WooCommerce | [platform-woocommerce](platform-woocommerce) |
| OpenCart | [platform-opencart](platform-opencart) |
| Wix | [platform-wix](platform-wix) |
| PrestaShop | [platform-prestashop](platform-prestashop) |

## API Versions

- **V1**: `/webpos/` endpoints, appReference + secret
- **V2**: `/webpos/v2/` endpoints, API key + HMAC-SHA256 signing

See [KB_POS_API_V2_MIGRATION_GUIDE.md](KB_POS_API_V2_MIGRATION_GUIDE.md).
