import { useEffect, useState } from "react";
import {
  Download,
  FileSearch,
  Image as ImageIcon,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type { Tool } from "../data/tools";
import { loadImageFile } from "../lib/image";
import { downloadText, formatBytes } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import {
  FileRow,
  MediaStage,
  Panel,
  PanelHeader,
  Workbench,
} from "../components/ToolWorkspace";
import { Alert, Button, Progress } from "../components/ui";
import { useObjectUrl } from "../hooks/useObjectUrl";

type MetadataEntry = { key: string; value: string; group: string };

const groupOrder = ["Camera", "Exposure", "GPS", "Image", "File", "Other"];

function prettyKey(key: string) {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (char) => char.toUpperCase())
    .replace(/\bGps\b/g, "GPS")
    .replace(/\bIso\b/g, "ISO")
    .replace(/\bFnumber\b/g, "F Number");
}

function valueToText(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (value instanceof Date) return value.toLocaleString();
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    if (value.length > 12) {
      return `${value.slice(0, 12).map(valueToText).join(", ")} … (${value.length} values)`;
    }
    return value.map(valueToText).join(", ");
  }
  if (typeof value === "object") {
    if ("description" in value) return String((value as { description: unknown }).description);
    if ("numerator" in value && "denominator" in value) {
      const objectValue = value as { numerator: number; denominator: number };
      return `${objectValue.numerator}/${objectValue.denominator}`;
    }
    try {
      return JSON.stringify(value).slice(0, 240);
    } catch {
      return String(value);
    }
  }
  return String(value).slice(0, 300);
}

function groupForKey(key: string) {
  const lowered = key.toLowerCase();
  if (lowered.includes("gps") || lowered === "latitude" || lowered === "longitude") return "GPS";
  if (
    ["make", "model", "lens", "software", "artist", "copyright"].some((part) =>
      lowered.includes(part),
    )
  ) {
    return "Camera";
  }
  if (
    ["exposure", "iso", "fnumber", "aperture", "flash", "focal", "shutter", "metering", "whitebalance"].some(
      (part) => lowered.includes(part),
    )
  ) {
    return "Exposure";
  }
  if (
    ["width", "height", "orientation", "color", "icc", "xresolution", "yresolution", "bitdepth"].some(
      (part) => lowered.includes(part),
    )
  ) {
    return "Image";
  }
  if (["file", "size", "mime", "format"].some((part) => lowered.includes(part))) return "File";
  return "Other";
}

export function MetadataTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [entries, setEntries] = useState<MetadataEntry[]>([]);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const previewUrl = useObjectUrl(file);

  useEffect(() => {
    if (!file) {
      setEntries([]);
      setDimensions(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    setEntries([]);
    (async () => {
      try {
        const [exifr, loaded] = await Promise.all([
          import("exifr"),
          loadImageFile(file),
        ]);
        if (cancelled) return;
        setDimensions({ width: loaded.width, height: loaded.height });
        const metadata = (await exifr.parse(file, true)) as Record<string, unknown> | undefined;
        if (cancelled) return;
        const parsed: MetadataEntry[] = [];
        if (metadata) {
          Object.entries(metadata).forEach(([key, value]) => {
            if (value === undefined) return;
            parsed.push({
              key,
              value: valueToText(value),
              group: groupForKey(key),
            });
          });
        }
        setEntries(parsed);
      } catch (parseError) {
        if (!cancelled) {
          setError(
            parseError instanceof Error
              ? parseError.message
              : "Could not read metadata from this image.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [file]);

  const grouped = groupOrder
    .map((group) => ({
      group,
      entries: entries.filter((entry) => entry.group === group),
    }))
    .filter((section) => section.entries.length > 0);

  const reset = () => {
    setFile(null);
    setEntries([]);
    setError("");
  };

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Metadata report" : "Add an image"}
            subtitle={
              file
                ? `${entries.length} metadata field${entries.length === 1 ? "" : "s"} found`
                : "Inspect EXIF, camera, GPS, and technical data."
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
              title="Drop an image to inspect"
              hint="JPG, PNG, WEBP, HEIC · metadata is read locally"
              actionLabel="Choose image"
            />
          ) : (
            <>
              <div className="metadata-top">
                <MediaStage label="Image preview">
                  {previewUrl && <img src={previewUrl} alt={file.name} />}
                </MediaStage>
                <div className="metadata-top-info">
                  <FileRow name={file.name} size={file.size} onRemove={reset} />
                  {dimensions && (
                    <div className="metadata-quick">
                      <span><small>Dimensions</small><strong>{dimensions.width} × {dimensions.height}</strong></span>
                      <span><small>Megapixels</small><strong>{((dimensions.width * dimensions.height) / 1_000_000).toFixed(1)} MP</strong></span>
                      <span><small>Type</small><strong>{file.type || "Unknown"}</strong></span>
                    </div>
                  )}
                </div>
              </div>
              {loading && <Progress label="Reading metadata" />}
              {error && <Alert tone="error">{error}</Alert>}
              {!loading && !error && entries.length === 0 && file && (
                <Alert tone="info" icon={ShieldCheck}>
                  <strong>No embedded metadata found.</strong>
                  <span className="block">
                    This image is already clean, or its metadata format isn’t
                    supported by the browser parser.
                  </span>
                </Alert>
              )}
              {grouped.map((section) => (
                <section key={section.group} className="metadata-section">
                  <div className="metadata-section-head">
                    <h3>{section.group}</h3>
                    <span>{section.entries.length}</span>
                  </div>
                  <dl className="metadata-list">
                    {section.entries.map((entry) => (
                      <div key={entry.key}>
                        <dt>{prettyKey(entry.key)}</dt>
                        <dd>{entry.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Privacy check"
            subtitle="Understand what your image reveals."
            eyebrow="Details"
          />
          <div className="settings-stack">
            <div className="privacy-card">
              <span className="privacy-card-icon"><ShieldCheck size={18} /></span>
              <div>
                <strong>Read locally</strong>
                <p>Your file is parsed in the browser. It is never uploaded to a server.</p>
              </div>
            </div>
            <div className="privacy-card">
              <span className="privacy-card-icon"><ImageIcon size={18} /></span>
              <div>
                <strong>What’s included</strong>
                <p>Camera model, exposure, GPS coordinates, dates, color profiles, and file details.</p>
              </div>
            </div>
            <div className="privacy-card">
              <span className="privacy-card-icon"><FileSearch size={18} /></span>
              <div>
                <strong>Want it gone?</strong>
                <p>Use the EXIF Metadata Remover to re-encode the image with a clean metadata slate.</p>
              </div>
            </div>
            <Button
              variant="secondary"
              fullWidth
              icon={Download}
              disabled={entries.length === 0}
              onClick={() =>
                downloadText(
                  JSON.stringify(
                    Object.fromEntries(entries.map((entry) => [entry.key, entry.value])),
                    null,
                    2,
                  ),
                  "nkfykit-metadata.json",
                  "application/json",
                )
              }
            >
              Download report as JSON
            </Button>
            <Button
              variant="ghost"
              fullWidth
              onClick={() => {
                window.location.href = "/tools/exif-metadata-remover";
              }}
            >
              Remove metadata from this image →
            </Button>
          </div>
        </Panel>
      </Workbench>
    </>
  );
}
