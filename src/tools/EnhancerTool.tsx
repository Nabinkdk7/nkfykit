import { useEffect, useMemo, useState } from "react";
import {
  Expand,
  FileImage,
  ImageDown,
  RotateCcw,
  Sparkle,
  Sparkles,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  applyAdjustments,
  canvasToBlob,
  loadImageFile,
  OUTPUT_MIME,
  resizeCanvasHighQuality,
  type OutputFormat,
} from "../lib/image";
import { cn, downloadBlob, formatBytes, makeOutputName } from "../lib/utils";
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
  Segmented,
  Select,
  Slider,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type EnhanceResult = {
  blob: Blob;
  name: string;
  width: number;
  height: number;
};

const presets = {
  photo: { label: "Photo", sharpness: 42, denoise: 16, contrast: 8, saturation: 4 },
  soft: { label: "Soft image", sharpness: 68, denoise: 8, contrast: 12, saturation: 2 },
  product: { label: "Product", sharpness: 55, denoise: 4, contrast: 14, saturation: 0 },
  portrait: { label: "Portrait", sharpness: 32, denoise: 24, contrast: 5, saturation: 3 },
};

export function EnhancerTool({ tool }: { tool: Tool }) {
  const isUpscaler = tool.slug === "image-upscaler";
  const isAi = tool.slug === "ai-image-quality-enhancer";
  const [file, setFile] = useState<File | null>(null);
  const [scale, setScale] = useState<"1" | "2" | "4">(isUpscaler ? "2" : "2");
  const [sharpness, setSharpness] = useState(42);
  const [denoise, setDenoise] = useState(14);
  const [contrast, setContrast] = useState(8);
  const [saturation, setSaturation] = useState(isAi ? 8 : 3);
  const [format, setFormat] = useState<OutputFormat>("jpeg");
  const [quality, setQuality] = useState(92);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [original, setOriginal] = useState<{ width: number; height: number } | null>(null);
  const [result, setResult] = useState<EnhanceResult | null>(null);
  const [error, setError] = useState("");
  const inputUrl = useObjectUrl(file);
  const outputUrl = useObjectUrl(result?.blob);
  const toast = useToast();

  useEffect(() => {
    let cancelled = false;
    if (!file) {
      setOriginal(null);
      return;
    }
    loadImageFile(file)
      .then((loaded) => {
        if (!cancelled) setOriginal({ width: loaded.width, height: loaded.height });
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Could not read image.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  useEffect(() => {
    setResult(null);
    setError("");
  }, [file, scale, sharpness, denoise, contrast, saturation, format, quality]);

  const outputDimensions = useMemo(() => {
    if (!original) return null;
    const factor = Number(scale);
    return {
      width: Math.round(original.width * factor),
      height: Math.round(original.height * factor),
      megapixels: (original.width * original.height * factor * factor) / 1_000_000,
    };
  }, [original, scale]);

  const applyPreset = (key: keyof typeof presets) => {
    const preset = presets[key];
    setSharpness(preset.sharpness);
    setDenoise(preset.denoise);
    setContrast(preset.contrast);
    setSaturation(preset.saturation);
  };

  const process = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(5);
    setError("");
    setResult(null);
    try {
      const loaded = await loadImageFile(file);
      const factor = Number(scale);
      setProgress(25);
      const canvas = resizeCanvasHighQuality(
        loaded.element,
        loaded.width * factor,
        loaded.height * factor,
      );
      setProgress(55);
      const adjusted = applyAdjustments(canvas, {
        brightness: 0,
        contrast,
        saturation,
        grayscale: 0,
        sharpness,
        denoise,
      });
      setProgress(80);
      let finalCanvas = adjusted;
      if (format === "jpeg") {
        const white = document.createElement("canvas");
        white.width = adjusted.width;
        white.height = adjusted.height;
        const context = white.getContext("2d");
        if (context) {
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, white.width, white.height);
          context.drawImage(adjusted, 0, 0);
          finalCanvas = white;
        }
      }
      const blob = await canvasToBlob(
        finalCanvas,
        OUTPUT_MIME[format],
        format === "png" ? 1 : quality / 100,
      );
      setResult({
        blob,
        name: makeOutputName(file.name, OUTPUT_MIME[format], `${scale}x-enhanced`),
        width: finalCanvas.width,
        height: finalCanvas.height,
      });
      setProgress(100);
      toast("Enhancement complete.");
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Enhancement failed.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError("");
    setOriginal(null);
  };

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Source image" : "Add an image"}
            subtitle={
              original
                ? `Original: ${original.width} × ${original.height} px`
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
              accept="image/*,.heic,.heif"
              title="Drop an image to enhance"
              hint="JPG, PNG, WEBP, AVIF, GIF, HEIC · max 150 MB"
              actionLabel="Choose image"
            />
          ) : (
            <>
              <MediaStage label="Source image preview">
                {inputUrl && <img src={inputUrl} alt={file.name} />}
              </MediaStage>
              <div className="file-list">
                <FileRow name={file.name} size={file.size} onRemove={reset} />
              </div>
              {outputDimensions && (
                <div className="dimension-strip">
                  <span>
                    Source <strong>{original?.width} × {original?.height}</strong>
                  </span>
                  <span>
                    Output <strong>{outputDimensions.width} × {outputDimensions.height}</strong>
                  </span>
                  <span>
                    Detail <strong>{outputDimensions.megapixels.toFixed(1)} MP</strong>
                  </span>
                </div>
              )}
              {outputDimensions && outputDimensions.megapixels > 40 && (
                <Alert tone="info">
                  This upscale will exceed 40 megapixels and may take longer on some
                  devices. The processing limit is 42 MP.
                </Alert>
              )}
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Enhancement settings"
            subtitle={
              isAi
                ? "A tuned enhancement pipeline for photos."
                : "Sharpening, scaling, and detail recovery."
            }
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field label="Enhancement preset" hint="Start with a preset, then fine-tune below.">
              <div className="preset-chips">
                {(Object.keys(presets) as Array<keyof typeof presets>).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={cn(
                      "target-chip",
                      sharpness === presets[key].sharpness &&
                        denoise === presets[key].denoise &&
                        "is-active",
                    )}
                    onClick={() => applyPreset(key)}
                  >
                    {presets[key].label}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Scale" hint={`Final output: ${outputDimensions ? `${outputDimensions.width} × ${outputDimensions.height} px` : "add an image"}.`}>
              <Segmented
                value={scale}
                onChange={setScale}
                options={[
                  { value: "1", label: "1× Original" },
                  { value: "2", label: "2× HD" },
                  { value: "4", label: "4× Ultra" },
                ]}
                label="Upscale factor"
              />
            </Field>

            <Slider
              label="Sharpness"
              value={sharpness}
              min={0}
              max={100}
              onChange={setSharpness}
              hint="Adds edge definition. High values can introduce halos."
            />
            <Slider
              label="Noise reduction"
              value={denoise}
              min={0}
              max={100}
              onChange={setDenoise}
              hint="Smooths grain and compression artifacts before sharpening."
            />
            <Slider
              label="Contrast"
              value={contrast}
              min={-40}
              max={40}
              onChange={setContrast}
              formatValue={(value) => `${value > 0 ? "+" : ""}${value}`}
            />
            <Slider
              label="Saturation"
              value={saturation}
              min={-30}
              max={40}
              onChange={setSaturation}
              formatValue={(value) => `${value > 0 ? "+" : ""}${value}`}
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

            {processing && <Progress value={progress} label="Enhancing image" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={isUpscaler ? Expand : Sparkles}
              onClick={process}
              loading={processing}
              disabled={!file || !outputDimensions || outputDimensions.megapixels > 42}
            >
              {processing
                ? "Enhancing…"
                : isUpscaler
                  ? `Upscale ${scale}×`
                  : isAi
                    ? "Enhance quality"
                    : "Enhance image"}
            </Button>
            <p className="settings-footnote">
              Enhancement is computed locally. Larger images take a little longer.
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
                {inputUrl && <img src={inputUrl} alt="Before enhancement" />}
                <figcaption>Before · {original?.width} × {original?.height}</figcaption>
              </figure>
              <figure>
                {outputUrl && <img src={outputUrl} alt="After enhancement" />}
                <figcaption>
                  After · {result.width} × {result.height}{" "}
                  <span className={cn("enhance-badge")}>
                    <Sparkle size={12} /> Enhanced
                  </span>
                </figcaption>
              </figure>
            </div>
          }
          note="The output is a fresh render with no original metadata attached."
        />
      )}
    </>
  );
}
