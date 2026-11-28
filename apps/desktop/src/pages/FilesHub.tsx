import { useEffect, useState, type FormEvent } from 'react';
import { api, type DocumentRow } from '../api/client';

async function sha256(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function FilesHub() {
  const [docs, setDocs] = useState<DocumentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const res = await api.listDocuments();
      setDocs(res.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const form = e.currentTarget;
    const f = new FormData(form);
    const file = f.get('file') as File | null;
    if (!file) return;
    setBusy(true);
    try {
      const session = await api.createUploadSession({
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        fileSize: file.size,
      });
      await api.uploadDocument(session.id, file);
      const checksum = await sha256(file);
      await api.completeDocument(session.id, checksum);
      setMsg(`Uploaded ${file.name}`);
      form.reset();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await api.deleteDocument(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  return (
    <div className="stack">
      {error && <div className="error">{error}</div>}
      {msg && <div className="ok">{msg}</div>}

      <div className="grid">
        <div className="card">
          <h3>Documents</h3>
          <table>
            <thead>
              <tr>
                <th>File</th>
                <th>Type</th>
                <th>Status</th>
                <th>Uploaded</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id}>
                  <td>{d.fileName}</td>
                  <td>{d.mimeType}</td>
                  <td>
                    <span className="badge">{d.uploadStatus}</span>
                  </td>
                  <td>{new Date(d.createdAt).toLocaleString()}</td>
                  <td>
                    <button className="ghost" onClick={() => remove(d.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {docs.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted">
                    No documents
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3>Upload Document</h3>
          <form className="form" onSubmit={upload}>
            <label>
              File
              <input type="file" name="file" required />
            </label>
            <button type="submit" disabled={busy}>
              {busy ? 'Uploading…' : 'Upload'}
            </button>
          </form>
          <p className="muted">Images and documents are checksummed (SHA-256) before finalize.</p>
        </div>
      </div>
    </div>
  );
}
