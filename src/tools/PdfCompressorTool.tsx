import { useEffect, useState } from "react";
import {
  FileArchive,
  FileText,
  RotateCcw,
  ShieldCheck,
  Zap,
} from "lucide-react";
import type { Tool } from "../data/tools";
import { compressPdf, getPdfInfo } from "../lib/pdf";
import { cn, downloadBlob, formatBytes } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import {
  FileRow,
  OutputBlock,
  Panel,
  PanelHeader,
  Workbench,
} from "../components/ToolWorkspace";
import { Alert, Button, Progress } from "../components/ui";
import { useToast } from "../components/Toast";

const modes = [
  { id: "light", label: "Light", quality: 0.8, scale: 1.8, note: "Best quality · ~20–40% smaller" },
  { id: "balanced", label: "Balanced", quality: 0.62, scale: 1.5, note: "Recommended · ~40–65% smaller" },
  { id: "strong", label: "Strong", quality: 0.42, scale: 1.2, note: "Smallest file · text may soften" },
] as const;

export function PdfCompressorTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<{ pages: number; width: number; height: number } | null>(null);
  const [mode, setMode] = useState<(typeof modes)[number]["id"]>("balanced");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; pages: number } | null>(null);
  const [error, setError] = useState("");
  const toast = useToast();
  const selectedMode = modes.find((item) => item.id === mode) ?? modes[1];

  useEffect(() => {
    setResult(null);
    setError("");
    if (!file) {
      setInfo(null);
      return;
    }
    let cancelled = false;
    getPdfInfo(file)
      .then((data) => {
        if (!cancelled) setInfo(data);
      })
      .catch((pdfError) => {
        if (!cancelled) {
          setError(pdfError instanceof Error ? pdfError.message : "Could not read PDF.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [file, mode]);

  const process = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(0);
    setError("");
    setResult(null);
    try {
      const output = await compressPdf(
        file,
        selectedMode.quality,
        selectedMode.scale,
        (done, total) => setProgress((done / total) * 100),
      );
      setResult({ blob: output.blob, pages: output.pages });
      toast("PDF compressed successfully.");
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Compression failed.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setInfo(null);
    setResult(null);
    setError("");
  };

  const reduction = result && file ? Math.round((1 - result.blob.size / file.size) * 100) : null;

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Source PDF" : "Add a PDF"}
            subtitle={info ? `${info.pages} pages · ${formatBytes(file?.size ?? 0)}` : undefined}
            action={
              file ? (
                <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset}>
                  Clear
                </Button>
              ) : undefined
            }
          />
          {!file ? (
            <FileDropzone
              onFiles={(files) => setFile(files[0] ?? null)}
              accept="application/pdf,.pdf"
              title="Drop a PDF to compress"
              hint="PDF · max 150 MB · processed locally"
              actionLabel="Choose PDF"
            />
          ) : (
            <>
              <div className="pdf-source-card">
                <span className="pdf-source-icon"><FileText size={26} /></span>
                <div className="pdf-source-copy">
                  <strong>{file.name}</strong>
                  <span>{formatBytes(file.size)}</span>
                </div>
                <span className="pdf-source-pages">
                  {info ? `${info.pages} pages` : "Reading…"}
                </span>
              </div>
              <div className="file-list">
                <FileRow name={file.name} size={file.size} onRemove={reset} icon="pdf" />
              </div>
              <div className="pdf-compression-visual">
                <div>
                  <span>Original</span>
                  <strong>{formatBytes(file.size)}</strong>
                  <div className="pdf-size-bar"><span style={{ width: "100%" }} /></div>
                </div>
                {result && (
                  <div className="is-after">
                    <span>Compressed</span>
                    <strong>{formatBytes(result.blob.size)}</strong>
                    <div className="pdf-size-bar">
                      <span style={{ width: `${Math.max(4, (result.blob.size / file.size) * 100)}%` }} />
                    </div>
                  </div>
                )}
              </div>
              <Alert tone="info" icon={ShieldCheck}>
                Pages are rasterized at your selected quality. Text remains readable,
                but it is no longer selectable in the compressed file.
              </Alert>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Compression level"
            subtitle="Pick a balance between size and clarity."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <div className="mode-list">
              {modes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cn("mode-card", mode === item.id && "is-active")}
                  onClick={() => {
                    setMode(item.id);
                    setResult(null);
                  }}
                >
                  <span className="mode-radio" />
                  <span className="mode-copy">
                    <strong>{item.label}</strong>
                    <span>{item.note}</span>
                  </span>
                  {item.id === "balanced" && <span className="mode-badge">Best value</span>}
                </button>
              ))}
            </div>

            <div className="setting-summary">
              <span><FileArchive size={15} /> {info?.pages ?? "—"} pages</span>
              <span><Zap size={15} /> {Math.round(selectedMode.quality * 100)}% page quality</span>
            </div>

            {processing && <Progress value={progress} label="Compressing PDF pages" />}
            {error && <Alert tone="error">{error}</Alert>}
            {result && reduction !== null && (
              <Alert tone={reduction > 0 ? "success" : "info"}>
                <strong>
                  {reduction > 0 ? `${reduction}% smaller` : "The compressed file is larger"}
                </strong>
                <span className="block">
                  {reduction > 0
                    ? `${formatBytes(file?.size ?? 0)} → ${formatBytes(result.blob.size)}`
                    : "This PDF is already well optimized. Try Strong mode or keep the original."}
                </span>
              </Alert>
            )}

            <Button
              size="lg"
              fullWidth
              icon={FileArchive}
              onClick={process}
              loading={processing}
              disabled={!file || !info}
            >
              {processing ? "Compressing…" : "Compress PDF"}
            </Button>
            <p className="settings-footnote">
              Password-protected or highly complex PDFs may not compress as expected.
            </p>
          </div>
        </Panel>
      </Workbench>

      {result && (
        <OutputBlock
          filename={`${file?.name.replace(/\.pdf$/i, "") ?? "document"}-compressed.pdf`}
          size={result.blob.size}
          beforeSize={file?.size}
          title="Compressed PDF ready"
          onDownload={() =>
            downloadBlob(
              result.blob,
              `${file?.name.replace(/\.pdf$/i, "") ?? "document"}-compressed.pdf`,
            )
          }
          onReset={reset}
          preview={
            <div className="pdf-result">
              <div className="pdf-result-doc">
                <span className="pdf-icon"><FileArchive size={24} /></span>
                <div>
                  <strong>{result.pages} pages compressed</strong>
                  <span>{formatBytes(result.blob.size)} · ready to download</span>
                </div>
              </div>
              <div className="pdf-result-stats">
                <span><small>Original</small><strong>{formatBytes(file?.size ?? 0)}</strong></span>
                <span><small>Compressed</small><strong>{formatBytes(result.blob.size)}</strong></span>
                <span><small>Saved</small><strong>{reduction !== null && reduction > 0 ? `${reduction}%` : "—"}</strong></span>
              </div>
            </div>
          }
        />
      )}
    </>
  );
}
