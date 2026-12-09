import { useEffect, useState } from "react";
import {
  Check,
  Droplets,
  Eraser,
  FileImage,
  RotateCcw,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  canvasToBlob,
  drawImageToCanvas,
  loadImageFile,
  removeBackground,
} from "../lib/image";
import { cn, downloadBlob, formatBytes, makeOutputName } from "../lib/utils";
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
  Segmented,
  Slider,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type Background = "transparent" | "white" | "black";

export function BackgroundRemoverTool({ tool }: { tool: Tool }) {
  const isAi = tool.slug === "ai-background-remover";
  const isTransparent = tool.slug === "transparent-background-maker";
  const [file, setFile] = useState<File | null>(null);
  const [tolerance, setTolerance] = useState(isTransparent ? 48 : isAi ? 42 : 36);
  const [softness, setSoftness] = useState(26);
  const [background, setBackground] = useState<Background>("transparent");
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
  }, [file, tolerance, softness, background]);

  const process = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(8);
    setError("");
    setResult(null);
    try {
      const loaded = await loadImageFile(file);
      const maxSide = 2600;
      const factor = Math.min(1, maxSide / Math.max(loaded.width, loaded.height));
      const width = Math.round(loaded.width * factor);
      const height = Math.round(loaded.height * factor);
      const source = drawImageToCanvas(loaded.element, width, height);
      setProgress(35);
      const cutout = removeBackground(source, {
        tolerance,
        softness,
        replaceColor:
          background === "transparent"
            ? null
            : background === "white"
              ? "#ffffff"
              : "#000000",
      });
      setProgress(75);
      const mime = "image/png" as const;
      const blob = await canvasToBlob(cutout, mime, 1);
      setResult({
        blob,
        name: makeOutputName(file.name, mime, "cutout"),
        width: cutout.width,
        height: cutout.height,
      });
      setProgress(100);
      toast("Background removed.");
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Background removal failed.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError("");
    setProgress(0);
  };

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={file ? "Source image" : "Add an image"}
            subtitle={
              file
                ? "Clean, high-contrast backgrounds produce the best cutouts."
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
              title="Drop an image with a clean background"
              hint="JPG, PNG, WEBP, HEIC · solid or near-solid backgrounds work best"
              actionLabel="Choose image"
            />
          ) : (
            <>
              <MediaStage checkerboard label="Source image preview">
                {inputUrl && <img src={inputUrl} alt={file.name} />}
              </MediaStage>
              <div className="file-list">
                <FileRow name={file.name} size={file.size} onRemove={reset} />
              </div>
              <div className="removal-tips">
                <span><Check size={14} /> Product on white</span>
                <span><Check size={14} /> Logos & graphics</span>
                <span><Check size={14} /> Solid-color portraits</span>
              </div>
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Cutout settings"
            subtitle={
              isAi
                ? "Adaptive edge detection with local processing."
                : "Tune how aggressively the background is removed."
            }
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <Slider
              label="Removal tolerance"
              value={tolerance}
              min={5}
              max={90}
              onChange={setTolerance}
              formatValue={(value) => `${value}%`}
              hint="Increase if background traces remain. Decrease if parts of the subject disappear."
            />
            <Slider
              label="Edge softness"
              value={softness}
              min={0}
              max={100}
              onChange={setSoftness}
              formatValue={(value) => `${value}%`}
              hint="Feathers the cutout edge for a more natural result."
            />

            <Field
              label="Background"
              hint="Transparent output is saved as PNG."
            >
              <Segmented
                value={background}
                onChange={(value) => {
                  setBackground(value);
                  setResult(null);
                }}
                options={[
                  { value: "transparent", label: "Transparent" },
                  { value: "white", label: "White" },
                  { value: "black", label: "Black" },
                ]}
                label="Output background"
              />
            </Field>

            <div className="process-note">
              <span className="process-note-icon">
                {isAi ? <WandSparkles size={17} /> : <Droplets size={17} />}
              </span>
              <div>
                <strong>How it works</strong>
                <p>
                  NKfyKit samples the edges of your image, then removes connected
                  background regions. Works best on plain, high-contrast backdrops.
                </p>
              </div>
            </div>

            {processing && <Progress value={progress} label="Detecting background" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={isAi ? Sparkles : Eraser}
              onClick={process}
              loading={processing}
              disabled={!file}
            >
              {processing ? "Removing background…" : "Remove background"}
            </Button>
            <p className="settings-footnote">
              No image or face data leaves this browser.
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
            <div className="cutout-result">
              <div className={cn("cutout-frame", background === "transparent" && "checkerboard")}>
                {outputUrl && <img src={outputUrl} alt={result.name} />}
              </div>
              <div className="cutout-meta">
                <div>
                  <small>Output</small>
                  <strong>PNG · {result.width} × {result.height}</strong>
                </div>
                <div>
                  <small>Background</small>
                  <strong className="capitalize">{background}</strong>
                </div>
                <div>
                  <small>Edge</small>
                  <strong>Feathered</strong>
                </div>
              </div>
            </div>
          }
          note="For complex backgrounds (hair, foliage, glass), try increasing tolerance and softness."
        />
      )}
    </>
  );
}
