import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  Crop,
  FileImage,
  ImageDown,
  Move,
  RotateCcw,
  Scaling,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  canvasToBlob,
  cropCanvas,
  drawImageToCanvas,
  loadImageFile,
  OUTPUT_MIME,
  type OutputFormat,
} from "../lib/image";
import { cn, downloadBlob, makeOutputName } from "../lib/utils";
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
  Select,
  Slider,
} from "../components/ui";
import { useToast } from "../components/Toast";

type CropState = { x: number; y: number; width: number; height: number };
type DragState = {
  mode: "move" | "resize";
  handle: "nw" | "ne" | "sw" | "se";
  startX: number;
  startY: number;
  crop: CropState;
  rect: DOMRect;
};

const ratios = [
  { value: "free", label: "Free", ratio: null },
  { value: "1:1", label: "1:1", ratio: 1 },
  { value: "4:5", label: "4:5", ratio: 4 / 5 },
  { value: "3:2", label: "3:2", ratio: 3 / 2 },
  { value: "16:9", label: "16:9", ratio: 16 / 9 },
  { value: "9:16", label: "9:16", ratio: 9 / 16 },
] as const;

export function CropperTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  const [crop, setCrop] = useState<CropState>({ x: 0, y: 0, width: 0, height: 0 });
  const [ratioKey, setRatioKey] = useState<(typeof ratios)[number]["value"]>("free");
  const [format, setFormat] = useState<OutputFormat>("jpeg");
  const [quality, setQuality] = useState(92);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null);
  const [error, setError] = useState("");
  const dragging = useRef<DragState | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  const activeRatio = ratios.find((entry) => entry.value === ratioKey)?.ratio ?? null;

  const setCropForRatio = (
    dimensions: { width: number; height: number },
    ratio: number | null,
  ) => {
    const { width: imageWidth, height: imageHeight } = dimensions;
    if (!ratio) {
      const width = imageWidth * 0.8;
      const height = imageHeight * 0.8;
      setCrop({
        x: (imageWidth - width) / 2,
        y: (imageHeight - height) / 2,
        width,
        height,
      });
      return;
    }
    let width = imageWidth * 0.86;
    let height = width / ratio;
    if (height > imageHeight * 0.86) {
      height = imageHeight * 0.86;
      width = height * ratio;
    }
    setCrop({
      x: (imageWidth - width) / 2,
      y: (imageHeight - height) / 2,
      width,
      height,
    });
  };

  useEffect(() => {
    if (!file) {
      setImageUrl("");
      setNatural(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    let cancelled = false;
    loadImageFile(file)
      .then((loaded) => {
        if (cancelled) return;
        const dimensions = { width: loaded.width, height: loaded.height };
        setNatural(dimensions);
        setCropForRatio(dimensions, activeRatio);
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Could not load image.");
        }
      });
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
    // The ratio is applied when the user changes it, not on every crop move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  useEffect(() => {
    setResult(null);
    setError("");
  }, [file, ratioKey, format, quality]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const drag = dragging.current;
      if (!drag || !natural) return;
      const scaleX = natural.width / drag.rect.width;
      const scaleY = natural.height / drag.rect.height;
      const deltaX = (event.clientX - drag.startX) * scaleX;
      const deltaY = (event.clientY - drag.startY) * scaleY;
      const minSize = Math.max(20, Math.min(natural.width, natural.height) * 0.04);

      if (drag.mode === "move") {
        setCrop({
          ...drag.crop,
          x: Math.min(
            Math.max(0, drag.crop.x + deltaX),
            natural.width - drag.crop.width,
          ),
          y: Math.min(
            Math.max(0, drag.crop.y + deltaY),
            natural.height - drag.crop.height,
          ),
        });
        return;
      }

      const handle = drag.handle;
      let width = drag.crop.width;
      let height = drag.crop.height;
      let x = drag.crop.x;
      let y = drag.crop.y;

      if (activeRatio) {
        const reverseX = handle === "nw" || handle === "sw";
        const rawWidth = width + (reverseX ? -deltaX : deltaX);
        const maxWidth = reverseX
          ? drag.crop.width + drag.crop.x
          : natural.width - drag.crop.x;
        width = Math.min(Math.max(minSize, rawWidth), maxWidth);
        height = width / activeRatio;
        const maxHeight = handle.startsWith("n") ? drag.crop.height + drag.crop.y : natural.height - drag.crop.y;
        if (height > maxHeight) {
          height = maxHeight;
          width = height * activeRatio;
        }
        if (reverseX) x = drag.crop.x + drag.crop.width - width;
        if (handle.startsWith("n")) y = drag.crop.y + drag.crop.height - height;
      } else {
        if (handle === "se") {
          width = Math.min(Math.max(minSize, drag.crop.width + deltaX), natural.width - drag.crop.x);
          height = Math.min(Math.max(minSize, drag.crop.height + deltaY), natural.height - drag.crop.y);
        } else if (handle === "sw") {
          width = Math.min(
            Math.max(minSize, drag.crop.width - deltaX),
            drag.crop.x + drag.crop.width,
          );
          height = Math.min(Math.max(minSize, drag.crop.height + deltaY), natural.height - drag.crop.y);
          x = drag.crop.x + drag.crop.width - width;
        } else if (handle === "ne") {
          width = Math.min(Math.max(minSize, drag.crop.width + deltaX), natural.width - drag.crop.x);
          height = Math.min(
            Math.max(minSize, drag.crop.height - deltaY),
            drag.crop.y + drag.crop.height,
          );
          y = drag.crop.y + drag.crop.height - height;
        } else {
          width = Math.min(
            Math.max(minSize, drag.crop.width - deltaX),
            drag.crop.x + drag.crop.width,
          );
          height = Math.min(
            Math.max(minSize, drag.crop.height - deltaY),
            drag.crop.y + drag.crop.height,
          );
          x = drag.crop.x + drag.crop.width - width;
          y = drag.crop.y + drag.crop.height - height;
        }
      }

      width = Math.min(width, natural.width);
      height = Math.min(height, natural.height);
      x = Math.min(Math.max(0, x), natural.width - width);
      y = Math.min(Math.max(0, y), natural.height - height);
      setCrop({ x, y, width, height });
    };
    const onUp = () => {
      dragging.current = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [natural, activeRatio]);

  const startDrag = (
    event: ReactPointerEvent<HTMLElement>,
    mode: "move" | "resize",
    handle: DragState["handle"] = "se",
  ) => {
    if (!stageRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = stageRef.current.getBoundingClientRect();
    dragging.current = {
      mode,
      handle,
      startX: event.clientX,
      startY: event.clientY,
      crop,
      rect,
    };
  };

  const process = async () => {
    if (!file || !natural) return;
    setProcessing(true);
    setProgress(30);
    setResult(null);
    setError("");
    try {
      const loaded = await loadImageFile(file);
      const source = drawImageToCanvas(loaded.element, loaded.width, loaded.height);
      const canvas = cropCanvas(source, {
        x: Math.round(crop.x),
        y: Math.round(crop.y),
        width: Math.max(1, Math.round(crop.width)),
        height: Math.max(1, Math.round(crop.height)),
      });
      setProgress(70);
      let finalCanvas = canvas;
      if (format === "jpeg") {
        const white = document.createElement("canvas");
        white.width = canvas.width;
        white.height = canvas.height;
        const context = white.getContext("2d");
        if (context) {
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, white.width, white.height);
          context.drawImage(canvas, 0, 0);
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
        name: makeOutputName(
          file.name,
          OUTPUT_MIME[format],
          `${Math.round(crop.width)}x${Math.round(crop.height)}`,
        ),
      });
      setProgress(100);
      toast("Image cropped successfully.");
    } catch (processError) {
      setError(processError instanceof Error ? processError.message : "Crop failed.");
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError("");
    setNatural(null);
    setImageUrl("");
  };

  const resultUrl = useMemo(
    () => (result ? URL.createObjectURL(result.blob) : ""),
    [result],
  );
  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  const cropStyle = natural
    ? {
        left: `${(crop.x / natural.width) * 100}%`,
        top: `${(crop.y / natural.height) * 100}%`,
        width: `${(crop.width / natural.width) * 100}%`,
        height: `${(crop.height / natural.height) * 100}%`,
      }
    : undefined;

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Crop your image" : "Add an image"}
            subtitle={
              natural
                ? `Drag the box to reposition. Use a corner to resize. ${natural.width} × ${natural.height} px source.`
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
              title="Drop an image to crop"
              hint="JPG, PNG, WEBP, AVIF, GIF, HEIC · max 150 MB"
              actionLabel="Choose image"
            />
          ) : (
            <>
              <div className="crop-stage" ref={stageRef}>
                {imageUrl && <img src={imageUrl} alt={file.name} draggable={false} />}
                {natural && crop.width > 0 && (
                  <div
                    className="crop-box"
                    style={cropStyle}
                    onPointerDown={(event) => startDrag(event, "move")}
                  >
                    <span className="crop-grid-h" />
                    <span className="crop-grid-v" />
                    <span className="crop-size-label">
                      {Math.round(crop.width)} × {Math.round(crop.height)}
                    </span>
                    {(["nw", "ne", "sw", "se"] as const).map((handle) => (
                      <button
                        key={handle}
                        type="button"
                        className={`crop-handle crop-handle-${handle}`}
                        aria-label={`Resize from ${handle} corner`}
                        onPointerDown={(event) => startDrag(event, "resize", handle)}
                      />
                    ))}
                  </div>
                )}
                <span className="crop-move-hint">
                  <Move size={13} /> Drag to adjust
                </span>
              </div>
              <div className="file-list">
                <FileRow name={file.name} size={file.size} onRemove={reset} />
              </div>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Crop settings"
            subtitle="Choose a ratio, then drag to frame the shot."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field label="Aspect ratio" hint="Pick a fixed ratio or crop freely.">
              <div className="ratio-grid">
                {ratios.map((ratio) => (
                  <button
                    key={ratio.value}
                    type="button"
                    className={cn("ratio-chip", ratioKey === ratio.value && "is-active")}
                    onClick={() => {
                      setRatioKey(ratio.value);
                      if (natural) setCropForRatio(natural, ratio.ratio);
                    }}
                  >
                    {ratio.label}
                  </button>
                ))}
              </div>
            </Field>

            {natural && crop.width > 0 && (
              <div className="dimension-strip is-stacked">
                <span>
                  Selected <strong>{Math.round(crop.width)} × {Math.round(crop.height)} px</strong>
                </span>
                <span>
                  Position <strong>{Math.round(crop.x)}, {Math.round(crop.y)}</strong>
                </span>
              </div>
            )}

            <div className="settings-row">
              <Field label="Format">
                <Select
                  value={format}
                  onChange={(event) => setFormat(event.target.value as OutputFormat)}
                  options={[
                    { value: "jpeg", label: "JPG" },
                    { value: "png", label: "PNG" },
                    { value: "webp", label: "WEBP" },
                  ]}
                />
              </Field>
              <Field label="Quality">
                <Select
                  value={String(quality)}
                  onChange={(event) => setQuality(Number(event.target.value))}
                  options={[
                    { value: "82", label: "Good · 82%" },
                    { value: "92", label: "High · 92%" },
                    { value: "100", label: "Maximum · 100%" },
                  ]}
                />
              </Field>
            </div>

            {processing && <Progress value={progress} label="Cropping image" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={Crop}
              onClick={process}
              loading={processing}
              disabled={!file || !natural || crop.width < 1}
            >
              {processing ? "Cropping…" : "Crop image"}
            </Button>
            <p className="settings-footnote">
              The crop is applied to a full-resolution copy of your image.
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
            <div className="cropped-result checkerboard">
              {resultUrl && <img src={resultUrl} alt={result.name} />}
            </div>
          }
          note="Metadata is stripped from the cropped result."
        />
      )}
    </>
  );
}
