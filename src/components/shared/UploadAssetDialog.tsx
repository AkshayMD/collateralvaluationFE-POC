import React, { useRef, useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { Upload, FileSpreadsheet, ArrowLeft, ChevronLeft, ChevronRight, CheckCircle2, AlertCircle, Download } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/shared/components/ui/dialog/dialog';
import { Button } from '@/shared/components/ui/button';
import { bulkUploadAssetsStream, type AssetUploadRow, type BulkUploadProgressEvent } from '../../services/api/assetService';

const PAGE_SIZE = 10;

const HEADER_MAP: Record<string, string> = {
  // Required
  'asset id':               'asset_id',
  'assetid':                'asset_id',
  'asset_id':               'asset_id',
  'collateral id':          'asset_id',
  'collateralid':           'asset_id',
  'collateral_id':          'asset_id',
  'asset type':             'asset_type',
  'assettype':              'asset_type',
  'asset_type':             'asset_type',
  'ltv ratio':              'ltv_ratio',
  'ltvratio':               'ltv_ratio',
  'ltv_ratio':              'ltv_ratio',
  'ltv%':                   'ltv_ratio',
  'ltv':                    'ltv_ratio',
  'last valuation amount':  'last_valuation_amount',
  'lastvaluationamount':    'last_valuation_amount',
  'last_valuation_amount':  'last_valuation_amount',
  'valuation amount':       'last_valuation_amount',
  'valuationamount':        'last_valuation_amount',
  'last valuation date':    'last_valuation_date',
  'lastvaluationdate':      'last_valuation_date',
  'last_valuation_date':    'last_valuation_date',
  'next valuation date':    'next_valuation_date',
  'nextvaluationdate':      'next_valuation_date',
  'next_valuation_date':    'next_valuation_date',
  'status':                 'status',
  'collateral status':      'asset_status',
  'collateralstatus':       'asset_status',
  'collateral_status':      'asset_status',
  // Optional extended
  'rm code':                'rm_code',
  'rmcode':                 'rm_code',
  'rm_code':                'rm_code',
  'borrower id':            'borrower_id',
  'borrowerid':             'borrower_id',
  'borrower_id':            'borrower_id',
  'borrower cif':           'borrower_cif',
  'borrowercif':            'borrower_cif',
  'borrower_cif':           'borrower_cif',
  'borrower name':          'borrower_name',
  'borrowername':           'borrower_name',
  'borrower_name':          'borrower_name',
  'facility id':            'facility_id',
  'facilityid':             'facility_id',
  'facility_id':            'facility_id',
  'facility amount':        'facility_amount',
  'facilityamount':         'facility_amount',
  'facility_amount':        'facility_amount',
  'outstanding':                'outstanding',
  'outstanding amount':         'outstanding',
  'outstandingamount':          'outstanding',
  'outstanding_amount':         'outstanding',
  'collateral percentage':      'collateral_percentage',
  'collateralpercentage':       'collateral_percentage',
  'collateral_percentage':      'collateral_percentage',
};

const REQUIRED_KEYS = [
  'asset_id',
  'asset_type',
  'ltv_ratio',
  'last_valuation_amount',
  'last_valuation_date',
  'next_valuation_date',
  'status',
];

const OPTIONAL_KEYS = [
  'rm_code',
  'borrower_id',
  'borrower_cif',
  'borrower_name',
  'facility_id',
  'facility_amount',
  'outstanding',
  'asset_status',
  'collateral_percentage',
];

const COLUMN_LABELS: Record<string, string> = {
  asset_id:              'Asset ID',
  asset_type:            'Asset Type',
  ltv_ratio:             'LTV Ratio',
  last_valuation_amount: 'Last Val. Amount',
  last_valuation_date:   'Last Val. Date',
  next_valuation_date:   'Next Val. Date',
  status:                'Status',
  rm_code:               'RM Code',
  borrower_id:           'Borrower ID',
  borrower_cif:          'Borrower CIF',
  borrower_name:         'Borrower Name',
  facility_id:           'Facility ID',
  facility_amount:       'Facility Amount',
  outstanding:           'Outstanding',
  asset_status:           'Collateral Status',
  collateral_percentage:  'Collateral %',
};

const DATE_KEYS = new Set(['last_valuation_date', 'next_valuation_date']);

/**
 * Normalise a raw cell value to YYYY-MM-DD.
 * Handles:
 *   JS Date object  → from xlsx cellDates:true
 *   YYYY-MM-DD      → already correct
 *   M/D/YYYY        → 7/29/2025
 *   M/D/YY          → 12/09/25  (treated as 20YY)
 */
function normaliseDate(raw: unknown): string {
  if (!raw) return '';
  // JS Date object (produced by xlsx cellDates:true + raw:true)
  if (raw instanceof Date) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const d = String(raw.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(raw).trim();
  if (!s) return s;
  // Already ISO
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // M/D/YYYY or M/D/YY
  const parts = s.split('/');
  if (parts.length === 3) {
    let [a, b, c] = parts.map((p) => p.trim());
    if (c.length === 2) c = `20${c}`;
    const month = a.padStart(2, '0');
    const day   = b.padStart(2, '0');
    return `${c}-${month}-${day}`;
  }
  return s;
}

function normaliseRow(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    const mapped = HEADER_MAP[k.trim().toLowerCase()];
    if (mapped) out[mapped] = DATE_KEYS.has(mapped) ? normaliseDate(v) : v;
  }
  return out;
}

type Step = 'pick' | 'preview' | 'uploading' | 'success' | 'error';

type LogEntry = {
  index: number;
  asset_id: string;
  action: 'created' | 'updated' | 'error';
  message?: string;
};

type DoneSummary = {
  created: number;
  updated: number;
  failed: { row: number; asset_id: string; error: string }[];
};

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

export function UploadAssetDialog({ open, onClose, onSuccess }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<Step>('pick');
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [page, setPage] = useState(1);

  // Real progress driven by SSE
  const [processed, setProcessed] = useState(0);
  const [total, setTotal] = useState(0);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [doneSummary, setDoneSummary] = useState<DoneSummary | null>(null);

  const progress = total > 0 ? Math.round((processed / total) * 100) : 0;

  const totalPages = Math.ceil(rows.length / PAGE_SIZE);
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Auto-scroll log to bottom as entries arrive
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [log.length]);

  // Abort stream on unmount
  useEffect(() => () => { abortRef.current?.abort(); }, []);

  function reset() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStep('pick');
    setFile(null);
    setHeaders([]);
    setRows([]);
    setErrorMsg('');
    setPage(1);
    setProcessed(0);
    setTotal(0);
    setLog([]);
    setDoneSummary(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  function handleClose() {
    reset();
    onClose();
  }

  function downloadSample() {
    const sampleRows = [
      {
        'Asset ID':               'COLL-001',
        'Asset Type':             'Gold',
        'LTV Ratio':              79.46,
        'Last Valuation Amount':  12500000,
        'Last Valuation Date':    '2025-12-09',
        'Next Valuation Date':    '2026-07-27',
        'Status':                 'Active',
        'RM Code':                'RM-12',
        'Borrower ID':            'BW-001',
        'Borrower CIF':           'CIF-00123',
        'Borrower Name':          'Rajesh Textiles Ltd',
        'Facility ID':            'FAC-001',
        'Facility Amount':        10000000,
        'Outstanding Amount':     9932311,
        'Collateral Status':      'Perfected',
        'Collateral Percentage':  70,
      },
      {
        'Asset ID':               'COLL-002',
        'Asset Type':             'Gold',
        'LTV Ratio':              69.17,
        'Last Valuation Amount':  625000,
        'Last Valuation Date':    '2025-12-09',
        'Next Valuation Date':    '2026-06-18',
        'Status':                 'Active',
        'RM Code':                'RM-13',
        'Borrower ID':            'BW-003',
        'Borrower CIF':           'CIF-00124',
        'Borrower Name':          'Sharma Steel Pvt Ltd',
        'Facility ID':            'FAC-003',
        'Facility Amount':        500000,
        'Outstanding Amount':     432311,
        'Collateral Status':      'Under Deferral',
        'Collateral Percentage':  80,
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleRows);

    // Column widths
    ws['!cols'] = [
      { wch: 14 }, { wch: 20 }, { wch: 10 }, { wch: 22 }, { wch: 20 },
      { wch: 20 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 14 },
      { wch: 24 }, { wch: 12 }, { wch: 16 }, { wch: 18 }, { wch: 18 }, { wch: 20 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Assets');
    XLSX.writeFile(wb, 'asset_upload_template.xlsx');
  }

  function parseFile(f: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        // cellDates:true converts date serial numbers to JS Date objects.
        // raw:true reads actual numeric values instead of the Excel display-formatted
        // string (e.g. avoids "85" instead of 8582352.5 for Indian-locale formatted cells).
        const wb = XLSX.read(data, { type: 'array', cellDates: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const parsed: Record<string, unknown>[] = XLSX.utils.sheet_to_json(ws, {
          defval: '',
          raw: true,
        });
        if (parsed.length === 0) {
          setErrorMsg('The spreadsheet appears to be empty.');
          return;
        }
        const normalised = parsed.map(normaliseRow);
        const missing = REQUIRED_KEYS.filter((k) => !(k in normalised[0]));
        if (missing.length > 0) {
          setErrorMsg(`Missing required columns: ${missing.join(', ')}`);
          return;
        }
        const presentOptional = OPTIONAL_KEYS.filter((k) => k in normalised[0]);
        setHeaders([...REQUIRED_KEYS, ...presentOptional]);
        setRows(normalised);
        setPage(1);
        setStep('preview');
      } catch {
        setErrorMsg('Could not parse the file. Make sure it is a valid Excel file.');
      }
    };
    reader.readAsArrayBuffer(f);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    if (!selected) return;
    setErrorMsg('');
    setFile(selected);
    parseFile(selected);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const dropped = e.dataTransfer.files[0];
    if (!dropped || !isExcel(dropped)) {
      setErrorMsg('Only .xlsx or .xls files are accepted.');
      return;
    }
    setErrorMsg('');
    setFile(dropped);
    parseFile(dropped);
  }

  async function handleUpload() {
    setStep('uploading');
    setErrorMsg('');
    setProcessed(0);
    setTotal(rows.length);
    setLog([]);
    setDoneSummary(null);

    const controller = new AbortController();
    abortRef.current = controller;

    const handleEvent = (event: BulkUploadProgressEvent) => {
      if (event.type === 'progress') {
        setProcessed(event.processed);
        setLog((prev) => [
          ...prev,
          { index: event.processed, asset_id: event.asset_id, action: event.action },
        ]);
      } else if (event.type === 'error') {
        setProcessed(event.processed);
        setLog((prev) => [
          ...prev,
          { index: event.processed, asset_id: event.asset_id, action: 'error', message: event.message },
        ]);
      } else if (event.type === 'done') {
        const summary = { created: event.created, updated: event.updated, failed: event.failed };
        setDoneSummary(summary);
        setProcessed(rows.length);
        const allFailed = event.created === 0 && event.updated === 0;
        setTimeout(() => {
          setStep('success');
          if (!allFailed) onSuccess?.();
        }, 600);
      }
    };

    try {
      await bulkUploadAssetsStream(
        rows as AssetUploadRow[],
        handleEvent,
        controller.signal
      );
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setStep('error');
      setErrorMsg(err?.message ?? 'Upload failed. Please try again.');
    }
  }

  const dialogWidth =
    step === 'preview' ? 'w-[95vw] max-w-[95vw]'
    : step === 'uploading' || step === 'success' ? 'max-w-lg'
    : 'max-w-md';

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent className={dialogWidth}>
        <DialogHeader>
          <DialogTitle>
            {step === 'preview' ? `Preview — ${file?.name}` : 'Upload Assets'}
          </DialogTitle>
        </DialogHeader>

        {/* ── Step 1: Pick file ── */}
        {(step === 'pick' || step === 'error') && (
          <>
            <div
              className="mt-2 flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-muted-foreground/30 px-6 py-10 text-center transition-colors hover:border-muted-foreground/60 cursor-pointer"
              onClick={() => inputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
            >
              <FileSpreadsheet className="size-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Drag &amp; drop or{' '}
                <span className="text-primary underline underline-offset-2">browse</span>
              </p>
              <p className="text-xs text-muted-foreground">.xlsx or .xls files only</p>
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
            {errorMsg && <p className="text-sm text-red-600">{errorMsg}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" className="gap-1.5" onClick={downloadSample}>
                <Download className="size-4" />
                Download Sample
              </Button>
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
            </DialogFooter>
          </>
        )}

        {/* ── Step 2: Preview table with pagination ── */}
        {step === 'preview' && (
          <>
            <div className="rounded-md border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted border-b">
                      <th className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground w-10">#</th>
                      {headers.map((h) => (
                        <th key={h} className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                          {COLUMN_LABELS[h] ?? h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((row, i) => {
                      const globalIndex = (page - 1) * PAGE_SIZE + i + 1;
                      return (
                        <tr key={i} className="border-b last:border-0 hover:bg-muted/40 transition-colors">
                          <td className="px-3 py-2 text-xs text-muted-foreground">{globalIndex}</td>
                          {headers.map((h) => (
                            <td key={h} className="px-3 py-2 whitespace-nowrap">
                              {String(row[h] ?? '')}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between pt-1 text-sm">
              <span className="text-muted-foreground">
                {rows.length} row{rows.length !== 1 ? 's' : ''} total
                {totalPages > 1 && ` · page ${page} of ${totalPages}`}
              </span>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <Button type="button" variant="outline" size="icon" className="h-7 w-7" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                    <ChevronLeft className="size-4" />
                  </Button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                    .reduce<(number | '…')[]>((acc, p, idx, arr) => {
                      if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push('…');
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((p, idx) =>
                      p === '…' ? (
                        <span key={`ellipsis-${idx}`} className="px-1 text-muted-foreground">…</span>
                      ) : (
                        <Button key={p} type="button" variant={p === page ? 'default' : 'outline'} size="icon" className="h-7 w-7 text-xs" onClick={() => setPage(p as number)}>
                          {p}
                        </Button>
                      )
                    )}
                  <Button type="button" variant="outline" size="icon" className="h-7 w-7" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" className="gap-1.5" onClick={reset}>
                <ArrowLeft className="size-4" />
                Back
              </Button>
              <Button type="button" className="gap-1.5" onClick={handleUpload}>
                <Upload className="size-4" />
                Upload {rows.length} rows
              </Button>
            </DialogFooter>
          </>
        )}

        {/* ── Uploading: real SSE progress ── */}
        {step === 'uploading' && (
          <div className="flex flex-col gap-5 py-4">
            {/* Label row */}
            <div className="flex items-center justify-between text-sm font-medium">
              <span className="text-foreground truncate pr-2">
                Processing {processed} of {total} records…
              </span>
              <span className="tabular-nums text-primary shrink-0">{progress}%</span>
            </div>

            {/* Progress bar */}
            <div className="relative h-4 w-full overflow-hidden rounded-full bg-muted -mt-3">
              <div
                className="h-full rounded-full bg-primary transition-all duration-200 ease-out"
                style={{ width: `${progress}%` }}
              />
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.25) 50%, transparent 100%)',
                  backgroundSize: '200% 100%',
                  animation: 'shimmer 1.4s infinite linear',
                }}
              />
            </div>

            {/* Live log */}
            <div className="hidden rounded-md border bg-muted/30 p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Upload Log
              </p>
              <div className="max-h-52 overflow-y-auto space-y-1 font-mono text-xs">
                {log.map((entry) => (
                  <div key={entry.index} className="flex gap-2 items-start">
                    <span className="shrink-0 text-primary/70">
                      [{String(entry.index).padStart(3, '0')}]
                    </span>
                    {entry.action === 'error' ? (
                      <span className="text-red-500 truncate">
                        {entry.asset_id} — {entry.message}
                      </span>
                    ) : (
                      <span className={entry.action === 'created' ? 'text-green-600' : 'text-muted-foreground'}>
                        <span className="font-medium">{entry.asset_id}</span>
                        {' '}
                        <span className="opacity-70">({entry.action})</span>
                      </span>
                    )}
                  </div>
                ))}
                <div ref={logEndRef} />
              </div>
            </div>
          </div>
        )}

        {/* ── Success / partial-failure summary ── */}
        {step === 'success' && doneSummary && (() => {
          const allFailed = doneSummary.created === 0 && doneSummary.updated === 0;
          const partialFail = !allFailed && doneSummary.failed.length > 0;
          return (
            <>
              <div className="flex flex-col items-center gap-3 py-4">
                {allFailed ? (
                  <AlertCircle className="size-12 text-red-500" />
                ) : (
                  <CheckCircle2 className="size-12 text-green-500" />
                )}
                <p className="text-base font-semibold text-foreground">
                  {allFailed ? 'Upload Failed' : partialFail ? 'Upload Partially Complete' : 'Upload Complete'}
                </p>
                <div className="flex gap-4 text-sm">
                  {doneSummary.created > 0 && (
                    <span className="text-green-600 font-medium">{doneSummary.created} created</span>
                  )}
                  {doneSummary.updated > 0 && (
                    <span className="text-foreground font-medium">{doneSummary.updated} updated</span>
                  )}
                  {doneSummary.failed.length > 0 && (
                    <span className="text-red-500 font-medium">{doneSummary.failed.length} failed</span>
                  )}
                </div>
                {doneSummary.failed.length > 0 && (
                  <div className="w-full rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700 space-y-1 max-h-40 overflow-y-auto">
                    <p className="font-semibold mb-1 flex items-center gap-1">
                      <AlertCircle className="size-3" /> Failed rows
                    </p>
                    {doneSummary.failed.map((f) => (
                      <div key={f.row}>Row {f.row} ({f.asset_id}): {f.error}</div>
                    ))}
                  </div>
                )}
              </div>
              <DialogFooter>
                {allFailed && (
                  <Button type="button" variant="outline" onClick={reset}>
                    Try Again
                  </Button>
                )}
                <Button type="button" onClick={handleClose}>
                  Close
                </Button>
              </DialogFooter>
            </>
          );
        })()}
      </DialogContent>

      <style>{`
        @keyframes shimmer {
          0%   { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </Dialog>
  );
}

function isExcel(f: File) {
  return (
    f.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    f.type === 'application/vnd.ms-excel' ||
    f.name.endsWith('.xlsx') ||
    f.name.endsWith('.xls')
  );
}
