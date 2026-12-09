import { useEffect, useState } from "react";
import {
  Check,
  Gauge,
  ImageDown,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  canvasToBlob,
  drawImageToCanvas,
  loadImageFile,
  OUTPUT_MIME,
  type OutputFormat,
} from "../lib/image";
import { cn, downloadBlob, formatBytes, makeOutputName } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import {
  FileRow,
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
  Slider,
  TextInput,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type TargetResult = {
  blob: Blob;
  name: string;
  width: number;
  height: number;
  quality: number;
};

type BestEncoding = {
  blob: Blob;
  width: number;
  height: number;
  quality: number;
  scale: number;
};

const targetPresets = [100, 200, 500, 1024];

async function encodeAt(
  loaded: Awaited<ReturnType<typeof loadImageFile>>,
  scale: number,
  quality: number,
  mime: string,
) {
  const width = Math.max(1, Math.round(loaded.width * scale));
  const height = Math.max(1, Math.round(loaded.height * scale));
  const canvas = drawImageToCanvas(
    loaded.element,
    width,
    height,
    mime === "image/jpeg" ? "#ffffff" : undefined,
  );
  const blob = await canvasToBlob(canvas, mime, quality);
  return { blob, width, height };
}

export function TargetCompressorTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [targetKb, setTargetKb] = useState(200);
  const [format, setFormat] = useState<OutputFormat>("webp");
  const [preferredQuality, setPreferredQuality] = useState(90);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TargetResult | null>(null);
  const inputUrl = useObjectUrl(file);
  const outputUrl = useObjectUrl(result?.blob);
  const toast = useToast();

  useEffect(() => {
    setResult(null);
    setError("");
  }, [file, targetKb, format, preferredQuality]);

  const process = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(5);
    setError("");
    setResult(null);
    try {
      const loaded = await loadImageFile(file);
      const targetBytes = Math.max(5, targetKb) * 1024;
      const mime = OUTPUT_MIME[format];
      setProgress(12);

      if (file.size <= targetBytes) {
        const encoded = await encodeAt(loaded, 1, 0.95, mime);
        setResult({
          ...encoded,
          name: makeOutputName(file.name, mime, `${targetKb}kb`),
          quality: 95,
        });
        toast("Your file was already under the target. Re-encoded at high quality.");
        return;
      }

      let best: BestEncoding | null = null;
      const scales = [1, 0.9, 0.8, 0.72, 0.64, 0.56, 0.48, 0.4, 0.32, 0.25];
      for (let scaleIndex = 0; scaleIndex < scales.length; scaleIndex += 1) {
        const scale = scales[scaleIndex];
        let low = 0.2;
        let high = preferredQuality / 100;
        let localBest: BestEncoding | null = null;
        for (let attempt = 0; attempt < 9; attempt += 1) {
          const quality = (low + high) / 2;
          const encoded = await encodeAt(loaded, scale, quality, mime);
          if (encoded.blob.size <= targetBytes) {
            localBest = { ...encoded, quality, scale };
            low = quality;
          } else {
            high = quality;
          }
          setProgress(
            Math.min(94, 12 + ((scaleIndex * 9 + attempt) / (scales.length * 9)) * 80),
          );
        }
        if (localBest) {
          best = localBest;
          break;
        }
        setProgress(12 + ((scaleIndex + 1) / scales.length) * 70);
      }

      if (!best) {
        const fallback = await encodeAt(loaded, 0.25, 0.2, mime);
        setResult({
          ...fallback,
          name: makeOutputName(file.name, mime, `${targetKb}kb`),
          quality: 20,
        });
        setError(
          "The target was very aggressive. We produced the smallest safe result, but it may still be slightly over your target.",
        );
      } else {
        setProgress(100);
        setResult({
          blob: best.blob,
          width: best.width,
          height: best.height,
          quality: best.quality,
          name: makeOutputName(file.name, mime, `${targetKb}kb`),
        });
        toast(`Target reached: ${formatBytes(best.blob.size)}.`);
      }
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Compression failed.",
      );
    } finally {
      setProcessing(false);
      setProgress(100);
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
              title="Drop an image to target-compress"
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
              <div className="target-strip">
                <span>
                  <small>Current</small>
                  <strong>{formatBytes(file.size)}</strong>
                </span>
                <Target size={16} />
                <span>
                  <small>Target</small>
                  <strong>{targetKb >= 1024 ? `${(targetKb / 1024).toFixed(1)} MB` : `${targetKb} KB`}</strong>
                </span>
                <span>
                  <small>Format</small>
                  <strong>{format === "jpeg" ? "JPG" : format.toUpperCase()}</strong>
                </span>
              </div>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Target size"
            subtitle="We optimize quality and dimensions to hit your limit."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field label="Target file size" hint="Aim for the size required by a form, portal, or upload limit.">
              <div className="target-presets">
                {targetPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={cn("target-chip", targetKb === preset && "is-active")}
                    onClick={() => setTargetKb(preset)}
                  >
                    {preset >= 1024 ? "1 MB" : `${preset} KB`}
                  </button>
                ))}
              </div>
              <div className="input-with-suffix">
                <TextInput
                  type="number"
                  min={5}
                  max={102400}
                  value={targetKb}
                  onChange={(event) => setTargetKb(Number(event.target.value))}
                  aria-label="Custom target size in kilobytes"
                />
                <span>KB</span>
              </div>
            </Field>

            <Field label="Output format">
              <Segmented
                value={format}
                onChange={setFormat}
                options={[
                  { value: "webp", label: "WEBP" },
                  { value: "jpeg", label: "JPG" },
                  { value: "avif", label: "AVIF" },
                ]}
                label="Output format"
              />
            </Field>

            <Slider
              label="Maximum quality"
              value={preferredQuality}
              min={50}
              max={100}
              onChange={setPreferredQuality}
              formatValue={(value) => `${value}%`}
              hint="The compressor will use the highest quality possible under your size target."
            />

            <div className="smart-process">
              <span className="smart-process-icon"><Sparkles size={17} /></span>
              <div>
                <strong>Smart two-pass compression</strong>
                <p>Quality is adjusted first. If needed, dimensions are reduced in controlled steps.</p>
              </div>
            </div>

            {processing && <Progress value={progress} label="Finding the best quality" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={Gauge}
              onClick={process}
              loading={processing}
              disabled={!file}
            >
              {processing ? "Optimizing…" : "Hit my target size"}
            </Button>
            <p className="settings-footnote">
              Complex images may need a slightly larger target to stay sharp.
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
            <div className="target-result">
              <div className="compact-result-preview checkerboard">
                {outputUrl && <img src={outputUrl} alt={result.name} />}
              </div>
              <div className="target-result-stats">
                <div>
                  <small>Final size</small>
                  <strong>{formatBytes(result.blob.size)}</strong>
                </div>
                <div>
                  <small>Target</small>
                  <strong>{targetKb} KB</strong>
                </div>
                <div>
                  <small>Dimensions</small>
                  <strong>{result.width} × {result.height}</strong>
                </div>
                <div>
                  <small>Quality</small>
                  <strong>{Math.round(result.quality * 100)}%</strong>
                </div>
                <div className="target-achieved">
                  <Check size={14} />
                  {result.blob.size <= targetKb * 1024 ? "Target achieved" : "Closest possible"}
                </div>
              </div>
            </div>
          }
          note="The result uses a fresh encode with no embedded metadata."
        />
      )}
    </>
  );
}
