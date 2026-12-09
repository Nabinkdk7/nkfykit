import { useEffect, useState } from "react";
import {
  Contrast,
  FlipHorizontal,
  FlipVertical,
  ImageDown,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  applyAdjustments,
  canvasToBlob,
  defaultAdjustments,
  loadImageFile,
  OUTPUT_MIME,
  transformCanvas,
  type OutputFormat,
} from "../lib/image";
import { downloadBlob, makeOutputName } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import {
  FileRow,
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
  Progress,
  Select,
  Slider,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type EditState = {
  brightness: number;
  contrast: number;
  saturation: number;
  grayscale: number;
  sharpness: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
};

const initialEdit: EditState = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  grayscale: 0,
  sharpness: 0,
  rotation: 0,
  flipH: false,
  flipV: false,
};

export function EditorTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [edit, setEdit] = useState<EditState>(initialEdit);
  const [format, setFormat] = useState<OutputFormat>("jpeg");
  const [quality, setQuality] = useState(92);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; name: string; width: number; height: number } | null>(null);
  const [error, setError] = useState("");
  const inputUrl = useObjectUrl(file);
  const outputUrl = useObjectUrl(result?.blob);
  const toast = useToast();

  useEffect(() => {
    setResult(null);
    setError("");
  }, [file, edit, format, quality]);

  const update = <K extends keyof EditState>(key: K, value: EditState[K]) => {
    setEdit((current) => ({ ...current, [key]: value }));
  };

  const previewFilter = [
    `brightness(${100 + edit.brightness}%)`,
    `contrast(${100 + edit.contrast}%)`,
    `saturate(${100 + edit.saturation}%)`,
    `grayscale(${edit.grayscale}%)`,
  ].join(" ");

  const previewTransform = `rotate(${edit.rotation}deg) scaleX(${edit.flipH ? -1 : 1}) scaleY(${edit.flipV ? -1 : 1})`;

  const process = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(15);
    setError("");
    setResult(null);
    try {
      const loaded = await loadImageFile(file);
      let canvas = transformCanvas(
        loaded.element,
        edit.rotation,
        edit.flipH,
        edit.flipV,
      );
      setProgress(45);
      canvas = applyAdjustments(canvas, {
        ...defaultAdjustments,
        brightness: edit.brightness,
        contrast: edit.contrast,
        saturation: edit.saturation,
        grayscale: edit.grayscale,
        sharpness: edit.sharpness,
      });
      setProgress(75);
      if (format === "jpeg") {
        const white = document.createElement("canvas");
        white.width = canvas.width;
        white.height = canvas.height;
        const context = white.getContext("2d");
        if (context) {
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, white.width, white.height);
          context.drawImage(canvas, 0, 0);
          canvas = white;
        }
      }
      const blob = await canvasToBlob(
        canvas,
        OUTPUT_MIME[format],
        format === "png" ? 1 : quality / 100,
      );
      setResult({
        blob,
        name: makeOutputName(file.name, OUTPUT_MIME[format], "edited"),
        width: canvas.width,
        height: canvas.height,
      });
      setProgress(100);
      toast("Image edits applied.");
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Could not apply edits.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setEdit(initialEdit);
    setError("");
  };

  const hasEdits =
    edit.brightness !== 0 ||
    edit.contrast !== 0 ||
    edit.saturation !== 0 ||
    edit.grayscale !== 0 ||
    edit.sharpness !== 0 ||
    edit.rotation !== 0 ||
    edit.flipH ||
    edit.flipV;

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Live preview" : "Add an image"}
            subtitle={
              file
                ? "Preview reflects your adjustments. The final export uses full resolution."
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
              title="Drop an image to edit"
              hint="JPG, PNG, WEBP, AVIF, GIF, HEIC · max 150 MB"
              actionLabel="Choose image"
            />
          ) : (
            <>
              <MediaStage className="editor-stage" label="Live image preview">
                {inputUrl && (
                  <img
                    src={inputUrl}
                    alt={file.name}
                    style={{ filter: previewFilter, transform: previewTransform }}
                  />
                )}
              </MediaStage>
              <div className="editor-toolbar">
                <button
                  type="button"
                  onClick={() => update("rotation", (edit.rotation + 90) % 360)}
                >
                  <RotateCw size={16} /> Rotate 90°
                </button>
                <button
                  type="button"
                  className={edit.flipH ? "is-active" : ""}
                  onClick={() => update("flipH", !edit.flipH)}
                >
                  <FlipHorizontal size={16} /> Flip H
                </button>
                <button
                  type="button"
                  className={edit.flipV ? "is-active" : ""}
                  onClick={() => update("flipV", !edit.flipV)}
                >
                  <FlipVertical size={16} /> Flip V
                </button>
                <button
                  type="button"
                  onClick={() => setEdit(initialEdit)}
                  disabled={!hasEdits}
                >
                  <RotateCcw size={15} /> Reset edits
                </button>
              </div>
              <div className="file-list">
                <FileRow name={file.name} size={file.size} onRemove={reset} />
              </div>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Adjustments"
            subtitle="Small changes make a big difference."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Slider
              label="Brightness"
              value={edit.brightness}
              min={-70}
              max={70}
              onChange={(value) => update("brightness", value)}
              formatValue={(value) => `${value > 0 ? "+" : ""}${value}`}
            />
            <Slider
              label="Contrast"
              value={edit.contrast}
              min={-60}
              max={60}
              onChange={(value) => update("contrast", value)}
              formatValue={(value) => `${value > 0 ? "+" : ""}${value}`}
            />
            <Slider
              label="Saturation"
              value={edit.saturation}
              min={-100}
              max={100}
              onChange={(value) => update("saturation", value)}
              formatValue={(value) => `${value > 0 ? "+" : ""}${value}`}
            />
            <Slider
              label="Grayscale"
              value={edit.grayscale}
              min={0}
              max={100}
              onChange={(value) => update("grayscale", value)}
              formatValue={(value) => `${value}%`}
            />
            <Slider
              label="Sharpness"
              value={edit.sharpness}
              min={0}
              max={100}
              onChange={(value) => update("sharpness", value)}
              formatValue={(value) => `${value}%`}
            />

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

            {processing && <Progress value={progress} label="Applying edits" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={SlidersHorizontal}
              onClick={process}
              loading={processing}
              disabled={!file}
            >
              {processing ? "Applying edits…" : "Apply & export"}
            </Button>
            <p className="settings-footnote">
              Need a different crop? Use the Image Cropper for precise framing.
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
            <div className="editor-result checkerboard">
              {outputUrl && <img src={outputUrl} alt={result.name} />}
            </div>
          }
          note={`Final output: ${result.width} × ${result.height} px.`}
        />
      )}
    </>
  );
}
