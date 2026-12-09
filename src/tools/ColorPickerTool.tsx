import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  Check,
  Copy,
  ImagePlus,
  Pipette,
  RotateCcw,
  Pentagon,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  createCanvas,
  drawImageToCanvas,
  getImageColors,
  loadImageFile,
  rgbToHex,
  rgbToHsl,
  type LoadedImage,
} from "../lib/image";
import { formatBytes } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import { Panel, PanelHeader, Workbench } from "../components/ToolWorkspace";
import { Alert, Button } from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type Color = { r: number; g: number; b: number };

type EyeDropperResult = { sRGBHex: string };
type EyeDropperConstructor = new () => {
  open: () => Promise<EyeDropperResult>;
};

function hexToRgb(hex: string): Color {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((char) => char + char)
          .join("")
      : clean;
  return {
    r: parseInt(full.slice(0, 2), 16) || 0,
    g: parseInt(full.slice(2, 4), 16) || 0,
    b: parseInt(full.slice(4, 6), 16) || 0,
  };
}

export function ColorPickerTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [palette, setPalette] = useState<Color[]>([]);
  const [current, setCurrent] = useState<Color>({ r: 17, g: 17, b: 17 });
  const [picked, setPicked] = useState<{ x: number; y: number } | null>(null);
  const [copiedField, setCopiedField] = useState("");
  const [error, setError] = useState("");
  const sampleRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const fileUrl = useObjectUrl(file);
  const toast = useToast();

  useEffect(() => {
    if (!file) {
      setLoaded(null);
      setPalette([]);
      sampleRef.current = null;
      return;
    }
    let cancelled = false;
    setError("");
    setPalette([]);
    loadImageFile(file)
      .then((image) => {
        if (cancelled) return;
        setLoaded(image);
        const canvas =
          image.width * image.height > 4_500_000
            ? (() => {
                const scale = Math.sqrt(4_500_000 / (image.width * image.height));
                const resized = createCanvas(image.width * scale, image.height * scale);
                const context = resized.getContext("2d");
                context?.drawImage(image.element, 0, 0, resized.width, resized.height);
                return resized;
              })()
            : drawImageToCanvas(image.element);
        sampleRef.current = canvas;
        const colors = getImageColors(canvas, 10);
        setPalette(colors);
        if (colors[0]) setCurrent(colors[0]);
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

  const sampleAt = (event: MouseEvent<HTMLDivElement>) => {
    const image = imageRef.current;
    const canvas = sampleRef.current;
    if (!image || !canvas) return;
    const rect = image.getBoundingClientRect();
    const boxRatio = rect.width / rect.height;
    const imageRatio = canvas.width / canvas.height;
    let renderWidth = rect.width;
    let renderHeight = rect.height;
    if (imageRatio > boxRatio) {
      renderHeight = rect.width / imageRatio;
    } else {
      renderWidth = rect.height * imageRatio;
    }
    const offsetX = (rect.width - renderWidth) / 2;
    const offsetY = (rect.height - renderHeight) / 2;
    const localX = event.clientX - rect.left - offsetX;
    const localY = event.clientY - rect.top - offsetY;
    if (localX < 0 || localY < 0 || localX > renderWidth || localY > renderHeight) {
      return;
    }
    const x = Math.min(canvas.width - 1, Math.floor((localX / renderWidth) * canvas.width));
    const y = Math.min(canvas.height - 1, Math.floor((localY / renderHeight) * canvas.height));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const data = context.getImageData(x, y, 1, 1).data;
    setCurrent({ r: data[0], g: data[1], b: data[2] });
    setPicked({ x, y });
  };

  const useScreenPicker = async () => {
    const EyeDropper = (window as unknown as { EyeDropper?: EyeDropperConstructor })
      .EyeDropper;
    if (!EyeDropper) {
      toast("Your browser doesn't support the screen eyedropper.", "error");
      return;
    }
    try {
      const result = await new EyeDropper().open();
      setCurrent(hexToRgb(result.sRGBHex));
      setPicked(null);
      toast("Color captured from the screen.");
    } catch {
      // The user dismissed the eyedropper.
    }
  };

  const copyValue = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      toast(`${label} copied.`);
      window.setTimeout(() => setCopiedField(""), 1600);
    } catch {
      toast("Clipboard access was blocked.", "error");
    }
  };

  const hex = rgbToHex(current.r, current.g, current.b);
  const hsl = rgbToHsl(current.r, current.g, current.b);
  const rgb = `rgb(${current.r}, ${current.g}, ${current.b})`;
  const hslValue = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;

  return (
    <Workbench>
      <Panel className="workspace-editor">
        <PanelHeader
          title={file ? "Click the image to sample" : "Add an image"}
          subtitle={
            loaded
              ? `${loaded.width} × ${loaded.height} px · click any pixel for an exact reading`
              : "Everything is sampled locally in your browser."
          }
          action={
            file ? (
              <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => setFile(null)}>
                Clear
              </Button>
            ) : undefined
          }
        />
        {!file ? (
          <FileDropzone
            onFiles={(files) => setFile(files[0] ?? null)}
            accept="image/*,.heic,.heif"
            title="Drop an image to sample"
            hint="PNG, JPG, WEBP, or HEIC · max 50 MB"
            actionLabel="Choose image"
          />
        ) : (
          <>
            <div
              className="color-stage"
              onClick={sampleAt}
              role="img"
              aria-label="Click to sample a color from the image"
            >
              {fileUrl ? (
                <img ref={imageRef} src={fileUrl} alt="Color sampling source" />
              ) : (
                <span className="color-placeholder"><ImagePlus size={26} /></span>
              )}
              <span className="color-crosshair" aria-hidden="true" />
            </div>
            <div className="color-stage-foot">
              <span>
                <Pipette size={14} /> Click the image for a pixel color
              </span>
              {picked && <span>Pixel {picked.x}, {picked.y}</span>}
            </div>

            <div className="color-current">
              <span
                className="color-current-swatch"
                style={{ background: hex }}
                aria-label={`Current color ${hex}`}
              />
              <div className="color-current-copy">
                <span className="eyebrow">Selected color</span>
                <strong>{hex}</strong>
                <span>{rgb}</span>
                <span>{hslValue}</span>
              </div>
              <div className="color-actions">
                {[
                  { label: "HEX", value: hex },
                  { label: "RGB", value: rgb },
                  { label: "HSL", value: hslValue },
                ].map((entry) => (
                  <button
                    key={entry.label}
                    type="button"
                    className="color-copy-button"
                    onClick={() => copyValue(entry.value, entry.label)}
                  >
                    {copiedField === entry.label ? <Check size={13} /> : <Copy size={13} />}
                    {entry.label}
                  </button>
                ))}
                <Button variant="secondary" size="sm" icon={Pipette} onClick={useScreenPicker}>
                  Screen picker
                </Button>
              </div>
            </div>

            {palette.length > 0 && (
              <div className="palette-section">
                <div className="palette-head">
                  <span className="eyebrow">Extracted palette</span>
                  <span>{palette.length} dominant colors</span>
                </div>
                <div className="palette-grid">
                  {palette.map((color, index) => {
                    const paletteHex = rgbToHex(color.r, color.g, color.b);
                    return (
                      <button
                        key={`${paletteHex}-${index}`}
                        type="button"
                        className="palette-swatch"
                        onClick={() => {
                          setCurrent(color);
                          setPicked(null);
                        }}
                        aria-label={`Use color ${paletteHex}`}
                      >
                        <span style={{ background: paletteHex }} />
                        <span>
                          <strong>{paletteHex}</strong>
                          <small>
                            {Math.round((color.r / 255) * 100)} · {Math.round((color.g / 255) * 100)} ·{" "}
                            {Math.round((color.b / 255) * 100)}
                          </small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="color-note">
              <Pentagon size={15} />
              <span>
                Colors are sampled from a downscaled copy for speed, so the
                reading may differ by a value or two from the full-resolution file.
              </span>
            </div>
          </>
        )}
        {error && <Alert tone="error">{error}</Alert>}
        {file && <p className="settings-footnote">{formatBytes(file.size)} · {file.name}</p>}
      </Panel>
    </Workbench>
  );
}
