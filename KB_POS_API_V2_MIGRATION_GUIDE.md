# V2 API Migration Guide

## Overview

The V2 API introduces enhanced security features including HMAC-SHA256 request signing, server-side financial calculations, and comprehensive fraud detection. This guide will help you migrate from V1 to V2 endpoints.

## Key Changes

### 1. Endpoint URLs

**V1 (Legacy):**

```
POST /webpos/createInvoice
```

**V2 (Secure):**

```
POST /webpos/v2/createInvoice
```

### 2. API Key Authentication (Required for V2)

V2 endpoints use API Key authentication instead of username/password. API keys are application-level credentials that provide better security and easier credential management.

#### Obtaining API Keys

API keys are created by administrators via the management endpoint:

```
POST /admin/apikeys/create
```

When an API key is created, you'll receive:

- **API Key**: Used in the `X-API-Key` header (format: `kb_xxxxx...`)
- **Device Secret**: Used for HMAC signature generation (keep this secure!)

**Important**: The plain text API key and device secret are only shown once during creation. Store them securely.

### 3. Request Signing (Required for V2)

All V2 requests must include HMAC-SHA256 signatures to ensure request integrity and authenticity.

#### Headers Required

- `X-API-Key`: Your API key (format: `kb_xxxxx...`)
- `X-Signature`: HMAC-SHA256 signature of the request
- `X-Request-Timestamp`: Unix timestamp (seconds) when the request was created

#### Signature Generation

The signature is calculated as:

```
HMAC-SHA256(secret, timestamp + ":" + requestBody)
```

Where:

- `secret`: Your device secret (provided when API key was created, stored securely, never transmitted)
- `timestamp`: Unix timestamp in seconds (same as `X-Request-Timestamp` header)
- `requestBody`: The complete JSON request body as a string

**Note**: The device secret is different from your API key. The API key is used for authentication, while the device secret is used for signature generation.

#### Example: JavaScript/Node.js

```javascript
const crypto = require('crypto');

function generateSignature(secret, timestamp, requestBody) {
    const data = timestamp + ':' + JSON.stringify(requestBody);
    return crypto.createHmac('sha256', secret)
        .update(data)
        .digest('hex');
}

// Usage
const timestamp = Math.floor(Date.now() / 1000);
const requestBody = {
    serviceCode: "TEST001",
    currency: "GHS",
    amount: 100.00,
    // ... other fields
};

const signature = generateSignature(deviceSecret, timestamp, requestBody);

// Include in headers
headers['X-API-Key'] = 'bb_your-api-key-here';
headers['X-Signature'] = signature;
headers['X-Request-Timestamp'] = timestamp.toString();
```

#### Example: Python

```python
import hmac
import hashlib
import time
import json

def generate_signature(secret, timestamp, request_body):
    data = f"{timestamp}:{json.dumps(request_body, separators=(',', ':'))}"
    return hmac.new(
        secret.encode('utf-8'),
        data.encode('utf-8'),
        hashlib.sha256
    ).hexdigest()

# Usage
timestamp = int(time.time())
request_body = {
    "serviceCode": "TEST001",
    "currency": "GHS",
    "amount": 100.00
}

signature = generate_signature(device_secret, timestamp, request_body)

# Include in headers
headers = {
    'X-API-Key': 'bb_your-api-key-here',
    'X-Signature': signature,
    'X-Request-Timestamp': str(timestamp)
}
```

#### Example: Java

```java
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import com.google.gson.Gson;

public String generateSignature(String secret, long timestamp, Object requestBody) {
    try {
        Gson gson = new Gson();
        String bodyJson = gson.toJson(requestBody);
        String data = timestamp + ":" + bodyJson;
        
        Mac mac = Mac.getInstance("HmacSHA256");
        SecretKeySpec secretKey = new SecretKeySpec(
            secret.getBytes(StandardCharsets.UTF_8), 
            "HmacSHA256"
        );
        mac.init(secretKey);
        
        byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        return bytesToHex(hash);
    } catch (Exception e) {
        throw new RuntimeException("Error generating signature", e);
    }
}

private String bytesToHex(byte[] bytes) {
    StringBuilder result = new StringBuilder();
    for (byte b : bytes) {
        result.append(String.format("%02x", b));
    }
    return result.toString();
}

// Usage
long timestamp = System.currentTimeMillis() / 1000;
Map<String, Object> requestBody = new HashMap<>();
requestBody.put("serviceCode", "TEST001");
requestBody.put("currency", "GHS");
requestBody.put("amount", 100.00);

String signature = generateSignature(deviceSecret, timestamp, requestBody);

// Include in headers
headers.put("X-API-Key", "bb_your-api-key-here");
headers.put("X-Signature", signature);
headers.put("X-Request-Timestamp", String.valueOf(timestamp));
```

### 4. Request Body Changes

#### Removed Parameters (Server Calculated)

The following parameters are **no longer accepted** in V2 requests. They are calculated server-side:

- `discount` - Use discount codes instead
- `discountAmount` - Calculated from discount service
- `taxAmount` - Calculated server-side
- `shipping` - Use collection configuration
- `invoiceAmount` - Calculated from items
- `grandTotal` - Calculated server-side
- `chargeTotal` - Calculated from charge models

#### Optional Parameters

- `amount` - If provided, must match server-calculated total (within 0.01 tolerance)

#### Invoice Items

For invoice items, the `subTotal` field is **recalculated server-side**:

```json
{
  "invoiceItems": [
    {
      "code": "ITEM001",
      "name": "Product Name",
      "quantity": 2,
      "unitPrice": 50.00,
      "subTotal": 100.00  // Will be recalculated as quantity * unitPrice
    }
  ]
}
```

### 5. Response Changes

V2 responses include additional security metadata:

```json
{
  "success": true,
  "statusCode": "SUCCESS",
  "statusMessage": "Invoice created successfully",
  "requestId": "req-12345",
  "result": {
    "invoiceNumber": "inv-67890",
    "grandTotal": "100.00",
    // ... other fields
  }
}
```

### 6. Error Responses

#### API Key Validation Errors

```json
{
  "success": false,
  "statusCode": "UNAUTHORIZED",
  "statusMessage": "API key required for V2 endpoints"
}
```

```json
{
  "success": false,
  "statusCode": "UNAUTHORIZED",
  "statusMessage": "Invalid API key"
}
```

```json
{
  "success": false,
  "statusCode": "UNAUTHORIZED",
  "statusMessage": "API key has expired"
}
```

```json
{
  "success": false,
  "statusCode": "UNAUTHORIZED",
  "statusMessage": "Rate limit exceeded"
}
```

#### Signature Validation Errors

```json
{
  "success": false,
  "statusCode": "UNAUTHORIZED",
  "statusMessage": "Invalid signature"
}
```

#### Timestamp Expired

```json
{
  "success": false,
  "statusCode": "UNAUTHORIZED",
  "statusMessage": "Request timestamp expired"
}
```

#### Amount Mismatch

```json
{
  "success": false,
  "statusCode": "INVALID_REQUEST",
  "statusMessage": "Amount mismatch: client=100.00, server=105.00. Remove amount from request or ensure it matches."
}
```

## Migration Steps

### Step 1: Obtain API Key

1. Contact your administrator to create an API key for your account
2. Receive your API key and device secret (store securely!)
3. The API key format is `kb_xxxxx...` (starts with "kb_")

### Step 2: Update Endpoint URLs

Replace all `/webpos/` endpoints with `/webpos/v2/`:

```diff
- POST https://api.example.com/webpos/createInvoice
+ POST https://api.example.com/webpos/v2/createInvoice
```

### Step 3: Implement API Key Authentication

1. Include `X-API-Key` header with your API key in all V2 requests
2. Store your API key securely (environment variables, secure vault, etc.)
3. Never commit API keys to version control

### Step 4: Implement Signature Generation

1. Use the device secret provided with your API key (not the API key itself)
2. Implement HMAC-SHA256 signature generation
3. Include required headers (`X-API-Key`, `X-Signature`, `X-Request-Timestamp`) in all requests

### Step 5: Remove Financial Parameters

Remove all client-calculated financial parameters from request bodies:

```diff
{
  "serviceCode": "TEST001",
  "currency": "GHS",
- "discount": 10.00,
- "taxAmount": 5.00,
- "shipping": 2.00,
  "invoiceItems": [...]
}
```

### Step 6: Update Error Handling

Handle new error responses:

- API key validation failures
- Signature validation failures
- Timestamp expiration
- Rate limit exceeded
- Amount mismatches

### Step 7: Test Thoroughly

1. Test with valid API keys
2. Test with invalid/expired API keys
3. Test with valid signatures
4. Test with expired timestamps
5. Test with invalid signatures
6. Test rate limiting
7. Verify server-calculated totals match expectations

## V1 Deprecation Timeline

- **Month 1-3**: V1 and V2 both available, V1 rate-limited to 10 requests/minute
- **Month 4-6**: V1 rate limit reduced to 5 requests/minute
- **Month 7**: V1 endpoints deprecated, V2 only

## Support

For migration assistance:

- Email: [techops@kowri.app](mailto:api-support@yourcompany.com)

## Account-Level API Version Enforcement

Once you've migrated to V2, you can set a minimum API version requirement on your account to prevent unauthorized access through V1 endpoints. This protects against impersonation attacks.

### Setting Minimum API Version

Contact support to set the `minimumApiVersion` field on your account:

- Set to `"v2"` to require V2 or higher
- Set to `"v3"` for future API versions
- Leave unset (null) to allow all API versions

### How It Works

When an account has `minimumApiVersion` set:

- V1 requests from that account are **blocked** with a 403 Forbidden response
- Only V2+ requests are accepted
- This prevents attackers from using V1 endpoints to impersonate your account

### Example Response

If a V1 request is made for an account requiring V2:

```json
{
  "success": false,
  "statusCode": "SERVICE_DISALLOWED",
  "statusMessage": "This account requires API version v2 or higher. Please use /webpos/v2/ endpoints. Contact support if you need assistance. Account ID: ACC001, Ticket number: 1234567890"
}
```

## FAQ

**Q: Can I use V1 and V2 simultaneously?**
A: Yes, during the migration period. V1 is rate-limited to encourage migration. However, once you set `minimumApiVersion` to "v2" on your account, V1 requests will be blocked.

**Q: What happens if my timestamp is slightly off?**
A: Timestamps are valid for 5 minutes (300 seconds). Ensure your server clock is synchronized.

**Q: How do I get an API key?**
A: Contact your administrator or use the `/admin/apikeys/create` endpoint (admin access required).

**Q: What's the difference between API key and device secret?**
A: The API key (`kb_xxxxx...`) is used for authentication in the `X-API-Key` header. The device secret is used for HMAC signature generation. Both are provided when your API key is created.

**Q: Can I use the same API key for multiple applications?**
A: Yes, but it's recommended to create separate API keys for each application for better security and monitoring.

**Q: What happens if my API key is compromised?**
A: Contact support immediately to revoke the compromised key and create a new one.

**Q: Do I need to change my device secret?**
A: No, when you migrate to API keys, you'll receive a new device secret along with your API key. Use that device secret for signature generation.

**Q: What if I don't provide the amount parameter?**
A: The server will calculate it from invoice items. Providing it is optional but must match if included.

**Q: How do I handle discount codes?**
A: Include them in the `discountCodes` array. The server will calculate applicable discounts.

**Q: How do I enforce V2-only access for my account?**
A: Contact support to set `minimumApiVersion: "v2"` on your account. This will block all V1 requests.