import { useEffect, useState } from "react";
import {
  FileText,
  FileType,
  RotateCcw,
  ScanText,
  Sparkles,
} from "lucide-react";
import type { Tool } from "../data/tools";
import { docxToPdf } from "../lib/pdf";
import { downloadBlob, fileBaseName, formatBytes } from "../lib/utils";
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
import { useObjectUrl } from "../hooks/useObjectUrl";

export function DocxToPdfTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null);
  const [error, setError] = useState("");
  const outputUrl = useObjectUrl(result?.blob);
  const toast = useToast();

  useEffect(() => {
    setResult(null);
    setError("");
  }, [file]);

  const process = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(10);
    setError("");
    setResult(null);
    try {
      setProgress(35);
      const blob = await docxToPdf(file);
      setProgress(90);
      setResult({
        blob,
        name: `${fileBaseName(file.name)}.pdf`,
      });
      setProgress(100);
      toast("PDF created from your Word document.");
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Conversion failed.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError("");
  };

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Source document" : "Add a Word document"}
            subtitle={file ? `${file.name} · ${formatBytes(file.size)}` : undefined}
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
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              title="Drop a DOCX file"
              hint=".docx only · max 50 MB · converted locally"
              actionLabel="Choose document"
            />
          ) : (
            <>
              <div className="docx-source-card">
                <span className="docx-icon"><FileType size={30} /></span>
                <div>
                  <strong>{file.name}</strong>
                  <span>{formatBytes(file.size)} · Word document</span>
                </div>
                <span className="docx-badge"><FileText size={13} /> DOCX</span>
              </div>
              <div className="file-list">
                <FileRow name={file.name} size={file.size} onRemove={reset} icon="file" />
              </div>
              <div className="conversion-flow">
                <div className="conversion-node">
                  <span className="docx-icon"><FileType size={22} /></span>
                  <span>
                    <small>From</small>
                    <strong>Word document</strong>
                  </span>
                </div>
                <span className="conversion-line"><ScanText size={16} /></span>
                <div className="conversion-node is-target">
                  <span className="pdf-icon"><FileText size={22} /></span>
                  <span>
                    <small>To</small>
                    <strong>PDF document</strong>
                  </span>
                </div>
              </div>
              <Alert tone="info">
                <strong>Clean, readable layout.</strong> Paragraphs are preserved, but
                complex formatting, tables, and images are simplified in this
                browser-based conversion.
              </Alert>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="PDF output"
            subtitle="Portable, printable, ready to share."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <div className="info-list">
              <div><span>Page size</span><strong>A4</strong></div>
              <div><span>Margins</span><strong>56 pt</strong></div>
              <div><span>Font</span><strong>Helvetica</strong></div>
              <div><span>Output</span><strong>PDF</strong></div>
            </div>

            <div className="process-note">
              <span className="process-note-icon"><Sparkles size={17} /></span>
              <div>
                <strong>Local conversion</strong>
                <p>
                  Your document is parsed on this device. Text and paragraph breaks are
                  transferred into a new PDF.
                </p>
              </div>
            </div>

            {processing && <Progress value={progress} label="Converting document" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={FileText}
              onClick={process}
              loading={processing}
              disabled={!file}
            >
              {processing ? "Converting…" : "Convert to PDF"}
            </Button>
          </div>
        </Panel>
      </Workbench>

      {result && (
        <OutputBlock
          filename={result.name}
          size={result.blob.size}
          title="PDF ready"
          onDownload={() => downloadBlob(result.blob, result.name)}
          onReset={reset}
          preview={
            <div className="pdf-result">
              <div className="pdf-result-doc">
                <span className="pdf-icon"><FileText size={24} /></span>
                <div>
                  <strong>{result.name}</strong>
                  <span>{formatBytes(result.blob.size)} · converted from DOCX</span>
                </div>
              </div>
              {outputUrl && (
                <object data={outputUrl} type="application/pdf" className="pdf-object" aria-label="PDF preview">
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
    </>
  );
}
