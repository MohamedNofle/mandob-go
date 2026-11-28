import 'package:crypto/crypto.dart';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../api.dart';
import '../services/local_db.dart';
import '../services/sync_service.dart';

class OrderDetailScreen extends StatefulWidget {
  const OrderDetailScreen({super.key, required this.order});
  final Map<String, Object?> order;

  @override
  State<OrderDetailScreen> createState() => _OrderDetailScreenState();
}

class _OrderDetailScreenState extends State<OrderDetailScreen> {
  final _sync = SyncService(api);
  final _note = TextEditingController();
  final _msg = TextEditingController();
  Map<String, Object?>? _order;
  List<Map<String, Object?>> _messages = [];
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _order = widget.order;
    _loadMessages();
  }

  int get _version {
    final v = _order?['version'];
    return v is int ? v : int.tryParse('${v ?? 1}') ?? 1;
  }

  Future<void> _loadMessages() async {
    final id = _order?['id'] as String;
    final msgs = await LocalDb.instance.getMessages(id);
    if (!mounted) return;
    setState(() => _messages = msgs);
  }

  Future<void> _run(Future<void> Function() action) async {
    setState(() => _busy = true);
    try {
      await action();
      await _sync.pushOutbox();
      final refreshed = await LocalDb.instance.getOrder(_order!['id'] as String);
      if (refreshed != null) setState(() => _order = refreshed);
      await _loadMessages();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _confirmDelivered() => _run(() async {
        await _sync.enqueueDelivery(
          orderId: _order!['id'] as String,
          eventType: 'DELIVERED',
          notes: _note.text.trim().isEmpty ? null : _note.text.trim(),
        );
      });

  Future<void> _setStatus(String status) => _run(() async {
        await _sync.enqueue(
          method: 'POST',
          path: '/orders/${_order!['id']}/status',
          body: {'status': status, 'version': _version},
        );
        await LocalDb.instance.updateOrderStatus(_order!['id'] as String, status);
      });

  Future<void> _pickPhoto() async {
    final picker = ImagePicker();
    final img = await picker.pickImage(source: ImageSource.camera);
    if (img == null) return;
    await _run(() async {
      final bytes = await img.readAsBytes();
      final checksum = sha256.convert(bytes).toString();
      final session = await api.createUploadSession({
        'fileName': img.name,
        'mimeType': 'image/jpeg',
        'fileSize': bytes.length,
        'orderId': _order!['id'],
      });
      final id = session['data']['id'] as String;
      await api.uploadFile(id, bytes);
      await api.completeUpload(id, checksum);
    });
  }

  Future<void> _sendMessage() async {
    final text = _msg.text.trim();
    if (text.isEmpty) return;
    _msg.clear();
    await _run(() => _sync.enqueueMessage(orderId: _order!['id'] as String, content: text));
  }

  @override
  Widget build(BuildContext context) {
    final o = _order!;
    final status = o['status']?.toString() ?? '';
    return Scaffold(
      appBar: AppBar(title: Text(o['orderNumber']?.toString() ?? 'Order')),
      body: _busy
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(o['customerName']?.toString() ?? '',
                                  style: const TextStyle(
                                      fontSize: 18, fontWeight: FontWeight.bold)),
                            ),
                            Chip(label: Text(status)),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(o['customerPhone']?.toString() ?? ''),
                        Text(o['address']?.toString() ?? ''),
                        if ((o['notes']?.toString() ?? '').isNotEmpty)
                          Text('Notes: ${o['notes']}'),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _note,
                  decoration: const InputDecoration(labelText: 'Delivery note (optional)'),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    FilledButton.icon(
                      onPressed: _confirmDelivered,
                      icon: const Icon(Icons.check),
                      label: const Text('Confirm Delivered'),
                    ),
                    OutlinedButton(
                      onPressed: () => _setStatus('REJECTED'),
                      child: const Text('Reject'),
                    ),
                    OutlinedButton(
                      onPressed: () => _setStatus('POSTPONED'),
                      child: const Text('Postpone'),
                    ),
                    OutlinedButton.icon(
                      onPressed: _pickPhoto,
                      icon: const Icon(Icons.photo_camera),
                      label: const Text('Photo'),
                    ),
                  ],
                ),
                const Divider(height: 32),
                const Text('Chat', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                ..._messages.map((m) => Align(
                      alignment: Alignment.centerLeft,
                      child: Container(
                        margin: const EdgeInsets.symmetric(vertical: 3),
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: Theme.of(context).cardColor,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(m['content']?.toString() ?? ''),
                      ),
                    )),
                if (_messages.isEmpty) const Text('No messages', style: TextStyle(color: Colors.grey)),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _msg,
                        decoration: const InputDecoration(hintText: 'Message supervisor'),
                      ),
                    ),
                    IconButton(onPressed: _sendMessage, icon: const Icon(Icons.send)),
                  ],
                ),
              ],
            ),
    );
  }
}