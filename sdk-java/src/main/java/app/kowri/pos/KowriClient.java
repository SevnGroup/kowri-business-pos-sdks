package app.kowri.pos;

import com.google.gson.Gson;
import okhttp3.*;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.util.*;

/**
 * Kowri WebPOS SDK client for Java.
 */
public class KowriClient {

    private static final String DEFAULT_BASE_URL = "https://posapi.kowri.app";
    private static final MediaType JSON = MediaType.get("application/json; charset=utf-8");

    private final String baseUrl;
    private final String appId;
    private final String appReference;
    private final String secret;
    private final String apiKey;
    private final String deviceSecret;
    private final String apiVersion;
    private final OkHttpClient httpClient;
    private final Gson gson = new Gson();

    private KowriClient(Builder b) {
        this.baseUrl = b.baseUrl != null ? b.baseUrl : DEFAULT_BASE_URL;
        this.appId = b.appId;
        this.appReference = b.appReference;
        this.secret = b.secret;
        this.apiKey = b.apiKey;
        this.deviceSecret = b.deviceSecret;
        this.apiVersion = b.apiVersion != null ? b.apiVersion : "v1";
        this.httpClient = b.httpClient != null ? b.httpClient : new OkHttpClient();
    }

    public static Builder builder() {
        return new Builder();
    }

    private String basePath() {
        return "v2".equals(apiVersion) ? "/webpos/v2" : "/webpos";
    }

    private String generateSignature(String secret, long timestamp, Object body) {
        try {
            String bodyJson = gson.toJson(body);
            String data = timestamp + ":" + bodyJson;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : hash) hex.append(String.format("%02x", b));
            return hex.toString();
        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            throw new RuntimeException("Signature generation failed", e);
        }
    }

    private Map<String, Object> request(String path, Map<String, Object> body) throws KowriException {
        body.put("requestId", UUID.randomUUID().toString());
        if (!"v2".equals(apiVersion)) {
            body.put("appReference", appReference);
            body.put("secret", secret);
        }
        String bodyJson = gson.toJson(body);

        Request.Builder reqBuilder = new Request.Builder()
                .url(baseUrl.replaceAll("/$", "") + path)
                .post(RequestBody.create(bodyJson, JSON));

        if (appId != null) reqBuilder.addHeader("appId", appId);

        if ("v2".equals(apiVersion) && apiKey != null && deviceSecret != null) {
            long ts = System.currentTimeMillis() / 1000;
            String sig = generateSignature(deviceSecret, ts, body);
            reqBuilder.addHeader("X-API-Key", apiKey);
            reqBuilder.addHeader("X-Signature", sig);
            reqBuilder.addHeader("X-Request-Timestamp", String.valueOf(ts));
        }

        try (Response resp = httpClient.newCall(reqBuilder.build()).execute()) {
            String respBody = resp.body() != null ? resp.body().string() : "{}";
            @SuppressWarnings("unchecked")
            Map<String, Object> json = gson.fromJson(respBody, Map.class);
            if (!resp.isSuccessful()) {
                throw new KowriException((String) json.get("statusMessage"), (String) json.get("statusCode"));
            }
            return json;
        } catch (Exception e) {
            if (e instanceof KowriException) throw (KowriException) e;
            throw new KowriException(e.getMessage(), null);
        }
    }

    public ApiResponse<List<PayOption>> listPayOptions() throws KowriException {
        Map<String, Object> resp = request(basePath() + "/listPayOptions", new HashMap<>());
        return gson.fromJson(gson.toJson(resp), ApiResponse.class);
    }

    public ApiResponse<CreateInvoiceResult> createInvoice(CreateInvoiceParams params) throws KowriException {
        Map<String, Object> body = new HashMap<>();
        body.put("merchantOrderId", params.merchantOrderId);
        body.put("currency", params.currency);
        body.put("reference", params.reference != null ? params.reference : params.merchantOrderId);
        body.put("invoiceItems", params.invoiceItems);
        body.put("amount", params.amount);
        if (params.webhookUrl != null) {
            body.put("metadata", Collections.singletonList(Map.of("key", "webhookUrl", "value", params.webhookUrl)));
        }
        Map<String, Object> resp = request(basePath() + "/createInvoice", body);
        return gson.fromJson(gson.toJson(resp), ApiResponse.class);
    }

    public ApiResponse<PayNowResult> payNow(PayNowParams params) throws KowriException {
        String txId = params.transactionId != null ? params.transactionId : UUID.randomUUID().toString();
        Map<String, Object> body = new HashMap<>();
        body.put("amount", params.amount);
        body.put("currency", params.currency);
        body.put("reference", params.reference);
        body.put("transactionId", txId);
        body.put("provider", params.provider);
        body.put("walletRef", params.walletRef);
        body.put("customerName", params.customerName);
        body.put("customerMobile", params.customerMobile);
        body.put("customerSegment", params.customerSegment);
        Map<String, Object> resp = request(basePath() + "/payNow", body);
        @SuppressWarnings("unchecked")
        Map<String, Object> result = (Map<String, Object>) resp.get("result");
        if (result != null) result.put("transactionId", txId);
        return gson.fromJson(gson.toJson(resp), ApiResponse.class);
    }

    public ApiResponse<PaymentStatusResult> checkPaymentStatus(String transactionId) throws KowriException {
        Map<String, Object> body = new HashMap<>();
        body.put("transactionId", transactionId);
        Map<String, Object> resp = request(basePath() + "/checkPaymentStatus", body);
        return gson.fromJson(gson.toJson(resp), ApiResponse.class);
    }

    public static class Builder {
        String baseUrl, appId, appReference, secret, apiKey, deviceSecret, apiVersion;
        OkHttpClient httpClient;

        public Builder baseUrl(String u) { baseUrl = u; return this; }
        public Builder appId(String id) { appId = id; return this; }
        public Builder appReference(String r) { appReference = r; return this; }
        public Builder secret(String s) { secret = s; return this; }
        public Builder apiKey(String k) { apiKey = k; return this; }
        public Builder deviceSecret(String d) { deviceSecret = d; return this; }
        public Builder apiVersion(String v) { apiVersion = v; return this; }
        public Builder httpClient(OkHttpClient c) { httpClient = c; return this; }
        public KowriClient build() { return new KowriClient(this); }
    }

    public static class ApiResponse<T> {
        public String requestId;
        public boolean success;
        public String statusCode;
        public String statusMessage;
        public T result;
    }

    public static class PayOption {
        public String name, description, logo, walletRef, refRegex, type, provider, preAuthNotice, authNotice;
        public int maxAmount, minAmount;
    }

    public static class CreateInvoiceParams {
        public String merchantOrderId, currency, reference;
        public List<Map<String, Object>> invoiceItems;
        public Double amount;
        public String webhookUrl;
    }

    public static class CreateInvoiceResult {
        public String invoiceNum, checkoutUrl, merchantOrderId, status, grandTotal;
    }

    public static class PayNowParams {
        public double amount;
        public String currency, reference, provider, walletRef, customerName, customerMobile, customerSegment, transactionId;
    }

    public static class PayNowResult {
        public String status, redirectUrl, reference, transactionId;
    }

    public static class PaymentStatusResult {
        public String transactionId, status, amount, orderId, receiptNo;
        public boolean success;
    }
}
