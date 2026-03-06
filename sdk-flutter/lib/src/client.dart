import 'dart:convert';
import 'package:crypto/crypto.dart';
import 'package:http/http.dart' as http;
import 'package:uuid/uuid.dart';
import 'types.dart';

const _defaultBaseUrl = 'https://posapi.kowri.app';

class KowriClient {
  final String baseUrl;
  final String? appId;
  final String appReference;
  final String secret;
  final String? apiKey;
  final String? deviceSecret;
  final String apiVersion;

  KowriClient({
    this.baseUrl = _defaultBaseUrl,
    this.appId,
    required this.appReference,
    required this.secret,
    this.apiKey,
    this.deviceSecret,
    this.apiVersion = 'v1',
  });

  String _basePath() => apiVersion == 'v2' ? '/webpos/v2' : '/webpos';

  Future<Map<String, dynamic>> _request(String path, Map<String, dynamic> body) async {
    body['requestId'] = const Uuid().v4();
    if (apiVersion != 'v2') {
      body['appReference'] = appReference;
      body['secret'] = secret;
    }

    final uri = Uri.parse(baseUrl.replaceAll(RegExp(r'/$'), '') + path);
    final headers = <String, String>{
      'Content-Type': 'application/json',
      if (appId != null) 'appId': appId!,
    };

    if (apiVersion == 'v2' && apiKey != null && deviceSecret != null) {
      final ts = DateTime.now().millisecondsSinceEpoch ~/ 1000;
      final bodyStr = jsonEncode(body);
      final data = '$ts:$bodyStr';
      headers['X-API-Key'] = apiKey!;
      headers['X-Signature'] = _hmacSha256(deviceSecret!, data);
      headers['X-Request-Timestamp'] = ts.toString();
    }

    final resp = await http.post(
      uri,
      headers: headers,
      body: jsonEncode(body),
    );

    final json = jsonDecode(resp.body) as Map<String, dynamic>;
    if (resp.statusCode >= 400) {
      throw KowriException(json['statusMessage'] ?? 'Request failed');
    }
    return json;
  }

  String _hmacSha256(String key, String data) {
    final hmacSha256 = Hmac(sha256, utf8.encode(key));
    final digest = hmacSha256.convert(utf8.encode(data));
    return digest.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
  }

  Future<Map<String, dynamic>> listPayOptions() async {
    return _request(_basePath() + '/listPayOptions', {});
  }

  Future<Map<String, dynamic>> createInvoice(CreateInvoiceParams params) async {
    final body = <String, dynamic>{
      'merchantOrderId': params.merchantOrderId,
      'currency': params.currency,
      'reference': params.reference ?? params.merchantOrderId,
      'invoiceItems': params.invoiceItems,
      'amount': params.amount,
    };
    if (params.webhookUrl != null) {
      body['metadata'] = [
        {'key': 'webhookUrl', 'value': params.webhookUrl}
      ];
    }
    return _request(_basePath() + '/createInvoice', body);
  }

  Future<Map<String, dynamic>> payNow(PayNowParams params) async {
    final txId = params.transactionId ?? const Uuid().v4();
    final body = <String, dynamic>{
      'amount': params.amount,
      'currency': params.currency,
      'reference': params.reference,
      'transactionId': txId,
      'provider': params.provider,
      'walletRef': params.walletRef,
      'customerName': params.customerName,
      'customerMobile': params.customerMobile,
      'customerSegment': params.customerSegment,
    };
    final res = await _request(_basePath() + '/payNow', body);
    if (res['result'] != null) {
      (res['result'] as Map<String, dynamic>)['transactionId'] = txId;
    }
    return res;
  }

  Future<Map<String, dynamic>> checkPaymentStatus(String transactionId) async {
    return _request(_basePath() + '/checkPaymentStatus', {'transactionId': transactionId});
  }
}
