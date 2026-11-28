import 'dart:convert';
import 'package:uuid/uuid.dart';
import 'api_client.dart';
import 'local_db.dart';

enum SyncState { idle, syncing, offline, error }

class SyncService {
  SyncService(this.api);
  final ApiClient api;
  final _uuid = const Uuid();

  Future<int> _nextSequence() async {
    final current = int.tryParse(await LocalDb.instance.getMeta('deviceSeq') ?? '0') ?? 0;
    final next = current + 1;
    await LocalDb.instance.setMeta('deviceSeq', '$next');
    return next;
  }

  Future<void> enqueue({
    required String method,
    required String path,
    Map<String, dynamic>? body,
  }) async {
    final seq = await _nextSequence();
    await LocalDb.instance.enqueue({
      'id': _uuid.v4(),
      'method': method,
      'path': path,
      'body': jsonEncode(body ?? {}),
      'syncStatus': 'PENDING',
      'deviceSequence': seq,
      'lastError': null,
      'createdAt': DateTime.now().toIso8601String(),
    });
  }

  Future<void> enqueueDelivery({
    required String orderId,
    String eventType = 'DELIVERED',
    String? notes,
  }) async {
    await enqueue(
      method: 'POST',
      path: '/deliveries/events',
      body: {
        'orderId': orderId,
        'eventType': eventType,
        'deviceEventAt': DateTime.now().toIso8601String(),
        'deviceSequence': await _nextSequence(),
        'idempotencyKey': _uuid.v4(),
        if (notes != null) 'notes': notes,
      },
    );
    await LocalDb.instance.updateOrderStatus(orderId, eventType);
  }

  Future<void> enqueueMessage({
    required String orderId,
    required String content,
  }) async {
    final id = _uuid.v4();
    final createdAt = DateTime.now().toIso8601String();
    await LocalDb.instance.addMessage({
      'id': id,
      'orderId': orderId,
      'messageType': 'TEXT',
      'content': content,
      'clientCreatedAt': createdAt,
      'syncStatus': 'PENDING',
    });
    await enqueue(
      method: 'POST',
      path: '/messages',
      body: {
        'orderId': orderId,
        'messageType': 'TEXT',
        'content': content,
        'clientCreatedAt': createdAt,
        'idempotencyKey': _uuid.v4(),
      },
    );
  }

  Future<int> pushOutbox() async {
    final pending = await LocalDb.instance.pendingOutbox();
    var ok = 0;
    for (final op in pending) {
      try {
        final body = jsonDecode(op['body'] as String) as Map<String, dynamic>;
        await api.sendRaw(op['method'] as String, op['path'] as String, body: body);
        await LocalDb.instance.markOutbox(op['id'] as String, 'ACKNOWLEDGED');
        ok++;
      } catch (e) {
        final status = e is ApiException && e.status == 409 ? 'CONFLICT' : 'RETRY';
        await LocalDb.instance.markOutbox(
          op['id'] as String,
          status,
          e.toString(),
        );
      }
    }
    return ok;
  }

  Future<void> pull() async {
    final ordersRes = await api.myOrders(page: 1, limit: 100);
    final items = (ordersRes['data'] as List<dynamic>);
    final rows = items.map((it) {
      final o = it['order'] as Map<String, dynamic>;
      return {
        'id': o['id'],
        'orderNumber': o['orderNumber'],
        'customerName': o['customerName'],
        'customerPhone': o['customerPhone'],
        'address': o['address'],
        'status': o['status'],
        'version': o['version'] is int ? o['version'] : int.tryParse('${o['version']}'),
        'tripNumber': it['tripNumber'],
        'sequenceOrder': it['sequenceOrder'],
        'notes': o['notes'],
        'updatedAt': DateTime.now().toIso8601String(),
      };
    }).toList();
    await LocalDb.instance.replaceOrders(rows);
  }

  Future<SyncState> syncNow() async {
    try {
      await pushOutbox();
      await pull();
      return SyncState.idle;
    } on ApiException catch (e) {
      if (e.status == 0) return SyncState.offline;
      return SyncState.error;
    } catch (_) {
      return SyncState.offline;
    }
  }

  Future<int> pendingCount() => LocalDb.instance.pendingCount();
}