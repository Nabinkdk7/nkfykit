import { useEffect, useState } from "react";
import {
  FileText,
  FileUp,
  RotateCcw,
  Type,
} from "lucide-react";
import type { Tool } from "../data/tools";
import { txtToPdf } from "../lib/pdf";
import { downloadBlob, formatBytes, readFileAsText } from "../lib/utils";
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
  Select,
  Slider,
  TextArea,
  Toggle,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

export function TxtToPdfTool({ tool }: { tool: Tool }) {
  void tool;
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("plain-text");
  const [pageSize, setPageSize] = useState<"a4" | "letter">("a4");
  const [fontSize, setFontSize] = useState(11);
  const [margin, setMargin] = useState(56);
  const [lineNumbers, setLineNumbers] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null);
  const [error, setError] = useState("");
  const outputUrl = useObjectUrl(result?.blob);
  const toast = useToast();

  useEffect(() => {
    setResult(null);
    setError("");
  }, [text, pageSize, fontSize, margin, lineNumbers]);

  const loadTextFile = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      const content = await readFileAsText(file);
      setText(content);
      setFileName(file.name.replace(/\.txt$/i, ""));
      toast("Text file loaded.");
    } catch {
      toast("Could not read that text file.", "error");
    }
  };

  const process = async () => {
    if (!text.trim()) return;
    setProcessing(true);
    setProgress(15);
    setError("");
    setResult(null);
    try {
      const blob = await txtToPdf(text, { pageSize, fontSize, margin, lineNumbers });
      setProgress(90);
      setResult({
        blob,
        name: `${fileName.trim() || "document"}.pdf`,
      });
      setProgress(100);
      toast("PDF created from text.");
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Could not create PDF.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setText("");
    setFileName("plain-text");
    setResult(null);
    setError("");
  };

  const lineCount = text ? text.split(/\r?\n/).length : 0;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const estimatedPages = text
    ? Math.max(1, Math.ceil(text.length / (pageSize === "a4" ? 2600 : 2900)))
    : 0;

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title="Your text"
            subtitle={`${words.toLocaleString()} words · ${text.length.toLocaleString()} characters · ${lineCount.toLocaleString()} lines`}
            action={
              text ? (
                <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset}>
                  Clear
                </Button>
              ) : undefined
            }
          />
          <div className="text-editor-wrap">
            <TextArea
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                if (!fileName || fileName === "plain-text") setFileName("plain-text");
              }}
              rows={14}
              placeholder="Paste your text, notes, script, or document content here…"
              aria-label="Text content"
              className="text-editor"
            />
            <div className="text-editor-foot">
              <span>UTF-8 · local only</span>
              <span>{estimatedPages || 0} estimated page{estimatedPages === 1 ? "" : "s"}</span>
            </div>
          </div>
          <div className="textfile-drop">
            <FileDropzone
              onFiles={loadTextFile}
              accept=".txt,text/plain"
              compact
              title="Import a .txt file"
              actionLabel="Choose file"
            />
          </div>
          {text && (
            <div className="document-preview">
              <div className="document-preview-head">
                <span><FileText size={14} /> PDF preview</span>
                <span>Page 1</span>
              </div>
              <div className="paper-preview">
                {text.slice(0, 900).split(/\r?\n/).map((line, index) => (
                  <div className="paper-line" key={index}>
                    {lineNumbers && <span className="paper-line-number">{index + 1}</span>}
                    <span>{line || "\u00a0"}</span>
                  </div>
                ))}
                {text.length > 900 && <div className="paper-fade">…</div>}
              </div>
            </div>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Document style"
            subtitle="A clean, monospaced text document."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field label="File name" hint="The .pdf extension is added automatically.">
              <div className="input-with-suffix">
                <input
                  className="input"
                  value={fileName}
                  onChange={(event) => setFileName(event.target.value)}
                  placeholder="plain-text"
                  aria-label="Output file name"
                />
                <span>.pdf</span>
              </div>
            </Field>

            <Field label="Page size">
              <Select
                value={pageSize}
                onChange={(event) => setPageSize(event.target.value as typeof pageSize)}
                options={[
                  { value: "a4", label: "A4 · 210 × 297 mm" },
                  { value: "letter", label: "US Letter · 8.5 × 11 in" },
                ]}
              />
            </Field>

            <Slider
              label="Font size"
              value={fontSize}
              min={8}
              max={16}
              onChange={setFontSize}
              formatValue={(value) => `${value} pt`}
            />

            <Slider
              label="Margin"
              value={margin}
              min={28}
              max={100}
              onChange={setMargin}
              formatValue={(value) => `${value} pt`}
            />

            <Toggle
              checked={lineNumbers}
              onChange={setLineNumbers}
              label="Add line numbers"
              hint="Useful for scripts and code-adjacent notes."
            />

            <div className="setting-summary">
              <span><Type size={15} /> Courier 11 pt</span>
              <span><FileText size={15} /> {estimatedPages || "—"} pages</span>
            </div>

            {processing && <Progress value={progress} label="Laying out PDF" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={FileText}
              onClick={process}
              loading={processing}
              disabled={!text.trim()}
            >
              {processing ? "Creating PDF…" : "Create PDF"}
            </Button>
            <p className="settings-footnote">
              Plain text is wrapped to the page width and paginated automatically.
            </p>
          </div>
        </Panel>
      </Workbench>

      {result && (
        <OutputBlock
          filename={result.name}
          size={result.blob.size}
          title="Text PDF ready"
          onDownload={() => downloadBlob(result.blob, result.name)}
          onReset={reset}
          preview={
            <div className="pdf-result">
              <div className="pdf-result-doc">
                <span className="pdf-icon"><FileText size={24} /></span>
                <div>
                  <strong>{result.name}</strong>
                  <span>{estimatedPages} pages · {formatBytes(result.blob.size)}</span>
                </div>
              </div>
              {outputUrl && (
                <object data={outputUrl} type="application/pdf" className="pdf-object" aria-label="PDF preview">
                  <div className="pdf-fallback">
                    <FileUploader />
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

function FileUploader() {
  return <FileUp size={24} />;
}
