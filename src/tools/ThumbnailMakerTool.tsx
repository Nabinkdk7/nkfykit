import { useEffect, useRef, useState } from "react";
import {
  Download,
  ImagePlus,
  Play,
  RotateCcw,
  Type,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  canvasToBlob,
  drawCover,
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
  TextArea,
  TextInput,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type Position = "left" | "right" | "bottom";

const WIDTH = 1280;
const HEIGHT = 720;

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (context.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  });
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

export function ThumbnailMakerTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [headline, setHeadline] = useState("Make every thumbnail count");
  const [subline, setSubline] = useState("A clear, bold headline in seconds");
  const [position, setPosition] = useState<Position>("left");
  const [fontSize, setFontSize] = useState(76);
  const [overlay, setOverlay] = useState(55);
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [quality, setQuality] = useState(90);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileUrl = useObjectUrl(file);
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
  }, [headline, subline, position, fontSize, overlay, format, quality]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.fillStyle = "#0a0a0a";
    context.fillRect(0, 0, WIDTH, HEIGHT);

    if (loaded) {
      const base = drawCover(loaded.element, WIDTH, HEIGHT, "#0a0a0a");
      context.drawImage(base, 0, 0);
    }

    const strength = overlay / 100;
    if (strength > 0) {
      const gradient =
        position === "bottom"
          ? context.createLinearGradient(0, HEIGHT * 0.35, 0, HEIGHT)
          : position === "right"
            ? context.createLinearGradient(WIDTH, 0, WIDTH * 0.28, 0)
            : context.createLinearGradient(0, 0, WIDTH * 0.72, 0);
      gradient.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
      gradient.addColorStop(
        1,
        position === "bottom" ? `rgba(0, 0, 0, ${strength * 0.85})` : "rgba(0, 0, 0, 0)",
      );
      context.fillStyle = gradient;
      context.fillRect(0, 0, WIDTH, HEIGHT);
    }

    const align: CanvasTextAlign = position === "right" ? "right" : "left";
    const anchorX =
      position === "right" ? WIDTH - 90 : position === "bottom" ? WIDTH / 2 : 90;
    const maxWidth = position === "bottom" ? WIDTH - 220 : WIDTH * 0.62;
    const textColor = "#ffffff";

    context.save();
    context.textAlign = align;
    context.shadowColor = "rgba(0, 0, 0, 0.45)";
    context.shadowBlur = 22;
    context.shadowOffsetY = 4;

    const titleSize = Math.min(fontSize, 120);
    context.font = `700 ${titleSize}px Inter, system-ui, sans-serif`;
    const lines = wrapText(context, headline || "Your headline", maxWidth);
    const lineHeight = titleSize * 1.08;
    const subSize = Math.max(24, Math.round(titleSize * 0.32));
    const blockHeight = lines.length * lineHeight + (subline ? subSize + 34 : 0);
    let startY =
      position === "bottom"
        ? HEIGHT - 84 - blockHeight
        : (HEIGHT - blockHeight) / 2 + titleSize * 0.82;
    if (startY < 70) startY = 70;

    lines.forEach((line, index) => {
      context.fillStyle = textColor;
      context.fillText(line, anchorX, startY + index * lineHeight);
    });

    if (subline) {
      context.font = `400 ${subSize}px Inter, system-ui, sans-serif`;
      context.globalAlpha = 0.82;
      context.fillStyle = textColor;
      const subY = startY + (lines.length - 1) * lineHeight + subSize + 28;
      wrapText(context, subline, maxWidth)
        .slice(0, 2)
        .forEach((line, index) => {
          context.fillText(line, anchorX, subY + index * (subSize * 1.25));
        });
      context.globalAlpha = 1;
    }
    context.restore();

    if (!loaded) {
      context.fillStyle = "rgba(255, 255, 255, 0.06)";
      context.fillRect(0, 0, WIDTH, HEIGHT);
      context.strokeStyle = "rgba(255, 255, 255, 0.18)";
      context.setLineDash([10, 10]);
      context.strokeRect(28, 28, WIDTH - 56, HEIGHT - 56);
      context.setLineDash([]);
      context.fillStyle = "rgba(255, 255, 255, 0.7)";
      context.font = "500 22px Inter, system-ui, sans-serif";
      context.textAlign = "center";
      context.fillText("Add an image to preview your thumbnail", WIDTH / 2, HEIGHT / 2 + 8);
    }
  }, [loaded, headline, subline, position, fontSize, overlay]);

  const download = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    try {
      const mime = format === "png" ? "image/png" : "image/jpeg";
      const blob = await canvasToBlob(canvas, mime, quality / 100);
      const name = `youtube-thumbnail-${Date.now()}.${format === "png" ? "png" : "jpg"}`;
      setResult({ blob, name });
      toast("Thumbnail rendered at 1280 × 720.");
    } catch (exportError) {
      setError(
        exportError instanceof Error ? exportError.message : "Export failed.",
      );
    } finally {
      setExporting(false);
    }
  };

  const reset = () => {
    setFile(null);
    setLoaded(null);
    setHeadline("Make every thumbnail count");
    setSubline("A clear, bold headline in seconds");
    setPosition("left");
    setResult(null);
    setError("");
  };

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title="Thumbnail canvas"
            subtitle="1280 × 720 · YouTube-ready 16:9"
            eyebrow="Preview"
            action={
              file ? (
                <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset}>
                  Reset
                </Button>
              ) : undefined
            }
          />
          <div className="thumbnail-stage">
            <canvas ref={canvasRef} className="thumbnail-canvas" aria-label="Thumbnail preview" />
          </div>
          {file ? (
            <div className="thumbnail-file">
              <span className="thumbnail-file-thumb">
                {fileUrl ? <img src={fileUrl} alt="" /> : <ImagePlus size={18} />}
              </span>
              <span>
                <strong>{file.name}</strong>
                <span>{formatBytes(file.size)}</span>
              </span>
              <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                Replace
              </Button>
            </div>
          ) : (
            <FileDropzone
              onFiles={(files) => setFile(files[0] ?? null)}
              accept="image/*,.heic,.heif"
              compact
              title="Add a background image"
              hint="PNG, JPG, WEBP, or HEIC · optional, a solid background also works"
              actionLabel="Choose image"
            />
          )}
          {error && <Alert tone="error">{error}</Alert>}
          <div className="thumbnail-tip">
            <Play size={16} />
            <span>
              Keep text inside the left 60% of the frame so the duration badge
              never covers your headline.
            </span>
          </div>
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Headline & layout"
            subtitle="Everything updates live on the canvas."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field label="Headline">
              <TextInput
                value={headline}
                onChange={(event) => setHeadline(event.target.value)}
                placeholder="Your big idea"
                maxLength={90}
              />
            </Field>
            <Field label="Supporting line" optional>
              <TextArea
                value={subline}
                onChange={(event) => setSubline(event.target.value)}
                rows={2}
                placeholder="A short supporting line"
                maxLength={140}
              />
            </Field>
            <Field label="Text placement">
              <Segmented
                value={position}
                onChange={setPosition}
                options={[
                  { value: "left", label: "Left" },
                  { value: "right", label: "Right" },
                  { value: "bottom", label: "Bottom" },
                ]}
              />
            </Field>
            <Slider
              label="Headline size"
              value={fontSize}
              min={40}
              max={120}
              onChange={setFontSize}
              formatValue={(value) => `${value} px`}
            />
            <Slider
              label="Image overlay"
              value={overlay}
              min={0}
              max={90}
              onChange={setOverlay}
              formatValue={(value) => `${value}%`}
              hint="Darken the image so white text stays readable."
            />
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
                    { value: "90", label: "High" },
                    { value: "80", label: "Balanced" },
                  ]}
                />
              </Field>
            </div>

            <Button
              size="lg"
              fullWidth
              icon={Download}
              onClick={download}
              loading={exporting}
            >
              {exporting ? "Rendering…" : "Render thumbnail"}
            </Button>
            <p className="settings-footnote">
              <Type size={13} /> Text is rendered with your system's Inter font
              and exported as a flattened image.
            </p>
          </div>
        </Panel>
      </Workbench>

      {result && outputUrl && (
        <OutputBlock
          filename={result.name}
          size={result.blob.size}
          title="Thumbnail ready"
          onDownload={() => downloadBlob(result.blob, result.name)}
          onReset={() => setResult(null)}
          preview={
            <MediaStage>
              <img src={outputUrl} alt="Rendered thumbnail" className="output-image" />
            </MediaStage>
          }
        />
      )}
    </>
  );
}
