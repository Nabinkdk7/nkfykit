import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  FileImage,
  ImagePlus,
  Layers,
  Monitor,
  Printer,
  RotateCcw,
  Share2,
  Smartphone,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { Tool } from "../data/tools";
import { loadImageFile, type LoadedImage } from "../lib/image";
import {
  aspectRatioLabel,
  fileExtension,
  formatBytes,
  formatNumber,
} from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import { MediaStage, Panel, PanelHeader, Workbench } from "../components/ToolWorkspace";
import { Alert, Button } from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

const FORMAT_NAMES: Record<string, string> = {
  jpg: "JPEG",
  jpeg: "JPEG",
  png: "PNG",
  webp: "WebP",
  avif: "AVIF",
  gif: "GIF",
  bmp: "BMP",
  svg: "SVG",
  heic: "HEIC",
  heif: "HEIF",
  tif: "TIFF",
  tiff: "TIFF",
};

function describeFormat(extension: string) {
  switch (extension) {
    case "png":
      return "Lossless raster with alpha transparency.";
    case "jpg":
    case "jpeg":
      return "Lossy photo format with universal support.";
    case "webp":
      return "Modern format with strong compression and alpha.";
    case "avif":
      return "Next-generation codec with excellent efficiency.";
    case "gif":
      return "Indexed color with animation and simple transparency.";
    case "svg":
      return "Vector format that scales without quality loss.";
    case "heic":
    case "heif":
      return "Efficient HEIF photo container, common on iPhone.";
    case "bmp":
      return "Uncompressed bitmap; large but simple.";
    default:
      return "Raster image format.";
  }
}

export function FormatAnalyzerTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const fileUrl = useObjectUrl(file);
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
              : "Could not read that image.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  const extension = file ? fileExtension(file.name) : "";
  const formatName = FORMAT_NAMES[extension] ?? (extension ? extension.toUpperCase() : "Image");
  const megapixels = loaded ? (loaded.width * loaded.height) / 1_000_000 : 0;
  const uncompressed = loaded ? loaded.width * loaded.height * 4 : 0;
  const bitsPerPixel =
    loaded && file ? Math.round((file.size * 8) / (loaded.width * loaded.height)) : 0;
  const orientation = loaded
    ? loaded.width === loaded.height
      ? "Square"
      : loaded.width > loaded.height
        ? "Landscape"
        : "Portrait"
    : "—";
  const ratio = loaded ? aspectRatioLabel(loaded.width, loaded.height) : "—";
  const transparency = ["png", "webp", "avif", "gif", "svg"].includes(extension);
  const animated = extension === "gif";

  const uses = loaded
    ? [
        {
          icon: Monitor,
          label: "Web",
          active: loaded.width >= 800 && loaded.width <= 4000,
          note:
            loaded.width >= 800
              ? "Good candidate for responsive web use."
              : "Small for a hero image; may look soft when enlarged.",
        },
        {
          icon: Smartphone,
          label: "Social",
          active: Math.min(loaded.width, loaded.height) >= 600,
          note:
            Math.min(loaded.width, loaded.height) >= 600
              ? "Enough resolution for most social posts."
              : "May appear soft on high-density screens.",
        },
        {
          icon: Printer,
          label: "Print",
          active: megapixels >= 6,
          note:
            megapixels >= 6
              ? "Roughly print-ready at common photo sizes."
              : "Below ideal resolution for larger prints.",
        },
        {
          icon: Share2,
          label: "Archive",
          active: file ? file.size < 15 * 1024 * 1024 : false,
          note: file
            ? file.size < 15 * 1024 * 1024
              ? "Easy to store, share, and back up."
              : "Large file; consider compressing before sharing."
            : "",
        },
      ]
    : [];

  const details = file
    ? [
        { label: "Format", value: formatName, note: describeFormat(extension) },
        { label: "Extension", value: extension ? `.${extension}` : "unknown", note: file.type || "MIME type unavailable" },
        { label: "File size", value: formatBytes(file.size), note: "On disk" },
        { label: "Dimensions", value: loaded ? `${loaded.width} × ${loaded.height} px` : "Reading…", note: orientation },
        { label: "Aspect ratio", value: ratio, note: "Width to height" },
        { label: "Megapixels", value: loaded ? megapixels.toFixed(2) : "—", note: "Total pixel count" },
        { label: "Uncompressed", value: loaded ? formatBytes(uncompressed) : "—", note: "RGBA estimate" },
        { label: "Efficiency", value: loaded ? `${bitsPerPixel} bits/px` : "—", note: bitsPerPixel < 2 ? "Tightly compressed" : bitsPerPixel < 8 ? "Well compressed" : "Lightly compressed" },
        { label: "Transparency", value: transparency ? "Supported" : "No alpha", note: transparency ? "Alpha channel possible" : "Opaque raster" },
      ]
    : [];

  const summary = () => {
    if (!file || !loaded) return "";
    return [
      `${file.name} (${formatName})`,
      `${loaded.width} × ${loaded.height} px · ${megapixels.toFixed(2)} MP · ${ratio}`,
      `${formatBytes(file.size)} · ${bitsPerPixel} bits per pixel`,
      `Transparency: ${transparency ? "supported" : "not supported"} · ${orientation}`,
    ].join("\n");
  };

  const copySummary = async () => {
    const value = summary();
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast("Image summary copied.");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast("Clipboard access was blocked.", "error");
    }
  };

  return (
    <Workbench>
      <Panel className="workspace-editor">
        <PanelHeader
          title={file ? "Format & resolution" : "Inspect an image"}
          subtitle={
            file
              ? `${file.name} · ${formatBytes(file.size)}`
              : "Format, dimensions, ratio, density, and practical uses."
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
            accept="image/*,.heic,.heif,.svg"
            title="Drop an image to inspect"
            hint="PNG, JPG, WEBP, AVIF, SVG, GIF, or HEIC"
            actionLabel="Choose image"
          />
        ) : (
          <>
            <div className="format-source">
              <MediaStage checkerboard className="format-preview">
                {fileUrl ? <img src={fileUrl} alt={file.name} /> : <ImagePlus size={26} />}
              </MediaStage>
              <div className="format-badges">
                <span className="format-badge is-primary"><FileImage size={14} /> {formatName}</span>
                <span className="format-badge">{orientation}</span>
                <span className="format-badge">{ratio}</span>
                {transparency && <span className="format-badge">Alpha</span>}
                {animated && <span className="format-badge">Animated</span>}
              </div>
              <div className="format-summary-line">
                {loaded ? (
                  <>
                    <strong>{formatNumber(loaded.width)} × {formatNumber(loaded.height)}</strong>
                    <span>{megapixels.toFixed(2)} megapixels</span>
                    <span>{formatBytes(file.size)}</span>
                  </>
                ) : (
                  <span>Reading image details…</span>
                )}
              </div>
            </div>

            {error && <Alert tone="error">{error}</Alert>}

            {loaded && (
              <>
                <div className="details-table">
                  {details.map((detail) => (
                    <div className="details-row" key={detail.label}>
                      <span className="details-label">{detail.label}</span>
                      <span className="details-value">
                        <strong>{detail.value}</strong>
                        <small>{detail.note}</small>
                      </span>
                    </div>
                  ))}
                </div>

                <div className="use-grid">
                  {uses.map((use) => {
                    const Icon = use.icon;
                    return (
                      <div className={use.active ? "use-card is-good" : "use-card"} key={use.label}>
                        <span className="use-icon"><Icon size={17} /></span>
                        <div>
                          <strong>
                            {use.label}
                            {use.active ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
                          </strong>
                          <p>{use.note}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="format-recommendation">
                  <Layers size={16} />
                  <div>
                    <strong>What we would do next</strong>
                    <p>
                      {megapixels > 12 && file.size > 2 * 1024 * 1024
                        ? "Compress to a modern format before publishing — this image has pixels to spare."
                        : extension === "png" && megapixels > 4
                          ? "Consider WebP or AVIF for smaller files if transparency is not required."
                          : extension === "heic" || extension === "heif"
                            ? "Convert to JPG for compatibility outside Apple devices."
                            : megapixels < 1
                              ? "Upscale only if necessary; start from the largest source available."
                              : "This image is well matched to its size. Optimize only if load time matters."}
                    </p>
                    <div className="format-links">
                      <Link to="/tools/image-compressor">Compress</Link>
                      <Link to="/tools/image-converter">Convert</Link>
                      <Link to="/tools/image-resizer">Resize</Link>
                      <Link to="/tools/image-quality-analyzer">Analyze quality</Link>
                    </div>
                  </div>
                </div>

                <div className="format-actions">
                  <Button icon={copied ? Check : Copy} onClick={copySummary}>
                    {copied ? "Copied" : "Copy summary"}
                  </Button>
                  <Button variant="secondary" icon={RotateCcw} onClick={() => setFile(null)}>
                    Inspect another
                  </Button>
                </div>
              </>
            )}
          </>
        )}
      </Panel>
    </Workbench>
  );
}
