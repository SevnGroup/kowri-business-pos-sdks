package app.kowri.pos

import kotlinx.serialization.Serializable

const val DEFAULT_BASE_URL = "https://posapi.kowri.app"

class KowriClient(
    val baseUrl: String = DEFAULT_BASE_URL,
    val appId: String? = null,
    val appReference: String,
    val secret: String,
    val apiKey: String? = null,
    val deviceSecret: String? = null,
    val apiVersion: String = "v1"
) {
    private fun basePath() = if (apiVersion == "v2") "/webpos/v2" else "/webpos"

    suspend fun listPayOptions(): ApiResponse<List<PayOption>> = request("/listPayOptions", emptyMap())

    suspend fun createInvoice(params: CreateInvoiceParams): ApiResponse<CreateInvoiceResult> {
        val body = buildMap<String, Any?> {
            put("merchantOrderId", params.merchantOrderId)
            put("currency", params.currency)
            put("reference", params.reference ?: params.merchantOrderId)
            params.invoiceItems?.let { put("invoiceItems", it) }
            params.amount?.let { put("amount", it) }
            params.webhookUrl?.let { put("metadata", listOf(mapOf("key" to "webhookUrl", "value" to it))) }
        }
        return request("/createInvoice", body)
    }

    suspend fun payNow(params: PayNowParams): ApiResponse<PayNowResult> {
        val txId = params.transactionId ?: java.util.UUID.randomUUID().toString()
        val body = buildMap {
            put("amount", params.amount)
            put("currency", params.currency)
            put("reference", params.reference)
            put("transactionId", txId)
            put("provider", params.provider)
            put("walletRef", params.walletRef)
            put("customerName", params.customerName)
            put("customerMobile", params.customerMobile)
            params.customerSegment?.let { put("customerSegment", it) }
        }
        return request("/payNow", body)
    }

    suspend fun checkPaymentStatus(transactionId: String): ApiResponse<PaymentStatusResult> =
        request("/checkPaymentStatus", mapOf("transactionId" to transactionId))

    private suspend fun <T : Any> request(path: String, body: Map<String, Any?>): ApiResponse<T> {
        // KMP: Use expect/actual with Ktor for JVM, JS, iOS
        throw UnsupportedOperationException("Implement via expect/actual with Ktor client")
    }
}

@Serializable
data class PayOption(
    val name: String,
    val description: String,
    val provider: String,
    val walletRef: String
)

@Serializable
data class CreateInvoiceParams(
    val merchantOrderId: String,
    val currency: String,
    val reference: String? = null,
    val invoiceItems: List<InvoiceItem>? = null,
    val amount: Double? = null,
    val webhookUrl: String? = null
)

@Serializable
data class InvoiceItem(
    val name: String,
    val unitPrice: Double,
    val quantity: Int,
    val code: String? = null,
    val description: String? = null
)

@Serializable
data class CreateInvoiceResult(
    val invoiceNum: String,
    val checkoutUrl: String
)

@Serializable
data class PayNowParams(
    val amount: Double,
    val currency: String,
    val reference: String,
    val provider: String,
    val walletRef: String,
    val customerName: String,
    val customerMobile: String,
    val customerSegment: String? = null,
    val transactionId: String? = null
)

@Serializable
data class PayNowResult(
    val status: String,
    val redirectUrl: String? = null,
    val reference: String? = null,
    val transactionId: String? = null
)

@Serializable
data class PaymentStatusResult(
    val status: String,
    val success: Boolean
)

@Serializable
data class ApiResponse<T>(
    val success: Boolean,
    val statusCode: String? = null,
    val statusMessage: String? = null,
    val result: T? = null
)
