from typing import Any, Optional

CreateInvoiceParams = dict[str, Any]  # merchant_order_id, currency, reference?, invoice_items?, amount?, webhook_url?
PayNowParams = dict[str, Any]  # amount, currency, reference, provider, wallet_ref, customer_name, customer_mobile, ...
