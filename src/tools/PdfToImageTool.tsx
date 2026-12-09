import { useEffect, useMemo, useState } from "react";
import {
  FileText,
  ImageDown,
  Images,
  RotateCcw,
} from "lucide-react";
import type { Tool } from "../data/tools";
import { getPdfInfo, pdfToImages } from "../lib/pdf";
import { downloadBlob, formatBytes } from "../lib/utils";
import { downloadZip } from "../lib/zip";
import { FileDropzone } from "../components/FileDropzone";
import {
  FileRow,
  Panel,
  PanelHeader,
  ResultGallery,
  Workbench,
} from "../components/ToolWorkspace";
import {
  Alert,
  Button,
  Field,
  Progress,
  Segmented,
  Slider,
} from "../components/ui";
import { useToast } from "../components/Toast";

type PageResult = {
  name: string;
  blob: Blob;
  width: number;
  height: number;
  page: number;
};

export function PdfToImageTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<{ pages: number; width: number; height: number } | null>(null);
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [scale, setScale] = useState(2);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<PageResult[]>([]);
  const [error, setError] = useState("");
  const toast = useToast();

  useEffect(() => {
    setResults([]);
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
          setInfo(null);
          setError(
            pdfError instanceof Error ? pdfError.message : "Could not read this PDF.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  const items = useMemo(
    () =>
      results.map((result) => ({
        ...result,
        size: result.blob.size,
        url: URL.createObjectURL(result.blob),
        meta: `${result.width} × ${result.height}`,
      })),
    [results],
  );

  useEffect(() => () => items.forEach((item) => URL.revokeObjectURL(item.url)), [items]);

  const process = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(0);
    setError("");
    setResults([]);
    try {
      const output = await pdfToImages(file, format, scale, (done, total) =>
        setProgress((done / total) * 100),
      );
      setResults(output);
      toast(`${output.length} page${output.length === 1 ? "" : "s"} exported.`);
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "PDF export failed.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setInfo(null);
    setResults([]);
    setError("");
  };

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Source PDF" : "Add a PDF"}
            subtitle={
              info
                ? `${info.pages} page${info.pages === 1 ? "" : "s"} · first page ${info.width} × ${info.height} pt`
                : undefined
            }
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
              title="Drop a PDF to convert"
              hint="PDF · max 150 MB · all pages are exported"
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
              <div className="pdf-detail-grid">
                <div>
                  <small>Pages</small>
                  <strong>{info?.pages ?? "—"}</strong>
                </div>
                <div>
                  <small>Output</small>
                  <strong>{format === "png" ? "PNG" : "JPG"}</strong>
                </div>
                <div>
                  <small>Resolution</small>
                  <strong>{scale}×</strong>
                </div>
              </div>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Export settings"
            subtitle="Every page becomes a separate image."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field label="Image format" hint="PNG preserves crisp text. JPG creates smaller files.">
              <Segmented
                value={format}
                onChange={setFormat}
                options={[
                  { value: "png", label: "PNG · Sharp" },
                  { value: "jpeg", label: "JPG · Smaller" },
                ]}
                label="Output format"
              />
            </Field>
            <Slider
              label="Resolution"
              value={scale}
              min={1}
              max={3}
              step={0.5}
              onChange={setScale}
              formatValue={(value) => `${value}×`}
              hint="2× is a good balance. 3× produces the largest, sharpest images."
            />

            {info && (
              <div className="dimension-strip is-stacked">
                <span>Estimated pages <strong>{info.pages}</strong></span>
                <span>
                  Approx. output <strong>{Math.round(info.width * scale)} × {Math.round(info.height * scale)} px</strong>
                </span>
              </div>
            )}

            {processing && <Progress value={progress} label="Rendering PDF pages" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={Images}
              onClick={process}
              loading={processing}
              disabled={!file || !info}
            >
              {processing ? "Rendering pages…" : "Export all pages"}
            </Button>
            <p className="settings-footnote">
              Page rendering happens locally with your browser’s PDF engine.
            </p>
          </div>
        </Panel>
      </Workbench>

      {items.length > 0 && (
        <ResultGallery
          items={items}
          onDownload={(item) => downloadBlob(item.blob, item.name)}
          onDownloadAll={() =>
            void downloadZip(
              results.map((result) => ({ name: result.name, blob: result.blob })),
              "nkfykit-pdf-pages.zip",
            )
          }
          onReset={reset}
        />
      )}
    </>
  );
}
