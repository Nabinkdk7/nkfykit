import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  FilePlus,
  FileText,
  ImagePlus,
  RotateCcw,
  Trash,
} from "lucide-react";
import type { Tool } from "../data/tools";
import { imageToPdf } from "../lib/pdf";
import { downloadBlob, formatBytes } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import {
  OutputBlock,
  Panel,
  PanelHeader,
  Workbench,
} from "../components/ToolWorkspace";
import {
  Alert,
  Button,
  Field,
  Progress,
  Segmented,
  Select,
  Slider,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

export function ImageToPdfTool({ tool }: { tool: Tool }) {
  void tool;
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState<"a4" | "letter" | "fit">("a4");
  const [orientation, setOrientation] = useState<"auto" | "portrait" | "landscape">("auto");
  const [margin, setMargin] = useState(24);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; name: string; pages: number } | null>(null);
  const [error, setError] = useState("");
  const outputUrl = useObjectUrl(result?.blob);
  const toast = useToast();

  const previews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files],
  );

  useEffect(
    () => () => previews.forEach((preview) => URL.revokeObjectURL(preview.url)),
    [previews],
  );

  useEffect(() => {
    setResult(null);
    setError("");
  }, [files, pageSize, orientation, margin]);

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= files.length) return;
    setFiles((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const addFiles = (incoming: File[]) => {
    setFiles((current) => {
      const merged = [...current];
      incoming.forEach((file) => {
        if (!merged.some((entry) => entry.name === file.name && entry.size === file.size)) {
          merged.push(file);
        }
      });
      if (merged.length > 50) toast("A PDF can contain up to 50 images here.", "error");
      return merged.slice(0, 50);
    });
  };

  const process = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setProgress(0);
    setError("");
    setResult(null);
    try {
      const output = await imageToPdf(
        files,
        { pageSize, orientation, margin },
        (done, total) => setProgress((done / total) * 100),
      );
      setResult({
        blob: output.blob,
        name: "nkfykit-images.pdf",
        pages: output.pages,
      });
      toast("PDF created successfully.");
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Could not create PDF.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFiles([]);
    setResult(null);
    setError("");
  };

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={files.length ? "PDF pages" : "Add images"}
            subtitle={
              files.length
                ? `${files.length} image${files.length === 1 ? "" : "s"} · ${formatBytes(files.reduce((sum, file) => sum + file.size, 0))}`
                : "Each image becomes one page. Drag to reorder."
            }
            action={
              files.length > 0 ? (
                <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset}>
                  Clear
                </Button>
              ) : undefined
            }
          />
          {files.length === 0 ? (
            <FileDropzone
              onFiles={addFiles}
              accept="image/*,.heic,.heif"
              multiple
              title="Drop images to build a PDF"
              hint="JPG, PNG, WEBP, AVIF, GIF, BMP, HEIC · up to 50 images"
              actionLabel="Choose images"
            />
          ) : (
            <>
              <div className="page-grid">
                {previews.map(({ file, url }, index) => (
                  <div className="page-tile" key={`${file.name}-${file.size}-${index}`}>
                    <span className="page-index">{index + 1}</span>
                    <div className="page-thumb">
                      <img src={url} alt={file.name} loading="lazy" />
                    </div>
                    <div className="page-tile-foot">
                      <span title={file.name}>{file.name}</span>
                      <div className="page-tile-actions">
                        <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label="Move earlier">
                          <ArrowUp size={13} />
                        </button>
                        <button type="button" onClick={() => move(index, 1)} disabled={index === files.length - 1} aria-label="Move later">
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                          aria-label={`Remove ${file.name}`}
                        >
                          <Trash size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                <FileDropzone
                  onFiles={addFiles}
                  accept="image/*,.heic,.heif"
                  multiple
                  compact
                  title="Add page"
                  actionLabel="Add images"
                />
              </div>
              <div className="page-summary">
                <span><ImagePlus size={15} /> {files.length} pages selected</span>
                <span><FileText size={15} /> Output: PDF</span>
              </div>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="PDF layout"
            subtitle="Choose a page size and how images fit."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field
              label="Page size"
              hint={
                pageSize === "fit"
                  ? "Each page matches its image dimensions exactly."
                  : "Images are centered and scaled to fit inside the margins."
              }
            >
              <Select
                value={pageSize}
                onChange={(event) => setPageSize(event.target.value as typeof pageSize)}
                options={[
                  { value: "a4", label: "A4 · 210 × 297 mm" },
                  { value: "letter", label: "US Letter · 8.5 × 11 in" },
                  { value: "fit", label: "Fit to image" },
                ]}
              />
            </Field>

            {pageSize !== "fit" && (
              <>
                <Field label="Orientation">
                  <Segmented
                    value={orientation}
                    onChange={setOrientation}
                    options={[
                      { value: "auto", label: "Auto" },
                      { value: "portrait", label: "Portrait" },
                      { value: "landscape", label: "Landscape" },
                    ]}
                    label="Page orientation"
                  />
                </Field>
                <Slider
                  label="Page margin"
                  value={margin}
                  min={0}
                  max={72}
                  onChange={setMargin}
                  formatValue={(value) => `${value} pt`}
                  hint="24 pt is a clean, print-friendly margin."
                />
              </>
            )}

            <div className="setting-summary">
              <span><FileText size={15} /> {files.length} page{files.length === 1 ? "" : "s"}</span>
              <span><FilePlus size={15} /> PDF output</span>
            </div>

            {processing && <Progress value={progress} label="Building PDF" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={FilePlus}
              onClick={process}
              loading={processing}
              disabled={files.length === 0}
            >
              {processing ? "Building PDF…" : "Create PDF"}
            </Button>
            <p className="settings-footnote">
              Images are embedded at their original resolution inside the PDF.
            </p>
          </div>
        </Panel>
      </Workbench>

      {result && (
        <OutputBlock
          filename={result.name}
          size={result.blob.size}
          onDownload={() => downloadBlob(result.blob, result.name)}
          onReset={reset}
          title="PDF ready"
          preview={
            <div className="pdf-result">
              <div className="pdf-result-doc">
                <span className="pdf-icon"><FileText size={24} /></span>
                <div>
                  <strong>{result.name}</strong>
                  <span>{result.pages} page{result.pages === 1 ? "" : "s"} · {formatBytes(result.blob.size)}</span>
                </div>
              </div>
              {outputUrl && (
                <object
                  data={outputUrl}
                  type="application/pdf"
                  className="pdf-object"
                  aria-label="PDF preview"
                >
                  <div className="pdf-fallback">
                    <FileText size={26} />
                    <span>PDF preview isn’t available in this browser. Download to view.</span>
                  </div>
                </object>
              )}
            </div>
          }
          note="Each image was placed on its own page. Your source images stay on your device."
        />
      )}
    </>
  );
}
