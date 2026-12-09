import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileArchive,
  ImagePlus,
  RotateCcw,
  Star,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  canvasToBlob,
  createCanvas,
  drawContain,
  loadImageFile,
  type LoadedImage,
} from "../lib/image";
import { downloadBlob, formatBytes } from "../lib/utils";
import { createZip } from "../lib/zip";
import { FileDropzone } from "../components/FileDropzone";
import { MediaStage, Panel, PanelHeader, Workbench } from "../components/ToolWorkspace";
import {
  Alert,
  Button,
  Field,
  Progress,
  TextInput,
  Toggle,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type GeneratedFile = {
  name: string;
  blob: Blob;
  url: string;
  size: number;
  label: string;
  width: number;
};

const ICON_SIZES = [
  { size: 16, name: "favicon-16x16.png", label: "Browser tab" },
  { size: 32, name: "favicon-32x32.png", label: "Retina tab" },
  { size: 48, name: "favicon-48x48.png", label: "Windows" },
  { size: 180, name: "apple-touch-icon.png", label: "Apple touch" },
  { size: 192, name: "android-chrome-192x192.png", label: "Android" },
  { size: 512, name: "android-chrome-512x512.png", label: "PWA splash" },
];

const SNIPPET = `<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />`;

function buildIco(images: Array<{ size: number; data: Uint8Array }>) {
  const headerSize = 6;
  const entrySize = 16;
  const dataOffset = headerSize + entrySize * images.length;
  const total = dataOffset + images.reduce((sum, image) => sum + image.data.length, 0);
  const buffer = new ArrayBuffer(total);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, images.length, true);
  let offset = dataOffset;
  images.forEach((image, index) => {
    const entry = headerSize + index * entrySize;
    view.setUint8(entry, image.size >= 256 ? 0 : image.size);
    view.setUint8(entry + 1, image.size >= 256 ? 0 : image.size);
    view.setUint8(entry + 2, 0);
    view.setUint8(entry + 3, 0);
    view.setUint16(entry + 4, 1, true);
    view.setUint16(entry + 6, 32, true);
    view.setUint32(entry + 8, image.data.length, true);
    view.setUint32(entry + 12, offset, true);
    bytes.set(image.data, offset);
    offset += image.data.length;
  });
  return new Blob([buffer], { type: "image/x-icon" });
}

export function FaviconTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [items, setItems] = useState<GeneratedFile[]>([]);
  const [padding, setPadding] = useState(8);
  const [transparent, setTransparent] = useState(true);
  const [background, setBackground] = useState("#0a0a0a");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const itemsRef = useRef<GeneratedFile[]>([]);
  const sourceUrl = useObjectUrl(file);
  const toast = useToast();

  const setGenerated = (next: GeneratedFile[]) => {
    itemsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    itemsRef.current = next;
    setItems(next);
  };

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, []);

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
    setGenerated([]);
    setError("");
  }, [file, padding, transparent, background]);

  const generate = async () => {
    if (!loaded) return;
    setBusy(true);
    setProgress(8);
    setError("");
    try {
      const made: GeneratedFile[] = [];
      for (let index = 0; index < ICON_SIZES.length; index += 1) {
        const entry = ICON_SIZES[index];
        const square = createCanvas(entry.size, entry.size);
        const context = square.getContext("2d");
        if (!context) throw new Error("Canvas is not available in this browser.");
        if (!transparent) {
          context.fillStyle = background;
          context.fillRect(0, 0, entry.size, entry.size);
        }
        const inner = Math.max(1, entry.size * (1 - padding / 100));
        context.drawImage(
          drawContain(loaded.element, inner, inner, undefined, 0),
          (entry.size - inner) / 2,
          (entry.size - inner) / 2,
          inner,
          inner,
        );
        const blob = await canvasToBlob(square, "image/png");
        made.push({
          name: entry.name,
          blob,
          url: URL.createObjectURL(blob),
          size: blob.size,
          label: entry.label,
          width: entry.size,
        });
        setProgress(12 + ((index + 1) / ICON_SIZES.length) * 55);
      }

      const icoSources = await Promise.all(
        [16, 32, 48].map(async (size) => {
          const square = createCanvas(size, size);
          const context = square.getContext("2d");
          if (!context) throw new Error("Canvas is not available.");
          if (!transparent) {
            context.fillStyle = background;
            context.fillRect(0, 0, size, size);
          }
          const inner = Math.max(1, size * (1 - padding / 100));
          context.drawImage(
            drawContain(loaded.element, inner, inner, undefined, 0),
            (size - inner) / 2,
            (size - inner) / 2,
            inner,
            inner,
          );
          const blob = await canvasToBlob(square, "image/png");
          return { size, data: new Uint8Array(await blob.arrayBuffer()) };
        }),
      );
      setProgress(78);
      const icoBlob = buildIco(icoSources);
      made.unshift({
        name: "favicon.ico",
        blob: icoBlob,
        url: URL.createObjectURL(icoBlob),
        size: icoBlob.size,
        label: "Favicon ICO",
        width: 48,
      });

      const manifest = {
        name: "Your site",
        short_name: "Your site",
        icons: [
          { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
        ],
        theme_color: "#ffffff",
        background_color: "#ffffff",
        display: "standalone",
      };
      made.push({
        name: "site.webmanifest",
        blob: new Blob([JSON.stringify(manifest, null, 2)], {
          type: "application/manifest+json",
        }),
        url: "",
        size: 0,
        label: "Web manifest",
        width: 0,
      });
      setGenerated(made);
      setProgress(100);
      toast("Favicon set generated.");
    } catch (generationError) {
      setError(
        generationError instanceof Error
          ? generationError.message
          : "Could not generate the icon set.",
      );
    } finally {
      setBusy(false);
    }
  };

  const visibleItems = useMemo(() => items.filter((item) => item.url), [items]);

  const downloadAll = async () => {
    if (items.length === 0) return;
    try {
      const blob = await createZip(
        items.map((item) => ({ name: item.name, blob: item.blob })),
        (percent) => setProgress(percent),
      );
      downloadBlob(blob, "nkfykit-favicons.zip");
      toast("Favicon ZIP downloaded.");
    } catch {
      toast("Could not build the ZIP archive.", "error");
    }
  };

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(SNIPPET);
      setCopied(true);
      toast("HTML snippet copied.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast("Clipboard access was blocked. Select and copy manually.", "error");
    }
  };

  const reset = () => {
    setFile(null);
    setLoaded(null);
    setGenerated([]);
    setError("");
  };

  return (
    <Workbench>
      <Panel className="workspace-editor">
        <PanelHeader
          title={file ? "Source artwork" : "Add your logo"}
          subtitle={
            file
              ? `${file.name} · ${formatBytes(file.size)}`
              : "Square artwork works best. Everything is generated locally."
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
            accept="image/*,.heic,.heif,.svg"
            title="Drop a logo or icon"
            hint="PNG, JPG, WEBP, SVG, or HEIC · max 25 MB"
            actionLabel="Choose image"
          />
        ) : (
          <>
            <div className="favicon-source">
              <MediaStage checkerboard className="favicon-source-stage">
                {sourceUrl ? <img src={sourceUrl} alt="Source artwork" /> : <ImagePlus size={24} />}
              </MediaStage>
              <div className="favicon-source-copy">
                <strong>{file.name}</strong>
                <span>
                  {loaded ? `${loaded.width} × ${loaded.height} px` : "Reading image…"}
                </span>
                <span>{formatBytes(file.size)}</span>
              </div>
            </div>

            <div className="favicon-rules">
              <Field label="Icon padding">
                <div className="inline-range">
                  <input
                    type="range"
                    min={0}
                    max={28}
                    value={padding}
                    onChange={(event) => setPadding(Number(event.target.value))}
                    className="range"
                    aria-label="Icon padding"
                  />
                  <span>{padding}%</span>
                </div>
              </Field>
              <Toggle
                checked={transparent}
                onChange={setTransparent}
                label="Transparent background"
                hint="Turn off to fill icons with a solid color."
              />
              {!transparent && (
                <Field label="Background color">
                  <div className="color-input-row">
                    <input
                      type="color"
                      value={background}
                      onChange={(event) => setBackground(event.target.value)}
                      aria-label="Background color"
                    />
                    <TextInput
                      value={background.toUpperCase()}
                      onChange={(event) => setBackground(event.target.value)}
                      className="color-hex-input"
                      aria-label="Background color hex"
                    />
                  </div>
                </Field>
              )}
            </div>

            {items.length > 0 && (
              <div className="favicon-grid">
                {visibleItems.map((item) => (
                  <div className="favicon-tile" key={item.name}>
                    <span className="favicon-preview">
                      <img src={item.url} alt={item.name} />
                    </span>
                    <span className="favicon-tile-copy">
                      <strong>{item.name}</strong>
                      <span>
                        {item.width} × {item.width} · {formatBytes(item.size)}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}

            {items.length > 0 && (
              <div className="favicon-snippet">
                <div className="favicon-snippet-head">
                  <span>Paste into your &lt;head&gt;</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={copied ? Check : Copy}
                    onClick={copySnippet}
                  >
                    {copied ? "Copied" : "Copy HTML"}
                  </Button>
                </div>
                <pre>{SNIPPET}</pre>
              </div>
            )}

            {busy && <Progress value={progress} label="Rendering favicon set" />}
            {error && <Alert tone="error">{error}</Alert>}
            <div className="favicon-actions">
              <Button
                size="lg"
                icon={Star}
                onClick={generate}
                loading={busy}
                disabled={!loaded}
              >
                {items.length > 0 ? "Regenerate set" : "Generate favicon set"}
              </Button>
              {items.length > 0 && (
                <Button variant="secondary" size="lg" icon={FileArchive} onClick={downloadAll}>
                  Download ZIP
                </Button>
              )}
            </div>
          </>
        )}
        <div className="favicon-note">
          <Download size={15} />
          <span>
            Includes favicon.ico, 16–512 px PNGs, Apple touch icon, Android
            icons, and a web manifest.
          </span>
        </div>
      </Panel>
    </Workbench>
  );
}
