import hashlib
import hmac
import json
import time
import uuid
from typing import Any, Optional

import urllib.request
import urllib.error

DEFAULT_BASE_URL = "https://posapi.kowri.app"


class KowriClient:
    def __init__(
        self,
        base_url: str = DEFAULT_BASE_URL,
        app_id: Optional[str] = None,
        app_reference: str = "",
        secret: str = "",
        api_key: Optional[str] = None,
        device_secret: Optional[str] = None,
        api_version: str = "v1",
        timeout: int = 30,
    ):
        self.base_url = base_url.rstrip("/")
        self.app_id = app_id
        self.app_reference = app_reference
        self.secret = secret
        self.api_key = api_key
        self.device_secret = device_secret
        self.api_version = api_version
        self.timeout = timeout

    def _base_path(self) -> str:
        return "/webpos/v2" if self.api_version == "v2" else "/webpos"

    def _sign(self, timestamp: int, body: str) -> str:
        data = f"{timestamp}:{body}"
        return hmac.new(
            self.device_secret.encode("utf-8"),
            data.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

    def _request(self, path: str, body: dict[str, Any]) -> dict:
        payload = {**body, "requestId": str(uuid.uuid4())}
        if self.api_version != "v2":
            payload["appReference"] = self.app_reference
            payload["secret"] = self.secret
        body_str = json.dumps(payload, separators=(",", ":"))

        url = self.base_url + path
        headers = {"Content-Type": "application/json"}
        if self.app_id:
            headers["appId"] = self.app_id

        if self.api_version == "v2" and self.api_key and self.device_secret:
            ts = int(time.time())
            sig = self._sign(ts, body_str)
            headers["X-API-Key"] = self.api_key
            headers["X-Signature"] = sig
            headers["X-Request-Timestamp"] = str(ts)

        req = urllib.request.Request(url, data=body_str.encode(), headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                return json.loads(resp.read().decode())
        except urllib.error.HTTPError as e:
            body = e.read().decode()
            raise KowriError(body or str(e)) from e

    def list_pay_options(self) -> dict:
        return self._request(self._base_path() + "/listPayOptions", {})

    def create_invoice(self, params: "CreateInvoiceParams") -> dict:
        body = {
            "merchantOrderId": params["merchant_order_id"],
            "currency": params["currency"],
            "reference": params.get("reference") or params["merchant_order_id"],
            "invoiceItems": params.get("invoice_items"),
            "amount": params.get("amount"),
        }
        if params.get("webhook_url"):
            body["metadata"] = [{"key": "webhookUrl", "value": params["webhook_url"]}]
        return self._request(self._base_path() + "/createInvoice", body)

    def pay_now(self, params: "PayNowParams") -> dict:
        tx_id = params.get("transaction_id") or str(uuid.uuid4())
        body = {
            "amount": params["amount"],
            "currency": params["currency"],
            "reference": params["reference"],
            "transactionId": tx_id,
            "provider": params["provider"],
            "walletRef": params["wallet_ref"],
            "customerName": params["customer_name"],
            "customerMobile": params["customer_mobile"],
            "customerSegment": params.get("customer_segment"),
        }
        res = self._request(self._base_path() + "/payNow", body)
        if res.get("result"):
            res["result"]["transactionId"] = tx_id
        return res

    def check_payment_status(self, transaction_id: str) -> dict:
        return self._request(self._base_path() + "/checkPaymentStatus", {"transactionId": transaction_id})

    def start_redirect_checkout(self, params: "CreateInvoiceParams") -> dict:
        return self.create_invoice(params)

    def poll_payment_status(
        self,
        transaction_id: str,
        max_backoff_ms: int = 300_000,
        on_status: Optional[Any] = None,
    ) -> dict:
        delay_ms = 30_000
        while True:
            res = self.check_payment_status(transaction_id)
            result = res.get("result") or {}
            status = result.get("status", "PENDING")
            if on_status:
                on_status(status)
            if status not in ("PENDING", "PROCESSING"):
                return result
            time.sleep(delay_ms / 1000)
            delay_ms = min(delay_ms * 2, max_backoff_ms)
