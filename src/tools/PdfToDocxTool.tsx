import { useEffect, useState } from "react";
import {
  Download,
  FileText,
  FileType,
  RotateCcw,
  ScanText,
} from "lucide-react";
import type { Tool } from "../data/tools";
import { getPdfInfo, pdfToDocx } from "../lib/pdf";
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

export function PdfToDocxTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<{ pages: number; width: number; height: number } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null);
  const [error, setError] = useState("");
  const toast = useToast();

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
  }, [file]);

  const process = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(0);
    setError("");
    setResult(null);
    try {
      const blob = await pdfToDocx(file, (done, total) =>
        setProgress((done / total) * 100),
      );
      setResult({
        blob,
        name: `${fileBaseName(file.name)}.docx`,
      });
      toast("Word document created.");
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
    setInfo(null);
    setResult(null);
    setError("");
  };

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
              title="Drop a PDF to convert"
              hint="PDF · max 150 MB · text-based PDFs work best"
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
              <div className="conversion-flow">
                <div className="conversion-node">
                  <span className="pdf-icon"><FileText size={22} /></span>
                  <span>
                    <small>From</small>
                    <strong>PDF document</strong>
                  </span>
                </div>
                <span className="conversion-line"><ScanText size={16} /></span>
                <div className="conversion-node is-target">
                  <span className="pdf-icon"><FileType size={22} /></span>
                  <span>
                    <small>To</small>
                    <strong>Microsoft Word</strong>
                  </span>
                </div>
              </div>
              <Alert tone="info">
                <strong>Text-based PDFs work best.</strong> Scanned pages are images and
                require OCR, which this browser tool does not include.
              </Alert>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Word conversion"
            subtitle="Editable text, organized by page."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <div className="info-list">
              <div><span>Output format</span><strong>DOCX</strong></div>
              <div><span>Page structure</span><strong>Page breaks preserved</strong></div>
              <div><span>Text</span><strong>Editable</strong></div>
              <div><span>Images</span><strong>Not embedded</strong></div>
            </div>

            <div className="process-note">
              <span className="process-note-icon"><ScanText size={17} /></span>
              <div>
                <strong>What gets converted</strong>
                <p>
                  Selectable PDF text is extracted page by page into paragraphs.
                  Complex columns and precise layouts may be simplified.
                </p>
              </div>
            </div>

            {processing && <Progress value={progress} label="Extracting PDF text" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={FileType}
              onClick={process}
              loading={processing}
              disabled={!file || !info}
            >
              {processing ? "Converting…" : "Convert to DOCX"}
            </Button>
            <p className="settings-footnote">
              The original PDF is never modified.
            </p>
          </div>
        </Panel>
      </Workbench>

      {result && (
        <OutputBlock
          filename={result.name}
          size={result.blob.size}
          title="Word document ready"
          onDownload={() => downloadBlob(result.blob, result.name)}
          onReset={reset}
          preview={
            <div className="docx-result">
              <span className="docx-icon"><FileType size={30} /></span>
              <div>
                <strong>{result.name}</strong>
                <span>{formatBytes(result.blob.size)} · editable Word document</span>
              </div>
              <span className="docx-badge"><Download size={13} /> DOCX</span>
            </div>
          }
          note="Open the file in Microsoft Word, Google Docs, or LibreOffice to edit."
        />
      )}
    </>
  );
}
