class ApiResponse<T> {
  final String? requestId;
  final bool success;
  final String? statusCode;
  final String? statusMessage;
  final T? result;

  ApiResponse({
    this.requestId,
    required this.success,
    this.statusCode,
    this.statusMessage,
    this.result,
  });

  factory ApiResponse.fromJson(Map<String, dynamic> json) {
    return ApiResponse(
      requestId: json['requestId'],
      success: json['success'] ?? false,
      statusCode: json['statusCode'],
      statusMessage: json['statusMessage'],
      result: json['result'] as T?,
    );
  }
}

class PayOption {
  final String name;
  final String description;
  final String? logo;
  final String provider;
  final String walletRef;

  PayOption({
    required this.name,
    required this.description,
    this.logo,
    required this.provider,
    required this.walletRef,
  });
}

class CreateInvoiceParams {
  final String merchantOrderId;
  final String currency;
  final String? reference;
  final List<InvoiceItem>? invoiceItems;
  final double? amount;
  final String? webhookUrl;

  CreateInvoiceParams({
    required this.merchantOrderId,
    required this.currency,
    this.reference,
    this.invoiceItems,
    this.amount,
    this.webhookUrl,
  });
}

class InvoiceItem {
  final String name;
  final double unitPrice;
  final int quantity;
  final String? code;
  final String? description;

  InvoiceItem({
    required this.name,
    required this.unitPrice,
    required this.quantity,
    this.code,
    this.description,
  });
}

class CreateInvoiceResult {
  final String invoiceNum;
  final String checkoutUrl;

  CreateInvoiceResult({required this.invoiceNum, required this.checkoutUrl});
}

class PayNowParams {
  final double amount;
  final String currency;
  final String reference;
  final String provider;
  final String walletRef;
  final String customerName;
  final String customerMobile;
  final String? customerSegment;
  final String? transactionId;

  PayNowParams({
    required this.amount,
    required this.currency,
    required this.reference,
    required this.provider,
    required this.walletRef,
    required this.customerName,
    required this.customerMobile,
    this.customerSegment,
    this.transactionId,
  });
}

class PayNowResult {
  final String status;
  final String? redirectUrl;
  final String? transactionId;

  PayNowResult({required this.status, this.redirectUrl, this.transactionId});
}

class PaymentStatusResult {
  final String status;
  final bool success;

  PaymentStatusResult({required this.status, required this.success});
}

class KowriException implements Exception {
  final String message;
  KowriException(this.message);
}
