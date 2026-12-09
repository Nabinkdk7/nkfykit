import { useEffect, useMemo, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Clock,
  Download,
  EyeOff,
  FileWarning,
  ImagePlus,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { parse as parseExif } from "exifr";
import type { Tool } from "../data/tools";
import {
  canvasToBlob,
  drawImageToCanvas,
  loadImageFile,
  type LoadedImage,
} from "../lib/image";
import { downloadBlob, formatBytes } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import { MediaStage, Panel, PanelHeader, Workbench } from "../components/ToolWorkspace";
import {
  Alert,
  Button,
  Field,
  Progress,
  Select,
  Slider,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type TagEntry = { key: string; value: string };

function formatValue(value: unknown): string {
  if (value instanceof Uint8Array) return `${value.length} bytes`;
  if (value instanceof Date) return value.toISOString().slice(0, 19).replace("T", " ");
  if (Array.isArray(value)) {
    return value
      .slice(0, 4)
      .map((entry) => (typeof entry === "number" ? Number(entry.toFixed(4)) : String(entry)))
      .join(", ");
  }
  if (typeof value === "object" && value !== null) {
    return Object.values(value as Record<string, unknown>)
      .slice(0, 4)
      .map((entry) => (typeof entry === "number" ? Number(entry.toFixed(4)) : String(entry)))
      .join(", ");
  }
  if (typeof value === "string") return value.length > 90 ? `${value.slice(0, 90)}…` : value;
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : value.toFixed(4);
  return String(value);
}

export function ExifRemoverTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [tags, setTags] = useState<TagEntry[]>([]);
  const [hasGps, setHasGps] = useState(false);
  const [reading, setReading] = useState(false);
  const [format, setFormat] = useState<"jpeg" | "png" | "webp">("jpeg");
  const [quality, setQuality] = useState(92);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{
    blob: Blob;
    name: string;
    remaining: number;
    bytes: number;
    tags: TagEntry[];
  } | null>(null);
  const [error, setError] = useState("");
  const fileUrl = useObjectUrl(file);
  const outputUrl = useObjectUrl(result?.blob);
  const toast = useToast();

  useEffect(() => {
    if (!file) {
      setLoaded(null);
      setTags([]);
      setHasGps(false);
      return;
    }
    let cancelled = false;
    setReading(true);
    setError("");
    setTags([]);
    setHasGps(false);
    setLoaded(null);
    setResult(null);

    parseExif(file, true)
      .then((metadata) => {
        if (cancelled) return;
        if (metadata && typeof metadata === "object") {
          const entries = Object.entries(metadata as Record<string, unknown>)
            .filter(([, value]) => value !== undefined && value !== null)
            .map(([key, value]) => ({ key, value: formatValue(value) }));
          setTags(entries);
          setHasGps(
            Boolean(
              (metadata as Record<string, unknown>).latitude ||
                (metadata as Record<string, unknown>).longitude ||
                (metadata as Record<string, unknown>).GPSLatitude,
            ),
          );
        }
      })
      .catch(() => {
        if (!cancelled) setTags([]);
      })
      .finally(() => {
        if (!cancelled) setReading(false);
      });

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
  }, [format, quality]);

  const risk = useMemo(() => {
    if (hasGps) {
      return {
        level: "high",
        title: "Location data found",
        note: "This file may reveal exactly where it was taken.",
      };
    }
    if (tags.length > 0) {
      return {
        level: "medium",
        title: `${tags.length} metadata ${tags.length === 1 ? "tag" : "tags"} found`,
        note: "Camera, software, and timestamp details may be embedded.",
      };
    }
    return {
      level: "low",
      title: "No readable metadata found",
      note: "There may still be private data in an unsupported container.",
    };
  }, [hasGps, tags.length]);

  const importantTags = tags.filter((tag) =>
    /make|model|date|gps|latitude|longitude|software|artist|copyright|lens|serial|owner|host|unique/i.test(
      tag.key,
    ),
  );
  const shownTags = (importantTags.length > 0 ? importantTags : tags).slice(0, 14);

  const strip = async () => {
    if (!file || !loaded) return;
    setProcessing(true);
    setError("");
    setResult(null);
    try {
      const background = format === "jpeg" ? "#ffffff" : undefined;
      const canvas = drawImageToCanvas(
        loaded.element,
        loaded.width,
        loaded.height,
        background,
      );
      const mime = `image/${format}`;
      const blob = await canvasToBlob(
        canvas,
        mime,
        format === "png" ? undefined : quality / 100,
      );
      let remaining = 0;
      let remainingTags: TagEntry[] = [];
      try {
        const metadata = await parseExif(blob, true);
        if (metadata && typeof metadata === "object") {
          remainingTags = Object.entries(metadata as Record<string, unknown>).map(
            ([key, value]) => ({ key, value: formatValue(value) }),
          );
          remaining = remainingTags.length;
        }
      } catch {
        remaining = 0;
      }
      setResult({
        blob,
        name: `${file.name.replace(/\.[^.]+$/, "")}-clean.${format === "jpeg" ? "jpg" : format}`,
        remaining,
        bytes: file.size,
        tags: remainingTags,
      });
      toast(
        remaining === 0
          ? "Metadata removed. The cleaned image is ready."
          : "Image re-encoded. Some container-level metadata may remain.",
        remaining === 0 ? "success" : "info",
      );
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Could not process this image.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setLoaded(null);
    setTags([]);
    setResult(null);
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
                ? `${file.name} · ${formatBytes(file.size)}`
                : "Inspect EXIF, GPS, camera, and timestamp data before sharing."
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
              title="Drop a photo to inspect"
              hint="JPG, PNG, WEBP, HEIC, and more · max 60 MB"
              actionLabel="Choose photo"
            />
          ) : (
            <>
              <div className="exif-source">
                <MediaStage className="exif-preview">
                  {fileUrl ? <img src={fileUrl} alt={file.name} /> : <ImagePlus size={24} />}
                </MediaStage>
                <div className="exif-source-copy">
                  <strong>{file.name}</strong>
                  <span>{formatBytes(file.size)}</span>
                  <span>{tags.length} metadata {tags.length === 1 ? "tag" : "tags"} detected</span>
                  {loaded && <span>{loaded.width} × {loaded.height} px</span>}
                </div>
              </div>

              <div className={`privacy-banner is-${risk.level}`}>
                <span className="privacy-banner-icon">
                  {risk.level === "high" ? <MapPin size={18} /> : risk.level === "medium" ? <Camera size={18} /> : <ShieldCheck size={18} />}
                </span>
                <div>
                  <strong>{risk.title}</strong>
                  <p>{risk.note}</p>
                </div>
              </div>

              {reading && <Progress label="Reading embedded metadata" />}

              {shownTags.length > 0 && (
                <div className="exif-tags">
                  <div className="exif-tags-head">
                    <span className="eyebrow">Detected fields</span>
                    <span>{tags.length} total · showing {shownTags.length}</span>
                  </div>
                  <div className="exif-tag-list">
                    {shownTags.map((tag) => (
                      <div className="exif-tag" key={tag.key}>
                        <span>{tag.key}</span>
                        <strong>{tag.value}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tags.length === 0 && !reading && (
                <div className="exif-empty">
                  <EyeOff size={22} />
                  <div>
                    <strong>Nothing obvious to strip</strong>
                    <p>
                      This image may already be clean, or its metadata format
                      isn't readable in the browser. Re-encoding still gives you
                      a fresh file.
                    </p>
                  </div>
                </div>
              )}

              <div className="exif-facts">
                <span><Clock size={14} /> Timestamps can reveal habits</span>
                <span><MapPin size={14} /> GPS can reveal home or work</span>
                <span><FileWarning size={14} /> Re-encoding removes EXIF data</span>
              </div>

              {error && <Alert tone="error">{error}</Alert>}
            </>
          )}
        </Panel>

        {file && (
          <Panel className="workspace-settings">
            <PanelHeader
              title="Clean & export"
              subtitle="Fresh pixels, no original metadata."
              eyebrow="Settings"
            />
            <div className="settings-stack">
              <Field
                label="Output format"
                hint="JPG is best for photos. PNG preserves transparency."
              >
                <Select
                  value={format}
                  onChange={(event) => setFormat(event.target.value as typeof format)}
                  options={[
                    { value: "jpeg", label: "JPG · smallest photo files" },
                    { value: "png", label: "PNG · lossless & transparent" },
                    { value: "webp", label: "WebP · modern & efficient" },
                  ]}
                />
              </Field>
              {format !== "png" && (
                <Slider
                  label="Quality"
                  value={quality}
                  min={60}
                  max={100}
                  onChange={setQuality}
                  formatValue={(value) => `${value}%`}
                />
              )}
              <div className="setting-summary">
                <span><Trash2 size={15} /> {tags.length} tags removed</span>
                <span><ShieldCheck size={15} /> Local only</span>
              </div>
              <Button
                size="lg"
                fullWidth
                icon={ShieldCheck}
                onClick={strip}
                loading={processing}
                disabled={!loaded}
              >
                {processing ? "Cleaning image…" : "Remove metadata & export"}
              </Button>
              <p className="settings-footnote">
                The cleaned file is decoded and re-encoded from pixels, so EXIF,
                GPS, thumbnails, and most container metadata are discarded.
              </p>
            </div>
          </Panel>
        )}
      </Workbench>

      {result && (
        <div className="output-panel panel">
          <div className="output-head">
            <div className="output-status">
              <span className="output-check"><CheckCircle2 size={14} /></span>
              <div>
                <h2>Cleaned image ready</h2>
                <p>
                  {result.name} · {formatBytes(result.blob.size)}
                  {result.remaining === 0 ? " · metadata-free" : ` · ${result.remaining} container tags may remain`}
                </p>
              </div>
            </div>
            <div className="output-actions">
              <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset}>
                Reset
              </Button>
              <Button size="sm" icon={Download} onClick={() => downloadBlob(result.blob, result.name)}>
                Download
              </Button>
            </div>
          </div>
          <div className="output-preview">
            <MediaStage checkerboard>
              {outputUrl && <img src={outputUrl} alt="Cleaned image preview" className="output-image" />}
            </MediaStage>
          </div>
          <div className="exif-result-strip">
            <span>
              <CheckCircle2 size={14} />
              Original: {tags.length} tags · {(result.bytes / 1024).toFixed(0)} KB
            </span>
            <span>
              <CheckCircle2 size={14} />
              Clean: {result.remaining} tags · {(result.blob.size / 1024).toFixed(0)} KB
            </span>
            {hasGps && (
              <span>
                <MapPin size={14} />
                GPS removed
              </span>
            )}
          </div>
          {result.tags.length > 0 && (
            <div className="exif-tags">
              <div className="exif-tags-head">
                <span className="eyebrow">Remaining container fields</span>
                <span>{result.tags.length}</span>
              </div>
              <div className="exif-tag-list">
                {result.tags.slice(0, 8).map((tag) => (
                  <div className="exif-tag" key={tag.key}>
                    <span>{tag.key}</span>
                    <strong>{tag.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
