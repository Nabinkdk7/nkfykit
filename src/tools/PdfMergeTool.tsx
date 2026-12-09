import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Combine,
  FileText,
  RotateCcw,
  Trash,
} from "lucide-react";
import type { Tool } from "../data/tools";
import { mergePdfs } from "../lib/pdf";
import { cn, downloadBlob, formatBytes } from "../lib/utils";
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
  TextInput,
} from "../components/ui";
import { useToast } from "../components/Toast";

export function PdfMergeTool({ tool }: { tool: Tool }) {
  void tool;
  const [files, setFiles] = useState<File[]>([]);
  const [filename, setFilename] = useState("merged-document");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null);
  const [error, setError] = useState("");
  const toast = useToast();

  useEffect(() => {
    setResult(null);
    setError("");
  }, [files]);

  const addFiles = (incoming: File[]) => {
    setFiles((current) => {
      const merged = [...current];
      incoming.forEach((file) => {
        if (!merged.some((entry) => entry.name === file.name && entry.size === file.size)) {
          merged.push(file);
        }
      });
      return merged.slice(0, 30);
    });
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= files.length) return;
    setFiles((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const process = async () => {
    if (files.length < 2) return;
    setProcessing(true);
    setProgress(20);
    setError("");
    setResult(null);
    try {
      const blob = await mergePdfs(files);
      setProgress(100);
      const name = `${filename.trim() || "merged-document"}.pdf`;
      setResult({ blob, name });
      toast(`${files.length} PDFs merged.`);
    } catch (mergeError) {
      setError(
        mergeError instanceof Error ? mergeError.message : "Could not merge PDFs.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFiles([]);
    setResult(null);
    setError("");
    setFilename("merged-document");
  };

  const totalSize = files.reduce((sum, file) => sum + file.size, 0);

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={files.length ? "Merge order" : "Add PDFs"}
            subtitle={
              files.length
                ? `${files.length} files · ${formatBytes(totalSize)} · arrange them top to bottom`
                : "Add at least two PDFs. The list order becomes the page order."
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
              accept="application/pdf,.pdf"
              multiple
              title="Drop PDFs to merge"
              hint="PDF only · up to 30 files · max 150 MB each"
              actionLabel="Choose PDFs"
            />
          ) : (
            <>
              <div className="merge-list">
                {files.map((file, index) => (
                  <div className="merge-item" key={`${file.name}-${file.size}-${index}`}>
                    <span className="merge-index">{String(index + 1).padStart(2, "0")}</span>
                    <span className="pdf-file-icon"><FileText size={19} /></span>
                    <span className="merge-copy">
                      <strong>{file.name}</strong>
                      <span>{formatBytes(file.size)}</span>
                    </span>
                    <div className="merge-actions">
                      <button
                        type="button"
                        onClick={() => move(index, -1)}
                        disabled={index === 0}
                        aria-label="Move up"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        disabled={index === files.length - 1}
                        aria-label="Move down"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))
                        }
                        aria-label={`Remove ${file.name}`}
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <FileDropzone
                onFiles={addFiles}
                accept="application/pdf,.pdf"
                multiple
                compact
                title="Add more PDFs"
                actionLabel="Add files"
              />
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Merge settings"
            subtitle="One clean document, in your order."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field label="Output file name" hint="The .pdf extension is added automatically.">
              <div className="input-with-suffix">
                <TextInput
                  value={filename}
                  onChange={(event) => setFilename(event.target.value)}
                  placeholder="merged-document"
                  aria-label="Output file name"
                />
                <span>.pdf</span>
              </div>
            </Field>

            <div className="merge-summary">
              <div>
                <span className="merge-summary-number">{files.length || "—"}</span>
                <small>PDF files</small>
              </div>
              <span className="merge-summary-arrow">→</span>
              <div>
                <span className="merge-summary-number">1</span>
                <small>Merged PDF</small>
              </div>
            </div>

            {files.length > 0 && (
              <div className="setting-summary">
                <span><FileText size={15} /> {formatBytes(totalSize)} total</span>
                <span><Combine size={15} /> {files.length} sources</span>
              </div>
            )}

            {processing && <Progress value={progress} label="Merging PDFs" />}
            {error && <Alert tone="error">{error}</Alert>}
            {files.length === 1 && (
              <Alert tone="info">Add one more PDF to enable merging.</Alert>
            )}

            <Button
              size="lg"
              fullWidth
              icon={Combine}
              onClick={process}
              loading={processing}
              disabled={files.length < 2}
            >
              {processing ? "Merging…" : "Merge PDFs"}
            </Button>
            <p className="settings-footnote">
              Bookmarks and form fields may not be preserved across every PDF.
            </p>
          </div>
        </Panel>
      </Workbench>

      {result && (
        <OutputBlock
          filename={result.name}
          size={result.blob.size}
          title="Merged PDF ready"
          onDownload={() => downloadBlob(result.blob, result.name)}
          onReset={reset}
          preview={
            <div className="pdf-result">
              <div className="pdf-result-doc">
                <span className="pdf-icon"><Combine size={24} /></span>
                <div>
                  <strong>{result.name}</strong>
                  <span>{files.length} PDFs combined · {formatBytes(result.blob.size)}</span>
                </div>
              </div>
              <div className="merge-order-preview">
                {files.map((file, index) => (
                  <span key={`${file.name}-${index}`} className={cn("merge-order-chip")}>
                    {index + 1}. {file.name}
                  </span>
                ))}
              </div>
            </div>
          }
        />
      )}
    </>
  );
}
