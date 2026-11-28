import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

class LocalDb {
  LocalDb._();
  static final LocalDb instance = LocalDb._();

  Database? _db;

  // Web fallback (no sqflite on web): in-memory stores.
  final Map<String, String> _memMeta = {};
  final List<Map<String, Object?>> _memOrders = [];
  final List<Map<String, Object?>> _memOutbox = [];
  final List<Map<String, Object?>> _memMessages = [];

  Future<Database> get db async {
    if (_db != null) return _db!;
    final path = p.join(await getDatabasesPath(), 'mandob_go.db');
    _db = await openDatabase(
      path,
      version: 1,
      onCreate: (d, v) async {
        await d.execute('''
          CREATE TABLE orders (
            id TEXT PRIMARY KEY, orderNumber TEXT, customerName TEXT,
            customerPhone TEXT, address TEXT, status TEXT, version INTEGER,
            tripNumber TEXT, sequenceOrder INTEGER, notes TEXT, updatedAt TEXT
          )
        ''');
        await d.execute('''
          CREATE TABLE outbox (
            id TEXT PRIMARY KEY, method TEXT, path TEXT, body TEXT,
            syncStatus TEXT, deviceSequence INTEGER, lastError TEXT, createdAt TEXT
          )
        ''');
        await d.execute('''
          CREATE TABLE messages (
            id TEXT PRIMARY KEY, orderId TEXT, messageType TEXT, content TEXT,
            clientCreatedAt TEXT, syncStatus TEXT
          )
        ''');
        await d.execute('CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT)');
      },
    );
    return _db!;
  }

  Future<void> setMeta(String key, String value) async {
    if (kIsWeb) {
      _memMeta[key] = value;
      return;
    }
    final d = await db;
    await d.insert('meta', {'key': key, 'value': value},
        conflictAlgorithm: ConflictAlgorithm.replace);
  }

  Future<String?> getMeta(String key) async {
    if (kIsWeb) return _memMeta[key];
    final d = await db;
    final rows = await d.query('meta', where: 'key = ?', whereArgs: [key]);
    return rows.isEmpty ? null : rows.first['value'] as String?;
  }

  Future<void> replaceOrders(List<Map<String, Object?>> orders) async {
    if (kIsWeb) {
      _memOrders
        ..clear()
        ..addAll(orders);
      return;
    }
    final d = await db;
    await d.transaction((tx) async {
      await tx.delete('orders');
      for (final o in orders) {
        await tx.insert('orders', o, conflictAlgorithm: ConflictAlgorithm.replace);
      }
    });
  }

  Future<List<Map<String, Object?>>> getOrders() async {
    if (kIsWeb) {
      final list = [..._memOrders];
      list.sort((a, b) => (a['sequenceOrder'] as int? ?? 0)
          .compareTo(b['sequenceOrder'] as int? ?? 0));
      return list;
    }
    final d = await db;
    return d.query('orders', orderBy: 'sequenceOrder ASC');
  }

  Future<Map<String, Object?>?> getOrder(String id) async {
    if (kIsWeb) {
      for (final o in _memOrders) {
        if (o['id'] == id) return o;
      }
      return null;
    }
    final d = await db;
    final rows = await d.query('orders', where: 'id = ?', whereArgs: [id]);
    return rows.isEmpty ? null : rows.first;
  }

  Future<void> updateOrderStatus(String id, String status) async {
    if (kIsWeb) {
      final o = await getOrder(id);
      if (o != null) o['status'] = status;
      return;
    }
    final d = await db;
    await d.update('orders', {'status': status, 'updatedAt': DateTime.now().toIso8601String()},
        where: 'id = ?', whereArgs: [id]);
  }

  Future<int> enqueue(Map<String, Object?> op) async {
    if (kIsWeb) {
      _memOutbox.add(op);
      return _memOutbox.length;
    }
    final d = await db;
    return d.insert('outbox', op, conflictAlgorithm: ConflictAlgorithm.replace);
  }

  Future<List<Map<String, Object?>>> pendingOutbox() async {
    if (kIsWeb) {
      return _memOutbox
          .where((o) => o['syncStatus'] == 'PENDING' || o['syncStatus'] == 'RETRY')
          .toList();
    }
    final d = await db;
    return d.query('outbox',
        where: 'syncStatus IN (?, ?)',
        whereArgs: ['PENDING', 'RETRY'],
        orderBy: 'deviceSequence ASC');
  }

  Future<int> pendingCount() async {
    if (kIsWeb) return (await pendingOutbox()).length;
    final d = await db;
    final rows = await d.rawQuery(
        "SELECT COUNT(*) as c FROM outbox WHERE syncStatus IN ('PENDING','RETRY')");
    return (rows.first['c'] as int?) ?? 0;
  }

  Future<void> markOutbox(String id, String status, [String? error]) async {
    if (kIsWeb) {
      for (final o in _memOutbox) {
        if (o['id'] == id) {
          o['syncStatus'] = status;
          o['lastError'] = error;
        }
      }
      return;
    }
    final d = await db;
    await d.update('outbox', {'syncStatus': status, 'lastError': error},
        where: 'id = ?', whereArgs: [id]);
  }

  Future<void> addMessage(Map<String, Object?> msg) async {
    if (kIsWeb) {
      _memMessages.add(msg);
      return;
    }
    final d = await db;
    await d.insert('messages', msg, conflictAlgorithm: ConflictAlgorithm.replace);
  }

  Future<List<Map<String, Object?>>> getMessages(String orderId) async {
    if (kIsWeb) {
      return _memMessages.where((m) => m['orderId'] == orderId).toList();
    }
    final d = await db;
    return d.query('messages',
        where: 'orderId = ?', whereArgs: [orderId], orderBy: 'clientCreatedAt ASC');
  }
}