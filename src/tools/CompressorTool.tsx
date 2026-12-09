import { useEffect, useMemo, useState } from "react";
import { FileImage, Gauge, ImageDown, Minimize2, RotateCcw } from "lucide-react";
import type { Tool } from "../data/tools";
import {
  canvasToBlob,
  drawImageToCanvas,
  loadImageFile,
  OUTPUT_MIME,
  type OutputFormat,
} from "../lib/image";
import { downloadBlob, formatBytes, makeOutputName } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import {
  ComparePanel,
  FileRow,
  OutputBlock,
  Panel,
  PanelHeader,
  Workbench,
} from "../components/ToolWorkspace";
import { Alert, Button, Field, Progress, Segmented, Slider } from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type Compressed = {
  blob: Blob;
  name: string;
  width: number;
  height: number;
};

export function CompressorTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<OutputFormat>("webp");
  const [quality, setQuality] = useState(78);
  const [compressing, setCompressing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Compressed | null>(null);
  const inputUrl = useObjectUrl(file);
  const outputUrl = useObjectUrl(result?.blob);
  const toast = useToast();

  const reduction = result && file ? Math.round((1 - result.blob.size / file.size) * 100) : null;

  useEffect(() => {
    setResult(null);
    setError("");
  }, [file, format, quality]);

  const process = async () => {
    if (!file) return;
    setCompressing(true);
    setProgress(15);
    setError("");
    try {
      const loaded = await loadImageFile(file);
      setProgress(45);
      const canvas = drawImageToCanvas(
        loaded.element,
        loaded.width,
        loaded.height,
        format === "jpeg" ? "#ffffff" : undefined,
      );
      const blob = await canvasToBlob(
        canvas,
        OUTPUT_MIME[format],
        format === "png" ? 1 : quality / 100,
      );
      setProgress(100);
      setResult({
        blob,
        name: makeOutputName(file.name, OUTPUT_MIME[format], "compressed"),
        width: loaded.width,
        height: loaded.height,
      });
      toast("Image compressed successfully.");
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Compression failed.",
      );
    } finally {
      setCompressing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError("");
  };

  const recommendation = useMemo(() => {
    if (!reduction) return null;
    if (reduction >= 65) return "Excellent savings with minimal quality change.";
    if (reduction >= 35) return "A strong balance of quality and file size.";
    if (reduction > 0) return "A modest size reduction. Try WEBP for a smaller file.";
    return "This output is larger than the original. Try a lower quality or WEBP.";
  }, [reduction]);

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Source image" : "Add an image"}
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
              accept="image/*"
              title="Drop an image to compress"
              hint="JPG, PNG, WEBP, AVIF, GIF, BMP · max 150 MB"
              actionLabel="Choose image"
            />
          ) : (
            <>
              <div className="media-stage">
                {inputUrl && <img src={inputUrl} alt={file.name} />}
              </div>
              <div className="file-list">
                <FileRow name={file.name} size={file.size} onRemove={reset} />
              </div>
              {result && outputUrl && (
                <div className="post-compare">
                  <ComparePanel
                    before={inputUrl}
                    after={outputUrl}
                    beforeMeta={formatBytes(file.size)}
                    afterMeta={formatBytes(result.blob.size)}
                  />
                </div>
              )}
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Compression settings"
            subtitle="Balance quality and file size in real time."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field
              label="Output format"
              hint="WEBP usually delivers the smallest file while preserving excellent quality."
            >
              <Segmented
                value={format}
                onChange={setFormat}
                options={[
                  { value: "webp", label: "WEBP" },
                  { value: "jpeg", label: "JPG" },
                  { value: "png", label: "PNG" },
                ]}
                label="Output format"
              />
            </Field>

            <Slider
              label={format === "png" ? "Quality (PNG is lossless)" : "Quality"}
              value={quality}
              min={20}
              max={100}
              onChange={setQuality}
              disabled={format === "png"}
              formatValue={(value) => `${value}%`}
              hint={
                format === "png"
                  ? "PNG does not use lossy quality. Choose WEBP or JPG for a smaller file."
                  : "Lower values create smaller files. 70–85% is a good starting point."
              }
            />

            <div className="compression-meter">
              <div className="compression-meter-head">
                <span>Expected compression</span>
                <strong>{quality >= 85 ? "Light" : quality >= 65 ? "Balanced" : "Strong"}</strong>
              </div>
              <div className="compression-bars" aria-hidden="true">
                {[20, 35, 50, 65, 80, 95].map((bar) => (
                  <span
                    key={bar}
                    className={quality >= bar - 10 ? "is-on" : ""}
                  />
                ))}
              </div>
            </div>

            {file && (
              <div className="setting-summary">
                <span><FileImage size={15} /> {formatBytes(file.size)} original</span>
                <span><Minimize2 size={15} /> {format === "jpeg" ? "JPG" : format.toUpperCase()}</span>
              </div>
            )}

            {compressing && <Progress value={progress} label="Compressing image" />}
            {error && <Alert tone="error">{error}</Alert>}
            {result && reduction !== null && (
              <Alert
                tone={reduction > 0 ? "success" : "info"}
                icon={Gauge}
              >
                <strong>
                  {reduction > 0
                    ? `${reduction}% smaller`
                    : "No size reduction this time"}
                </strong>
                <span className="block">{recommendation}</span>
              </Alert>
            )}

            <Button
              size="lg"
              fullWidth
              icon={Minimize2}
              onClick={process}
              loading={compressing}
              disabled={!file}
            >
              {compressing ? "Compressing…" : "Compress image"}
            </Button>
            <p className="settings-footnote">
              No pixel data is sent anywhere. Compression is done in your browser.
            </p>
          </div>
        </Panel>
      </Workbench>

      {result && (
        <OutputBlock
          filename={result.name}
          size={result.blob.size}
          beforeSize={file?.size}
          onDownload={() => downloadBlob(result.blob, result.name)}
          onReset={reset}
          preview={
            <div className="compact-result-preview checkerboard">
              {outputUrl && <img src={outputUrl} alt={result.name} />}
              <div className="compact-result-stats">
                <div>
                  <small>Before</small>
                  <strong>{file ? formatBytes(file.size) : "—"}</strong>
                </div>
                <div>
                  <small>After</small>
                  <strong>{formatBytes(result.blob.size)}</strong>
                </div>
                <div>
                  <small>Saved</small>
                  <strong>{reduction !== null && reduction > 0 ? `${reduction}%` : "0%"}</strong>
                </div>
              </div>
            </div>
          }
          note="Re-encoding removes embedded metadata and EXIF data automatically."
        />
      )}
    </>
  );
}
