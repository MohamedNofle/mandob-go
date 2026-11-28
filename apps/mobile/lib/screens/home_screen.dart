import 'package:flutter/material.dart';
import '../api.dart';
import '../services/local_db.dart';
import '../services/sync_service.dart';
import 'login_screen.dart';
import 'order_detail_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _sync = SyncService(api);
  SyncState _state = SyncState.idle;
  List<Map<String, Object?>> _orders = [];
  int _pending = 0;
  bool _busy = false;
  String _company = '';

  @override
  void initState() {
    super.initState();
    LocalDb.instance.getMeta('companyName').then((v) {
      if (mounted && v != null && v.isNotEmpty) setState(() => _company = v);
    });
    _refresh();
  }

  Future<void> _refresh() async {
    setState(() => _busy = true);
    final result = await _sync.syncNow();
    final orders = await LocalDb.instance.getOrders();
    final pending = await _sync.pendingCount();
    if (!mounted) return;
    setState(() {
      _state = result;
      _orders = orders;
      _pending = pending;
      _busy = false;
    });
  }

  Color get _syncColor {
    switch (_state) {
      case SyncState.idle:
        return Colors.green;
      case SyncState.syncing:
        return Colors.orange;
      case SyncState.offline:
        return Colors.redAccent;
      case SyncState.error:
        return Colors.deepOrange;
    }
  }

  String get _syncLabel {
    switch (_state) {
      case SyncState.idle:
        return 'Synced';
      case SyncState.syncing:
        return 'Syncing';
      case SyncState.offline:
        return 'Offline';
      case SyncState.error:
        return 'Error';
    }
  }

  @override
  Widget build(BuildContext context) {
    final delivered =
        _orders.where((o) => o['status'] == 'DELIVERED' || o['status'] == 'RETURNED').length;
    return Scaffold(
      appBar: AppBar(
        title: Text(_company.isEmpty ? 'My Orders' : '$_company · My Orders'),
        actions: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Row(
              children: [
                Icon(Icons.circle, size: 10, color: _syncColor),
                const SizedBox(width: 4),
                Text(_syncLabel, style: const TextStyle(fontSize: 12)),
              ],
            ),
          ),
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              final nav = Navigator.of(context);
              await LocalDb.instance.setMeta('token', '');
              api.setSession();
              nav.pushReplacement(
                MaterialPageRoute(builder: (_) => const LoginScreen()),
              );
            },
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: _busy ? null : _refresh,
        child: _busy
            ? const SizedBox(
                width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
            : const Icon(Icons.sync),
      ),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Wrap(
              spacing: 12,
              runSpacing: 12,
              children: [
                _stat('Assigned', _orders.length),
                _stat('Delivered', delivered),
                _stat('Pending Sync', _pending),
              ],
            ),
            const SizedBox(height: 16),
            if (_orders.isEmpty)
              const Center(child: Text('No assigned orders')),
            ..._orders.map((o) {
              final status = o['status']?.toString() ?? '';
              return Card(
                child: ListTile(
                  title: Text('${o['orderNumber']} — ${o['customerName']}'),
                  subtitle: Text(
                      '${o['address'] ?? ''}\nTrip ${o['tripNumber'] ?? ''} • #${o['sequenceOrder'] ?? ''}'),
                  isThreeLine: true,
                  trailing: Chip(label: Text(status)),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => OrderDetailScreen(order: o),
                    ),
                  ),
                ),
              );
            }),
          ],
        ),
      ),
    );
  }

  Widget _stat(String label, int value) {
    return Container(
      width: 110,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Theme.of(context).cardColor,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(color: Colors.grey, fontSize: 13)),
          const SizedBox(height: 6),
          Text('$value', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
        ],
      ),
    );
  }
}