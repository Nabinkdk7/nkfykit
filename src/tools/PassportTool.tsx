import { useEffect, useMemo, useState } from "react";
import {
  Check,
  FileImage,
  Printer,
  RotateCcw,
  ScanFace,
  UserRound,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  canvasToBlob,
  createCanvas,
  drawCover,
  drawImageToCanvas,
  loadImageFile,
  removeBackground,
} from "../lib/image";
import { cn, downloadBlob, formatBytes } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import {
  FileRow,
  Panel,
  PanelHeader,
  OutputBlock,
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
  Toggle,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type Spec = {
  id: string;
  label: string;
  note: string;
  widthMm: number;
  heightMm: number;
  px: [number, number];
};

const specs: Spec[] = [
  { id: "us", label: "United States", note: "2 × 2 in · passport", widthMm: 51, heightMm: 51, px: [600, 600] },
  { id: "eu", label: "EU / UK", note: "35 × 45 mm · passport", widthMm: 35, heightMm: 45, px: [413, 531] },
  { id: "in", label: "India", note: "35 × 45 mm · passport", widthMm: 35, heightMm: 45, px: [413, 531] },
  { id: "ca", label: "Canada", note: "50 × 70 mm · passport", widthMm: 50, heightMm: 70, px: [591, 827] },
  { id: "au", label: "Australia", note: "35 × 45 mm · passport", widthMm: 35, heightMm: 45, px: [413, 531] },
  { id: "cn", label: "China", note: "33 × 48 mm · passport", widthMm: 33, heightMm: 48, px: [390, 567] },
];

export function PassportTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [specId, setSpecId] = useState("us");
  const [zoom, setZoom] = useState(100);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [background, setBackground] = useState("#ffffff");
  const [cleanBackground, setCleanBackground] = useState(false);
  const [tolerance, setTolerance] = useState(35);
  const [layout, setLayout] = useState<"single" | "sheet">("single");
  const [format, setFormat] = useState<"jpeg" | "png">("jpeg");
  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof loadImageFile>> | null>(null);
  const [preview, setPreview] = useState("");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; name: string; width: number; height: number } | null>(null);
  const [error, setError] = useState("");
  const sourceUrl = useObjectUrl(file);
  const outputUrl = useObjectUrl(result?.blob);
  const toast = useToast();
  const spec = specs.find((item) => item.id === specId) ?? specs[0];

  useEffect(() => {
    let cancelled = false;
    if (!file) {
      setLoaded(null);
      setPreview("");
      return;
    }
    setError("");
    loadImageFile(file)
      .then((image) => {
        if (!cancelled) setLoaded(image);
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Could not load image.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  useEffect(() => {
    if (!loaded) return;
    const [width, height] = spec.px;
    const previewScale = 0.7;
    const photo = drawCover(
      loaded.element,
      width,
      height,
      background,
      (offsetX / 100) * width,
      (offsetY / 100) * height,
      zoom / 100,
    );
    const scaled = createCanvas(width * previewScale, height * previewScale);
    const context = scaled.getContext("2d");
    if (!context) return;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(photo, 0, 0, scaled.width, scaled.height);
    setPreview(scaled.toDataURL("image/png"));
    setResult(null);
  }, [loaded, spec, zoom, offsetX, offsetY, background]);

  const process = async () => {
    if (!file || !loaded) return;
    setProcessing(true);
    setProgress(10);
    setError("");
    setResult(null);
    try {
      let source: HTMLCanvasElement | HTMLImageElement = loaded.element;
      if (cleanBackground) {
        setProgress(25);
        const canvas = drawImageToCanvas(loaded.element, loaded.width, loaded.height);
        source = removeBackground(canvas, {
          tolerance,
          softness: 18,
          replaceColor: background,
        });
      }
      const [photoWidth, photoHeight] = spec.px;
      const photo = drawCover(
        source,
        photoWidth,
        photoHeight,
        background,
        (offsetX / 100) * photoWidth,
        (offsetY / 100) * photoHeight,
        zoom / 100,
      );
      setProgress(60);

      let finalCanvas = photo;
      if (layout === "sheet") {
        const sheet = createCanvas(1200, 1800);
        const context = sheet.getContext("2d");
        if (!context) throw new Error("Canvas is not supported in this browser.");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, sheet.width, sheet.height);
        const columns = 2;
        const rows = 3;
        const gap = 18;
        const gridWidth = photoWidth * columns + gap * (columns - 1);
        const gridHeight = photoHeight * rows + gap * (rows - 1);
        const startX = (sheet.width - gridWidth) / 2;
        const startY = (sheet.height - gridHeight) / 2;
        for (let row = 0; row < rows; row += 1) {
          for (let column = 0; column < columns; column += 1) {
            context.drawImage(
              photo,
              startX + column * (photoWidth + gap),
              startY + row * (photoHeight + gap),
            );
          }
        }
        finalCanvas = sheet;
      }

      setProgress(82);
      const mime = format === "jpeg" ? "image/jpeg" : "image/png";
      const blob = await canvasToBlob(finalCanvas, mime, 0.95);
      setResult({
        blob,
        name: `nkfykit-passport-${spec.id}-${layout}.${format === "jpeg" ? "jpg" : "png"}`,
        width: finalCanvas.width,
        height: finalCanvas.height,
      });
      setProgress(100);
      toast(layout === "sheet" ? "Passport print sheet ready." : "Passport photo ready.");
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Could not create photo.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setLoaded(null);
    setPreview("");
    setResult(null);
    setError("");
    setZoom(100);
    setOffsetX(0);
    setOffsetY(0);
  };

  const sheetCount = 6;

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Photo preview" : "Add a portrait"}
            subtitle={
              file
                ? "Use zoom and position to frame your head and shoulders."
                : "Use a clear, front-facing photo with even lighting."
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
              title="Drop a portrait photo"
              hint="JPG, PNG, HEIC · best with a plain background"
              actionLabel="Choose photo"
            />
          ) : (
            <>
              <div className="passport-editor">
                <div className="passport-photo-wrap">
                  {preview ? (
                    <img src={preview} alt="Passport photo preview" />
                  ) : (
                    <div className="media-placeholder">
                      <FileImage size={28} />
                      <span>Preparing preview…</span>
                    </div>
                  )}
                  <span className="passport-guide passport-guide-head" />
                  <span className="passport-guide passport-guide-chin" />
                  <span className="passport-safe-label">Face guide · adjust below</span>
                </div>
                <div className="passport-info">
                  <span className="eyebrow">Selected spec</span>
                  <h3>{spec.label}</h3>
                  <p>{spec.note}</p>
                  <dl>
                    <div><dt>Print size</dt><dd>{spec.widthMm} × {spec.heightMm} mm</dd></div>
                    <div><dt>Pixels</dt><dd>{spec.px[0]} × {spec.px[1]} px</dd></div>
                    <div><dt>Print resolution</dt><dd>300 DPI</dd></div>
                    <div><dt>Layout</dt><dd>{layout === "sheet" ? "4 × 6 in print sheet" : "Single photo"}</dd></div>
                  </dl>
                  {sourceUrl && (
                    <div className="passport-source">
                      <img src={sourceUrl} alt="" />
                      <span>{file.name}<small>{formatBytes(file.size)}</small></span>
                    </div>
                  )}
                </div>
              </div>
              <div className="file-list">
                <FileRow name={file.name} size={file.size} onRemove={reset} />
              </div>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Photo setup"
            subtitle="Choose a country spec and align the portrait."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Field label="Document type / country">
              <Select
                value={specId}
                onChange={(event) => {
                  setSpecId(event.target.value);
                  setResult(null);
                }}
                options={specs.map((item) => ({ value: item.id, label: `${item.label} — ${item.note}` }))}
              />
            </Field>

            <Slider
              label="Zoom"
              value={zoom}
              min={90}
              max={180}
              onChange={setZoom}
              formatValue={(value) => `${value}%`}
            />
            <div className="settings-row">
              <Slider
                label="Move horizontally"
                value={offsetX}
                min={-30}
                max={30}
                onChange={setOffsetX}
                formatValue={(value) => `${value > 0 ? "+" : ""}${value}`}
              />
              <Slider
                label="Move vertically"
                value={offsetY}
                min={-30}
                max={30}
                onChange={setOffsetY}
                formatValue={(value) => `${value > 0 ? "+" : ""}${value}`}
              />
            </div>

            <Field label="Background color">
              <div className="background-swatches">
                {[
                  { color: "#ffffff", label: "White" },
                  { color: "#f2f2f0", label: "Off-white" },
                  { color: "#dbe7f0", label: "Light blue" },
                  { color: "#e7e7e7", label: "Light gray" },
                ].map((option) => (
                  <button
                    key={option.color}
                    type="button"
                    className={cn("color-swatch", background === option.color && "is-active")}
                    style={{ background: option.color }}
                    onClick={() => setBackground(option.color)}
                    aria-label={option.label}
                    title={option.label}
                  >
                    {background === option.color && <Check size={13} />}
                  </button>
                ))}
              </div>
            </Field>

            <Toggle
              checked={cleanBackground}
              onChange={setCleanBackground}
              label="Clean up the background"
              hint="Best for plain, high-contrast backdrops."
            />
            {cleanBackground && (
              <Slider
                label="Background tolerance"
                value={tolerance}
                min={5}
                max={85}
                onChange={setTolerance}
                formatValue={(value) => `${value}%`}
              />
            )}

            <Field label="Output layout">
              <Segmented
                value={layout}
                onChange={setLayout}
                options={[
                  { value: "single", label: "Single photo", icon: UserRound },
                  { value: "sheet", label: "Print sheet", icon: Printer },
                ]}
                label="Output layout"
              />
            </Field>

            {layout === "sheet" && (
              <Alert tone="info">
                The 4 × 6 in sheet includes {sheetCount} copies at 300 DPI, ready for
                photo printing.
              </Alert>
            )}

            <Field label="File format">
              <Segmented
                value={format}
                onChange={setFormat}
                options={[
                  { value: "jpeg", label: "JPG" },
                  { value: "png", label: "PNG" },
                ]}
                label="Output format"
              />
            </Field>

            {processing && <Progress value={progress} label="Building photo" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={ScanFace}
              onClick={process}
              loading={processing}
              disabled={!file || !loaded}
            >
              {processing ? "Creating photo…" : layout === "sheet" ? "Create print sheet" : "Create passport photo"}
            </Button>
            <p className="settings-footnote">
              Requirements vary by country. Double-check official guidance before printing.
            </p>
          </div>
        </Panel>
      </Workbench>

      {result && (
        <OutputBlock
          filename={result.name}
          size={result.blob.size}
          onDownload={() => downloadBlob(result.blob, result.name)}
          onReset={reset}
          preview={
            <div className={cn("passport-result", layout === "sheet" && "is-sheet")}>
              {outputUrl && <img src={outputUrl} alt={result.name} />}
            </div>
          }
          note={`${result.width} × ${result.height} px at 300 DPI · ${layout === "sheet" ? "6 copies on a 4 × 6 in sheet" : "single ID photo"}.`}
        />
      )}
    </>
  );
}
