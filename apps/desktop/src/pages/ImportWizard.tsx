import { useMemo, useState } from 'react';
import { api } from '../api/client';

interface ParsedRow {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  address: string;
}

const FIELD_ALIASES: Record<keyof ParsedRow, string[]> = {
  orderNumber: ['ordernumber', 'order', 'orderno', 'number', 'رقم'],
  customerName: ['customername', 'customer', 'name', 'الاسم'],
  customerPhone: ['customerphone', 'phone', 'mobile', 'الهاتف'],
  address: ['address', 'العنوان'],
};

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') field += c;
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export function ImportWizard({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, number | undefined>>({});
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function handleFile(file: File) {
    setError(null);
    setResult(null);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsv(String(reader.result ?? ''));
      if (parsed.length === 0) {
        setError('File is empty or not a valid CSV');
        return;
      }
      const head = parsed[0].map((h) => h.trim());
      setHeaders(head);
      setRows(parsed.slice(1));
      const auto: Record<string, number> = {};
      (Object.keys(FIELD_ALIASES) as (keyof ParsedRow)[]).forEach((field) => {
        const idx = head.findIndex((h) =>
          FIELD_ALIASES[field].includes(h.toLowerCase().replace(/\s+/g, '')),
        );
        if (idx >= 0) auto[field] = idx;
      });
      setMapping(auto);
    };
    reader.readAsText(file);
  }

  const mapped = useMemo<ParsedRow[]>(() => {
    return rows.map((r) => ({
      orderNumber: mapping.orderNumber !== undefined ? (r[mapping.orderNumber] ?? '').trim() : '',
      customerName:
        mapping.customerName !== undefined ? (r[mapping.customerName] ?? '').trim() : '',
      customerPhone:
        mapping.customerPhone !== undefined ? (r[mapping.customerPhone] ?? '').trim() : '',
      address: mapping.address !== undefined ? (r[mapping.address] ?? '').trim() : '',
    }));
  }, [rows, mapping]);

  const report = useMemo(() => {
    const seen = new Set<string>();
    let missing = 0;
    let duplicate = 0;
    mapped.forEach((r) => {
      if (!r.orderNumber || !r.customerName || !r.customerPhone || !r.address) missing++;
      if (seen.has(r.orderNumber)) duplicate++;
      seen.add(r.orderNumber);
    });
    return { total: mapped.length, missing, duplicate, valid: mapped.length - missing - duplicate };
  }, [mapped]);

  async function commit() {
    setError(null);
    setBusy(true);
    try {
      const job = await api.createImport({
        fileName,
        storageKey: `imports/${crypto.randomUUID()}/${fileName}`,
      });
      const res = await api.commitImport(job.id, mapped, mapping);
      setResult(
        `Committed: ${res.validRows ?? 0} valid, ${res.invalidRows ?? 0} invalid, ${res.duplicateRows ?? 0} duplicate.`,
      );
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  }

  const canCommit =
    report.total > 0 &&
    mapping.orderNumber !== undefined &&
    mapping.customerName !== undefined &&
    mapping.customerPhone !== undefined &&
    mapping.address !== undefined;

  return (
    <div className="modal">
      <div className="modal-card card">
        <div className="modal-head">
          <h3>CSV Import Wizard</h3>
          <button className="ghost" onClick={onClose}>
            Close
          </button>
        </div>

        {error && <div className="error">{error}</div>}
        {result && <div className="ok">{result}</div>}

        <label className="file-drop">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
          <span className="muted">Choose a CSV file (Excel: Save As CSV)</span>
        </label>

        {headers.length > 0 && (
          <>
            <h4>1. Map columns</h4>
            <div className="map-grid">
              {(Object.keys(FIELD_ALIASES) as (keyof ParsedRow)[]).map((field) => (
                <label key={field}>
                  {field}
                  <select
                    value={mapping[field] ?? ''}
                    onChange={(e) =>
                      setMapping((m) => ({
                        ...m,
                        [field]: e.target.value === '' ? undefined : Number(e.target.value),
                      }))
                    }
                  >
                    <option value="">— skip —</option>
                    {headers.map((h, i) => (
                      <option key={i} value={i}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            <h4>2. Preview & validation</h4>
            <div className="inline-stats">
              <span>Total: {report.total}</span>
              <span className="ok-text">Valid: {report.valid}</span>
              <span className="err-text">Missing: {report.missing}</span>
              <span className="err-text">Duplicate: {report.duplicate}</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Address</th>
                </tr>
              </thead>
              <tbody>
                {mapped.slice(0, 5).map((r, i) => (
                  <tr key={i}>
                    <td>{r.orderNumber || '—'}</td>
                    <td>{r.customerName || '—'}</td>
                    <td>{r.customerPhone || '—'}</td>
                    <td>{r.address || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h4>3. Commit</h4>
            <button disabled={!canCommit || busy} onClick={commit}>
              {busy ? 'Importing…' : `Import ${report.valid} valid rows`}
            </button>
            {!canCommit && <p className="muted">Map all four required columns to enable import.</p>}
          </>
        )}
      </div>
    </div>
  );
}
