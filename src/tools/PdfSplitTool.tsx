import { useEffect, useMemo, useState } from "react";
import {
  FileText,
  Files,
  RotateCcw,
  Scissors,
  Split,
} from "lucide-react";
import type { Tool } from "../data/tools";
import { getPdfInfo, parsePageRanges, splitPdf } from "../lib/pdf";
import { cn, downloadBlob, formatBytes } from "../lib/utils";
import { downloadZip } from "../lib/zip";
import { FileDropzone } from "../components/FileDropzone";
import {
  FileRow,
  OutputBlock,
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
  TextInput,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type SplitResult = { name: string; blob: Blob };

export function PdfSplitTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<{ pages: number; width: number; height: number } | null>(null);
  const [range, setRange] = useState("");
  const [mode, setMode] = useState<"single" | "separate">("single");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<SplitResult[]>([]);
  const [error, setError] = useState("");
  const toast = useToast();
  const singleResult = results.length === 1 && mode === "single" ? results[0] : null;
  const singleUrl = useObjectUrl(singleResult?.blob);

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
        if (cancelled) return;
        setInfo(data);
        if (!range) setRange(`1-${data.pages}`);
      })
      .catch((pdfError) => {
        if (!cancelled) {
          setError(pdfError instanceof Error ? pdfError.message : "Could not read PDF.");
        }
      });
    return () => {
      cancelled = true;
    };
    // Don't reset the user's range after they start editing it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const process = async () => {
    if (!file || !info) return;
    setProcessing(true);
    setProgress(0);
    setError("");
    setResults([]);
    try {
      const ranges = parsePageRanges(range, info.pages);
      const output = await splitPdf(
        file,
        ranges,
        mode === "separate",
        (done, total) => setProgress((done / total) * 100),
      );
      setResults(output);
      toast("PDF split successfully.");
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Could not split PDF.",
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
    setRange("");
  };

  const resultItems = useMemo(
    () =>
      results.map((result, index) => ({
        ...result,
        size: result.blob.size,
        url: "",
        meta: "PDF",
        preview: (
          <div className="pdf-result-mini">
            <FileText size={26} />
            <span>{result.name}</span>
          </div>
        ),
        index,
      })),
    [results],
  );

  const rangeHint =
    info && info.pages > 1
      ? `Examples: 1-3, 5, 8-${info.pages}`
      : "Example: 1";

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Source PDF" : "Add a PDF"}
            subtitle={
              info
                ? `${info.pages} page${info.pages === 1 ? "" : "s"} · ${formatBytes(file?.size ?? 0)}`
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
              title="Drop a PDF to split"
              hint="PDF · max 150 MB · split by page or range"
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
              <div className="split-preview">
                <div className="split-visual">
                  <div className="split-pdf-icon"><FileText size={28} /></div>
                  <div className="split-cut-line"><Scissors size={16} /></div>
                  <div className="split-outputs">
                    <span><FileText size={17} /></span>
                    <span><FileText size={17} /></span>
                    <span><FileText size={17} /></span>
                    <span className="split-more">+{Math.max(0, (info?.pages ?? 3) - 3)}</span>
                  </div>
                </div>
                <p>
                  {mode === "single"
                    ? "Extracted pages become one new PDF."
                    : "Every requested page becomes its own PDF in a ZIP."}
                </p>
              </div>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Split settings"
            subtitle="Choose pages and how they are packaged."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field label="Pages to extract" hint={rangeHint}>
              <TextInput
                value={range}
                onChange={(event) => {
                  setRange(event.target.value);
                  setResults([]);
                }}
                placeholder={info ? `1-${info.pages}` : "1-3, 5"}
                aria-label="Pages to extract"
              />
            </Field>

            <div className="quick-ranges">
              {info && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setRange(`1-${info.pages}`);
                      setResults([]);
                    }}
                  >
                    All pages
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRange("1");
                      setResults([]);
                    }}
                  >
                    First page
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRange(String(info.pages));
                      setResults([]);
                    }}
                  >
                    Last page
                  </button>
                </>
              )}
            </div>

            <Field
              label="Output"
              hint={
                mode === "separate"
                  ? "Each page becomes its own PDF. Multiple results download as a ZIP."
                  : "All requested pages are combined into one new PDF."
              }
            >
              <Segmented
                value={mode}
                onChange={(value) => {
                  setMode(value);
                  setResults([]);
                }}
                options={[
                  { value: "single", label: "One PDF", icon: Files },
                  { value: "separate", label: "Separate files", icon: Split },
                ]}
                label="Split output mode"
              />
            </Field>

            {processing && <Progress value={progress} label="Splitting PDF" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={Scissors}
              onClick={process}
              loading={processing}
              disabled={!file || !info}
            >
              {processing ? "Splitting…" : "Split PDF"}
            </Button>
            <p className="settings-footnote">
              Page ranges are 1-based. Use commas and dashes: 1-3, 5, 8-10.
            </p>
          </div>
        </Panel>
      </Workbench>

      {singleResult && (
        <OutputBlock
          filename={singleResult.name}
          size={singleResult.blob.size}
          title="Extracted PDF ready"
          onDownload={() => downloadBlob(singleResult.blob, singleResult.name)}
          onReset={reset}
          preview={
            <div className="pdf-result">
              <div className="pdf-result-doc">
                <span className="pdf-icon"><Scissors size={24} /></span>
                <div>
                  <strong>{singleResult.name}</strong>
                  <span>{formatBytes(singleResult.blob.size)} · extracted pages</span>
                </div>
              </div>
              {singleUrl && (
                <object data={singleUrl} type="application/pdf" className="pdf-object" aria-label="PDF preview">
                  <div className="pdf-fallback">
                    <FileText size={24} />
                    <span>Download to view this PDF.</span>
                  </div>
                </object>
              )}
            </div>
          }
        />
      )}

      {mode === "separate" && resultItems.length > 0 && (
        <ResultGallery
          items={resultItems}
          onDownload={(item) => downloadBlob(item.blob, item.name)}
          onDownloadAll={() =>
            void downloadZip(
              results.map((result) => ({ name: result.name, blob: result.blob })),
              "nkfykit-split-pages.zip",
            )
          }
          onReset={reset}
        />
      )}
    </>
  );
}
