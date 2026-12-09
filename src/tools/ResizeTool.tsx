import { useEffect, useMemo, useState } from "react";
import {
  Crop,
  FileImage,
  ImageDown,
  Lock,
  Maximize,
  RotateCcw,
  Scaling,
  Unlock,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  canvasToBlob,
  drawContain,
  drawCover,
  loadImageFile,
  OUTPUT_MIME,
  resizeCanvasHighQuality,
  type OutputFormat,
} from "../lib/image";
import { cn, downloadBlob, formatBytes, makeOutputName } from "../lib/utils";
import { downloadZip } from "../lib/zip";
import { FileDropzone } from "../components/FileDropzone";
import {
  FileRow,
  MediaStage,
  OutputBlock,
  Panel,
  PanelHeader,
  ResultGallery,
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
  TextInput,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type SocialPreset = {
  label: string;
  width: number;
  height: number;
  note: string;
};

const socialPresetsBySlug: Record<string, SocialPreset[]> = {
  "social-media-presets": [
    { label: "Instagram post", width: 1080, height: 1080, note: "1:1" },
    { label: "Instagram story", width: 1080, height: 1920, note: "9:16" },
    { label: "YouTube thumbnail", width: 1280, height: 720, note: "16:9" },
    { label: "Facebook cover", width: 1640, height: 859, note: "1.91:1" },
    { label: "X post", width: 1600, height: 900, note: "16:9" },
    { label: "LinkedIn post", width: 1200, height: 627, note: "1.91:1" },
    { label: "Pinterest pin", width: 1000, height: 1500, note: "2:3" },
    { label: "Profile picture", width: 400, height: 400, note: "1:1" },
  ],
  "instagram-image-resizer": [
    { label: "Feed post", width: 1080, height: 1080, note: "1:1" },
    { label: "Portrait post", width: 1080, height: 1350, note: "4:5" },
    { label: "Story / Reel", width: 1080, height: 1920, note: "9:16" },
    { label: "Profile photo", width: 320, height: 320, note: "1:1" },
  ],
  "facebook-cover-maker": [
    { label: "Desktop cover", width: 1640, height: 859, note: "1.91:1" },
    { label: "Mobile-safe cover", width: 1080, height: 1080, note: "1:1" },
    { label: "Event cover", width: 1920, height: 1080, note: "16:9" },
  ],
};

type ResultFile = { name: string; blob: Blob; width: number; height: number };

export function ResizeTool({ tool }: { tool: Tool }) {
  const config = tool.resizer!;
  const multiple = config.multiple;
  const socialPresets = socialPresetsBySlug[tool.slug] ?? [];
  const [files, setFiles] = useState<File[]>([]);
  const [width, setWidth] = useState(config.width);
  const [height, setHeight] = useState(config.height);
  const [lockRatio, setLockRatio] = useState(config.lockRatio);
  const [method, setMethod] = useState<"cover" | "contain">("cover");
  const [format, setFormat] = useState<OutputFormat>("jpeg");
  const [quality, setQuality] = useState(92);
  const [original, setOriginal] = useState<{ width: number; height: number } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [results, setResults] = useState<ResultFile[]>([]);
  const toast = useToast();
  const firstFile = files[0] ?? null;
  const previewUrl = useObjectUrl(firstFile);

  const sourceRatio = original ? original.width / original.height : width / height;
  const isSocial = tool.category === "social";
  const isBulk = tool.slug === "bulk-image-resizer";

  useEffect(() => {
    let cancelled = false;
    if (!firstFile) {
      setOriginal(null);
      return;
    }
    loadImageFile(firstFile)
      .then((loaded) => {
        if (cancelled) return;
        setOriginal({ width: loaded.width, height: loaded.height });
        if (tool.slug === "image-resizer" || isBulk) {
          setWidth(loaded.width);
          setHeight(loaded.height);
        }
      })
      .catch((imageError) => {
        if (!cancelled) {
          setError(
            imageError instanceof Error ? imageError.message : "Could not read this image.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [firstFile, tool.slug, isBulk]);

  const resultItems = useMemo(
    () =>
      results.map((result) => ({
        ...result,
        size: result.blob.size,
        url: URL.createObjectURL(result.blob),
        meta: `${result.width} × ${result.height}`,
      })),
    [results],
  );

  useEffect(
    () => () => resultItems.forEach((item) => URL.revokeObjectURL(item.url)),
    [resultItems],
  );

  const reset = () => {
    setFiles([]);
    setResults([]);
    setError("");
    setProgress(0);
    setOriginal(null);
    setWidth(config.width);
    setHeight(config.height);
  };

  const addFiles = (incoming: File[]) => {
    if (!multiple) {
      setFiles(incoming.slice(0, 1));
    } else {
      const merged = [...files];
      incoming.forEach((file) => {
        if (!merged.some((item) => item.name === file.name && item.size === file.size)) {
          merged.push(file);
        }
      });
      setFiles(merged.slice(0, 30));
    }
    setResults([]);
    setError("");
  };

  const updateWidth = (value: number) => {
    const next = Math.max(1, Math.min(12000, Math.round(value)));
    setWidth(next);
    if (lockRatio) {
      setHeight(Math.max(1, Math.round(next / sourceRatio)));
    }
    setResults([]);
  };

  const updateHeight = (value: number) => {
    const next = Math.max(1, Math.min(12000, Math.round(value)));
    setHeight(next);
    if (lockRatio) {
      setWidth(Math.max(1, Math.round(next * sourceRatio)));
    }
    setResults([]);
  };

  const applyPreset = (preset: SocialPreset) => {
    setWidth(preset.width);
    setHeight(preset.height);
    setLockRatio(false);
    setResults([]);
  };

  const process = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setProgress(0);
    setError("");
    setResults([]);
    try {
      const output: ResultFile[] = [];
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        const loaded = await loadImageFile(file);
        const base =
          method === "cover"
            ? drawCover(loaded.element, width, height, "#ffffff")
            : drawContain(loaded.element, width, height, "#ffffff");
        const resized =
          method === "cover"
            ? base
            : resizeCanvasHighQuality(loaded.element, width, height);
        const canvas = method === "contain" ? resized : base;
        const mime = OUTPUT_MIME[format];
        const blob = await canvasToBlob(
          canvas,
          mime,
          format === "png" ? 1 : quality / 100,
        );
        output.push({
          name: makeOutputName(file.name, mime, `${width}x${height}`),
          blob,
          width,
          height,
        });
        setProgress(((index + 1) / files.length) * 100);
      }
      setResults(output);
      toast(
        output.length === 1
          ? "Image resized successfully."
          : `${output.length} images resized.`,
      );
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Resize failed.",
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={files.length ? "Source image" : "Add an image"}
            subtitle={
              multiple && files.length > 1
                ? `${files.length} images selected`
                : original
                  ? `Original: ${original.width} × ${original.height} px`
                  : undefined
            }
            action={
              files.length > 0 ? (
                <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset}>
                  Clear
                </Button>
              ) : undefined
            }
          />
          {files.length === 0 ? (
            <FileDropzone
              onFiles={addFiles}
              accept="image/*,.heic,.heif"
              multiple={multiple}
              title="Drop your image here"
              hint={`JPG, PNG, WEBP, AVIF, GIF, HEIC · ${multiple ? "up to 30 files · " : ""}max 150 MB`}
              actionLabel="Choose image"
            />
          ) : (
            <>
              {firstFile && (
                <MediaStage label="Source image preview">
                  {previewUrl ? (
                    <img src={previewUrl} alt={firstFile.name} />
                  ) : (
                    <div className="media-placeholder">
                      <FileImage size={28} />
                      <span>Preview unavailable</span>
                    </div>
                  )}
                </MediaStage>
              )}
              <div className="file-list">
                {files.map((file, index) => (
                  <FileRow
                    key={`${file.name}-${file.size}`}
                    name={file.name}
                    size={file.size}
                    index={multiple ? index : undefined}
                    onRemove={() => {
                      setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
                      setResults([]);
                    }}
                  />
                ))}
              </div>
              {multiple && (
                <FileDropzone
                  onFiles={addFiles}
                  accept="image/*,.heic,.heif"
                  multiple
                  compact
                  title="Add more images"
                  actionLabel="Add files"
                />
              )}
              {original && (
                <div className="dimension-strip">
                  <span>
                    Original <strong>{original.width} × {original.height}</strong>
                  </span>
                  <span>
                    Output <strong>{width} × {height}</strong>
                  </span>
                  <span>
                    Aspect <strong>{sourceRatio.toFixed(2)}:1</strong>
                  </span>
                </div>
              )}
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Resize settings"
            subtitle={
              isSocial
                ? "Pick a platform preset or set exact pixels."
                : "Width, height, and fit behavior."
            }
            eyebrow="Settings"
          />
          <div className="settings-stack">
            {socialPresets.length > 0 && (
              <div className="preset-grid">
                {socialPresets.map((preset) => {
                  const active = width === preset.width && height === preset.height;
                  return (
                    <button
                      type="button"
                      key={preset.label}
                      className={cn("preset-card", active && "is-active")}
                      onClick={() => applyPreset(preset)}
                    >
                      <span className="preset-ratio" style={{ aspectRatio: `${preset.width}/${preset.height}` }}>
                        <span>{preset.note}</span>
                      </span>
                      <span className="preset-copy">
                        <strong>{preset.label}</strong>
                        <span>{preset.width} × {preset.height}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="dimension-fields">
              <Field label="Width (px)" htmlFor="resize-width">
                <TextInput
                  id="resize-width"
                  type="number"
                  min={1}
                  max={12000}
                  value={width}
                  onChange={(event) => updateWidth(Number(event.target.value))}
                />
              </Field>
              <button
                type="button"
                className={cn("ratio-lock", lockRatio && "is-locked")}
                onClick={() => setLockRatio((value) => !value)}
                aria-label={lockRatio ? "Unlock aspect ratio" : "Lock aspect ratio"}
                title={lockRatio ? "Aspect ratio locked" : "Aspect ratio unlocked"}
              >
                {lockRatio ? <Lock size={15} /> : <Unlock size={15} />}
              </button>
              <Field label="Height (px)" htmlFor="resize-height">
                <TextInput
                  id="resize-height"
                  type="number"
                  min={1}
                  max={12000}
                  value={height}
                  onChange={(event) => updateHeight(Number(event.target.value))}
                />
              </Field>
            </div>

            {original && (
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setWidth(original.width);
                  setHeight(original.height);
                  setLockRatio(true);
                }}
              >
                <Scaling size={14} /> Use original dimensions
              </button>
            )}

            <Field
              label="Fit method"
              hint={
                method === "cover"
                  ? "Fills the frame and crops overflow — best for social posts."
                  : "Shows the whole image and adds white space where needed."
              }
            >
              <Segmented
                value={method}
                onChange={setMethod}
                options={[
                  { value: "cover", label: "Crop to fill", icon: Crop },
                  { value: "contain", label: "Fit inside", icon: Maximize },
                ]}
                label="Resize method"
              />
            </Field>

            <Field label="Output format">
              <Select
                value={format}
                onChange={(event) => setFormat(event.target.value as OutputFormat)}
                options={[
                  { value: "jpeg", label: "JPG — smallest, universal" },
                  { value: "png", label: "PNG — lossless, transparency" },
                  { value: "webp", label: "WEBP — modern, efficient" },
                ]}
              />
            </Field>

            {format !== "png" && (
              <Slider
                label="Quality"
                value={quality}
                min={25}
                max={100}
                onChange={setQuality}
                formatValue={(value) => `${value}%`}
              />
            )}

            <div className="setting-summary">
              <span>
                <Scaling size={15} /> {width} × {height} px
              </span>
              <span>
                <ImageDown size={15} /> {format === "jpeg" ? "JPG" : format.toUpperCase()}
              </span>
            </div>

            {processing && <Progress value={progress} label="Resizing images" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={Scaling}
              onClick={process}
              loading={processing}
              disabled={files.length === 0}
            >
              {processing
                ? "Resizing…"
                : multiple && files.length > 1
                  ? `Resize ${files.length} images`
                  : "Resize image"}
            </Button>
            <p className="settings-footnote">
              High-quality resampling happens locally in your browser.
            </p>
          </div>
        </Panel>
      </Workbench>

      {results.length === 1 && resultItems[0] ? (
        <OutputBlock
          filename={resultItems[0].name}
          size={resultItems[0].size}
          beforeSize={files[0]?.size}
          onDownload={() => downloadBlob(resultItems[0].blob, resultItems[0].name)}
          onReset={reset}
          preview={
            <MediaStage>
              <img src={resultItems[0].url} alt={resultItems[0].name} />
            </MediaStage>
          }
        />
      ) : results.length > 1 ? (
        <ResultGallery
          items={resultItems}
          onDownload={(item) => downloadBlob(item.blob, item.name)}
          onDownloadAll={() =>
            void downloadZip(
              results.map((item) => ({ name: item.name, blob: item.blob })),
              "nkfykit-resized.zip",
            )
          }
          onReset={reset}
        />
      ) : null}
    </>
  );
}
