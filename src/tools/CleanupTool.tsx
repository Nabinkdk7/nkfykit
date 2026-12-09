import { useEffect, useState } from "react";
import {
  Broom,
  FileImage,
  ImageDown,
  RotateCcw,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  applyAdjustments,
  canvasToBlob,
  loadImageFile,
  OUTPUT_MIME,
  type OutputFormat,
} from "../lib/image";
import { downloadBlob, makeOutputName } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import {
  FileRow,
  MediaStage,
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
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

export function CleanupTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [noise, setNoise] = useState(32);
  const [smooth, setSmooth] = useState(18);
  const [detail, setDetail] = useState(28);
  const [format, setFormat] = useState<OutputFormat>("jpeg");
  const [quality, setQuality] = useState(92);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; name: string; width: number; height: number } | null>(null);
  const [error, setError] = useState("");
  const inputUrl = useObjectUrl(file);
  const outputUrl = useObjectUrl(result?.blob);
  const toast = useToast();

  useEffect(() => {
    setResult(null);
    setError("");
  }, [file, noise, smooth, detail, format, quality]);

  const autoClean = () => {
    setNoise(38);
    setSmooth(20);
    setDetail(36);
    toast("Auto cleanup settings applied.", "info");
  };

  const process = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(10);
    setError("");
    setResult(null);
    try {
      const loaded = await loadImageFile(file);
      setProgress(35);
      const source = document.createElement("canvas");
      source.width = loaded.width;
      source.height = loaded.height;
      const context = source.getContext("2d");
      if (!context) throw new Error("Canvas is not supported in this browser.");
      context.drawImage(loaded.element, 0, 0);
      let canvas = applyAdjustments(source, {
        brightness: 0,
        contrast: 2,
        saturation: 1,
        grayscale: 0,
        sharpness: detail,
        denoise: Math.min(100, noise + smooth * 0.6),
      });
      setProgress(75);
      if (format === "jpeg") {
        const white = document.createElement("canvas");
        white.width = canvas.width;
        white.height = canvas.height;
        const ctx = white.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, white.width, white.height);
          ctx.drawImage(canvas, 0, 0);
          canvas = white;
        }
      }
      const blob = await canvasToBlob(
        canvas,
        OUTPUT_MIME[format],
        format === "png" ? 1 : quality / 100,
      );
      setResult({
        blob,
        name: makeOutputName(file.name, OUTPUT_MIME[format], "cleanup"),
        width: canvas.width,
        height: canvas.height,
      });
      setProgress(100);
      toast("Photo cleanup complete.");
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Cleanup failed.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError("");
    setNoise(32);
    setSmooth(18);
    setDetail(28);
  };

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Source photo" : "Add a photo"}
            subtitle={file ? "Remove grain and distractions without losing the details that matter." : undefined}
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
              accept="image/*,.heic,.heif"
              title="Drop a photo to clean up"
              hint="JPG, PNG, WEBP, AVIF, GIF, HEIC · max 150 MB"
              actionLabel="Choose photo"
            />
          ) : (
            <>
              <MediaStage label="Source photo preview">
                {inputUrl && <img src={inputUrl} alt={file.name} />}
              </MediaStage>
              <div className="file-list">
                <FileRow name={file.name} size={file.size} onRemove={reset} />
              </div>
              <div className="cleanup-steps">
                <span><Broom size={14} /> Denoise</span>
                <span><Sparkles size={14} /> Smooth</span>
                <span><Sparkles size={14} /> Restore detail</span>
              </div>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Cleanup controls"
            subtitle="A little restraint goes a long way."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Button variant="secondary" icon={WandSparkles} onClick={autoClean} fullWidth>
              Auto-clean settings
            </Button>
            <Slider
              label="Noise reduction"
              value={noise}
              min={0}
              max={100}
              onChange={setNoise}
              hint="Smooths grain and high-ISO noise."
            />
            <Slider
              label="Blemish smoothing"
              value={smooth}
              min={0}
              max={100}
              onChange={setSmooth}
              hint="Softens small distractions and uneven texture."
            />
            <Slider
              label="Detail recovery"
              value={detail}
              min={0}
              max={100}
              onChange={setDetail}
              hint="Sharpens edges after smoothing so the image stays crisp."
            />

            <div className="settings-row">
              <Field label="Format">
                <Select
                  value={format}
                  onChange={(event) => setFormat(event.target.value as OutputFormat)}
                  options={[
                    { value: "jpeg", label: "JPG" },
                    { value: "webp", label: "WEBP" },
                    { value: "png", label: "PNG" },
                  ]}
                />
              </Field>
              <Field label="Quality">
                <Select
                  value={String(quality)}
                  onChange={(event) => setQuality(Number(event.target.value))}
                  options={[
                    { value: "85", label: "Good · 85%" },
                    { value: "92", label: "High · 92%" },
                    { value: "100", label: "Maximum · 100%" },
                  ]}
                />
              </Field>
            </div>

            {processing && <Progress value={progress} label="Cleaning up photo" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={Broom}
              onClick={process}
              loading={processing}
              disabled={!file}
            >
              {processing ? "Cleaning up…" : "Clean up photo"}
            </Button>
            <p className="settings-footnote">
              For best results, use a modest amount of smoothing and a little detail recovery.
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
            <div className="enhance-compare">
              <figure>
                {inputUrl && <img src={inputUrl} alt="Before cleanup" />}
                <figcaption>Before</figcaption>
              </figure>
              <figure>
                {outputUrl && <img src={outputUrl} alt="After cleanup" />}
                <figcaption>After · cleanup applied</figcaption>
              </figure>
            </div>
          }
          note={`Output: ${result.width} × ${result.height} px. Metadata is not carried over.`}
        />
      )}
    </>
  );
}
