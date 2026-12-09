import { useEffect, useRef, useState } from "react";
import {
  Download,
  Grid3X3,
  ImagePlus,
  RotateCcw,
  Stamp,
  Type,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  canvasToBlob,
  loadImageFile,
  type LoadedImage,
} from "../lib/image";
import { downloadBlob, formatBytes } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import {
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
  Segmented,
  Select,
  Slider,
  TextInput,
  Toggle,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type Anchor =
  | "top-left"
  | "top-center"
  | "top-right"
  | "middle-left"
  | "center"
  | "middle-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

const ANCHORS: Array<{ value: Anchor; label: string }> = [
  { value: "top-left", label: "↖" },
  { value: "top-center", label: "↑" },
  { value: "top-right", label: "↗" },
  { value: "middle-left", label: "←" },
  { value: "center", label: "•" },
  { value: "middle-right", label: "→" },
  { value: "bottom-left", label: "↙" },
  { value: "bottom-center", label: "↓" },
  { value: "bottom-right", label: "↘" },
];

export function WatermarkTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [text, setText] = useState("© NKfyKit");
  const [anchor, setAnchor] = useState<Anchor>("bottom-right");
  const [opacity, setOpacity] = useState(42);
  const [size, setSize] = useState(4);
  const [rotation, setRotation] = useState(0);
  const [color, setColor] = useState<"white" | "black">("white");
  const [tiled, setTiled] = useState(false);
  const [spacing, setSpacing] = useState(22);
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [quality, setQuality] = useState(92);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sourceUrl = useObjectUrl(file);
  const outputUrl = useObjectUrl(result?.blob);
  const toast = useToast();

  useEffect(() => {
    if (!file) {
      setLoaded(null);
      return;
    }
    let cancelled = false;
    setError("");
    loadImageFile(file)
      .then((image) => {
        if (!cancelled) setLoaded(image);
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not open that image.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  useEffect(() => {
    setResult(null);
  }, [text, anchor, opacity, size, rotation, color, tiled, spacing, format, quality]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loaded) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    canvas.width = loaded.width;
    canvas.height = loaded.height;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(loaded.element, 0, 0, loaded.width, loaded.height);

    const label = text.trim();
    if (!label) return;
    const fontSize = Math.max(12, Math.round((Math.min(canvas.width, canvas.height) * size) / 100));
    const margin = Math.round(Math.min(canvas.width, canvas.height) * 0.035);
    context.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
    context.fillStyle = color === "white" ? "#ffffff" : "#0a0a0a";
    context.globalAlpha = opacity / 100;
    context.shadowColor =
      color === "white" ? "rgba(0, 0, 0, 0.45)" : "rgba(255, 255, 255, 0.35)";
    context.shadowBlur = Math.max(2, fontSize * 0.16);
    context.textAlign = "center";
    context.textBaseline = "middle";

    if (tiled) {
      const metrics = context.measureText(label);
      const gap = Math.max(fontSize * 2.4, (Math.min(canvas.width, canvas.height) * spacing) / 100);
      const stepX = metrics.width + gap;
      const stepY = fontSize + gap * 0.82;
      context.save();
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate((rotation * Math.PI) / 180);
      const diagonal = Math.ceil(Math.sqrt(canvas.width ** 2 + canvas.height ** 2) / 2);
      for (let y = -diagonal; y <= diagonal; y += stepY) {
        for (let x = -diagonal; x <= diagonal; x += stepX) {
          context.fillText(label, x, y);
        }
      }
      context.restore();
    } else {
      const metrics = context.measureText(label);
      const halfWidth = Math.min(metrics.width / 2, canvas.width / 2 - margin);
      let x = canvas.width / 2;
      let y = canvas.height / 2;
      if (anchor.includes("left")) x = margin + halfWidth;
      if (anchor.includes("right")) x = canvas.width - margin - halfWidth;
      if (anchor.startsWith("top")) y = margin + fontSize / 2;
      if (anchor.startsWith("bottom")) y = canvas.height - margin - fontSize / 2;
      context.save();
      context.translate(x, y);
      context.rotate((rotation * Math.PI) / 180);
      context.fillText(label, 0, 0);
      context.restore();
    }
  }, [loaded, text, anchor, opacity, size, rotation, color, tiled, spacing]);

  const exportImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !loaded) return;
    setExporting(true);
    try {
      const mime = format === "png" ? "image/png" : "image/jpeg";
      const blob = await canvasToBlob(canvas, mime, format === "png" ? undefined : quality / 100);
      const name = `${file?.name.replace(/\.[^.]+$/, "") ?? "image"}-watermarked.${format === "png" ? "png" : "jpg"}`;
      setResult({ blob, name });
      toast("Watermarked image ready.");
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  };

  const reset = () => {
    setFile(null);
    setLoaded(null);
    setResult(null);
    setError("");
  };

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Watermark preview" : "Add an image"}
            subtitle={
              file
                ? `${loaded?.width ?? "—"} × ${loaded?.height ?? "—"} px · ${formatBytes(file.size)}`
                : "Text watermarks with precise position, size, and opacity."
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
              title="Drop an image to watermark"
              hint="PNG, JPG, WEBP, or HEIC · max 60 MB"
              actionLabel="Choose image"
            />
          ) : (
            <>
              <div className="watermark-stage">
                <canvas ref={canvasRef} aria-label="Watermarked preview" />
              </div>
              <div className="watermark-stage-foot">
                <span>
                  <Stamp size={14} /> Watermark composites on the original dimensions
                </span>
                {sourceUrl && (
                  <span className="watermark-source-name">{file.name}</span>
                )}
              </div>
              {error && <Alert tone="error">{error}</Alert>}
              {loaded && (
                <div className="watermark-actions">
                  <Button
                    icon={Download}
                    onClick={exportImage}
                    loading={exporting}
                    disabled={!text.trim()}
                  >
                    {exporting ? "Rendering…" : "Apply & download"}
                  </Button>
                  <Button variant="secondary" onClick={() => setFile(null)}>
                    Replace image
                  </Button>
                </div>
              )}
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Watermark style"
            subtitle="Live preview · non-destructive until export."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field label="Watermark text" hint="Keep it short for the cleanest result.">
              <TextInput
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="© Your name"
                maxLength={60}
              />
            </Field>
            <Field label="Position" hint={tiled ? "Position is ignored when tiling is on." : undefined}>
              <div className={tiled ? "anchor-grid is-disabled" : "anchor-grid"}>
                {ANCHORS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={anchor === item.value ? "anchor-button is-active" : "anchor-button"}
                    onClick={() => setAnchor(item.value)}
                    aria-label={`Place watermark ${item.value.replace("-", " ")}`}
                    aria-pressed={anchor === item.value}
                    disabled={tiled}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </Field>
            <Segmented
              value={color}
              onChange={setColor}
              label="Watermark color"
              options={[
                { value: "white", label: "White" },
                { value: "black", label: "Black" },
              ]}
            />
            <Slider
              label="Opacity"
              value={opacity}
              min={5}
              max={100}
              onChange={setOpacity}
              formatValue={(value) => `${value}%`}
            />
            <Slider
              label="Size"
              value={size}
              min={1}
              max={16}
              onChange={setSize}
              formatValue={(value) => `${value}% of short side`}
            />
            <Slider
              label="Rotation"
              value={rotation}
              min={-90}
              max={90}
              onChange={setRotation}
              formatValue={(value) => `${value}°`}
            />
            <Toggle
              checked={tiled}
              onChange={setTiled}
              label="Tile across the image"
              hint="Harder to crop out; great for proofs and previews."
            />
            {tiled && (
              <Slider
                label="Tile spacing"
                value={spacing}
                min={8}
                max={60}
                onChange={setSpacing}
                formatValue={(value) => `${value}%`}
              />
            )}
            <div className="settings-row">
              <Field label="Format">
                <Select
                  value={format}
                  onChange={(event) => setFormat(event.target.value as typeof format)}
                  options={[
                    { value: "png", label: "PNG" },
                    { value: "jpeg", label: "JPG" },
                  ]}
                />
              </Field>
              <Field label="Quality">
                <Select
                  value={String(quality)}
                  onChange={(event) => setQuality(Number(event.target.value))}
                  options={[
                    { value: "100", label: "Maximum" },
                    { value: "92", label: "High" },
                    { value: "82", label: "Balanced" },
                  ]}
                />
              </Field>
            </div>
            <div className="setting-summary">
              <span><Type size={15} /> Inter semibold</span>
              <span><Grid3X3 size={15} /> {tiled ? "Tiled" : "Single"}</span>
            </div>
            <p className="settings-footnote">
              Exported at full resolution with the watermark permanently
              composited. Keep a clean original if you may need one later.
            </p>
          </div>
        </Panel>
      </Workbench>

      {result && outputUrl && (
        <OutputBlock
          filename={result.name}
          size={result.blob.size}
          title="Watermarked image ready"
          onDownload={() => downloadBlob(result.blob, result.name)}
          onReset={() => setResult(null)}
          preview={
            <MediaStage checkerboard>
              <img src={outputUrl} alt="Watermarked result" className="output-image" />
            </MediaStage>
          }
        />
      )}
    </>
  );
}
