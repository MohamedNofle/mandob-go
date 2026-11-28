import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config.dart';

class ApiException implements Exception {
  final String message;
  final int status;
  ApiException(this.message, {this.status = 0});
  @override
  String toString() => message;
}

class ApiClient {
  String? _token;
  String? _deviceId;

  bool get hasToken => _token != null;
  String? get deviceId => _deviceId;

  void setSession({String? token, String? deviceId}) {
    _token = token;
    _deviceId = deviceId;
  }

  Uri _uri(String path) => Uri.parse('${AppConfig.apiBase}$path');

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (_token != null) 'Authorization': 'Bearer $_token',
      };

  Future<Map<String, dynamic>> sendRaw(
    String method,
    String path, {
    Map<String, dynamic>? body,
  }) async {
    final uri = _uri(path);
    final resp = method == 'POST'
        ? await http.post(uri, headers: _headers, body: jsonEncode(body ?? {}))
        : method == 'PUT'
            ? await http.put(uri, headers: _headers, body: jsonEncode(body ?? {}))
            : await http.get(uri, headers: _headers);

    Map<String, dynamic> decoded;
    try {
      decoded = jsonDecode(resp.body) as Map<String, dynamic>;
    } catch (_) {
      throw ApiException('Bad response (${resp.statusCode})', status: resp.statusCode);
    }
    if (resp.statusCode >= 200 && resp.statusCode < 300 && decoded['success'] == true) {
      return decoded;
    }
    final err = decoded['error'];
    final msg = err is Map ? (err['message']?.toString() ?? 'Request failed') : 'Request failed';
    throw ApiException(msg, status: resp.statusCode);
  }

  Future<Map<String, dynamic>> activate({
    required String activationCode,
    required String deviceIdentifier,
    required String platform,
    String? model,
  }) =>
      sendRaw('POST', '/auth/activate', body: {
        'activationCode': activationCode,
        'deviceIdentifier': deviceIdentifier,
        'platform': platform,
        if (model != null) 'model': model,
      });

  Future<Map<String, dynamic>> me() => sendRaw('GET', '/auth/me');

  Future<Map<String, dynamic>> myTrips() => sendRaw('GET', '/mobile/my-trips');

  Future<Map<String, dynamic>> myOrders({int page = 1, int limit = 50}) =>
      sendRaw('GET', '/mobile/my-orders?page=$page&limit=$limit');

  Future<Map<String, dynamic>> myOrder(String id) =>
      sendRaw('GET', '/mobile/orders/$id');

  Future<Map<String, dynamic>> recordDeliveryEvent(Map<String, dynamic> body) =>
      sendRaw('POST', '/deliveries/events', body: body);

  Future<Map<String, dynamic>> changeOrderStatus(
    String id,
    String status,
    int version, {
    String? reasonCode,
  }) =>
      sendRaw('POST', '/orders/$id/status', body: {
        'status': status,
        'version': version,
        if (reasonCode != null) 'reasonCode': reasonCode,
      });

  Future<Map<String, dynamic>> listMessages(String orderId, {int page = 1, int limit = 50}) =>
      sendRaw('GET', '/messages/orders/$orderId?page=$page&limit=$limit');

  Future<Map<String, dynamic>> sendMessage(Map<String, dynamic> body) =>
      sendRaw('POST', '/messages', body: body);

  Future<Map<String, dynamic>> createUploadSession(Map<String, dynamic> body) =>
      sendRaw('POST', '/documents/upload-session', body: body);

  Future<Map<String, dynamic>> completeUpload(String id, String checksum) =>
      sendRaw('POST', '/documents/$id/complete', body: {'checksum': checksum});

  Future<Map<String, dynamic>> syncPush(Map<String, dynamic> body) =>
      sendRaw('POST', '/sync/operations', body: body);

  Future<void> uploadFile(String id, List<int> bytes) async {
    final uri = _uri('/documents/$id/upload');
    final req = http.MultipartRequest('PUT', uri)
      ..headers['Authorization'] = 'Bearer $_token'
      ..files.add(http.MultipartFile.fromBytes('file', bytes, filename: 'upload.bin'));
    final streamed = await req.send();
    if (streamed.statusCode < 200 || streamed.statusCode >= 300) {
      throw ApiException('Upload failed (${streamed.statusCode})', status: streamed.statusCode);
    }
  }
}