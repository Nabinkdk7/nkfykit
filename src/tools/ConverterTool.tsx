import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Download,
  FileImage,
  ImageDown,
  Layers,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  checkCanvasFormat,
  convertImageFile,
  OUTPUT_MIME,
  type OutputFormat,
} from "../lib/image";
import { downloadBlob, formatBytes } from "../lib/utils";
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
  Slider,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type ResultFile = {
  name: string;
  blob: Blob;
  width: number;
  height: number;
  sourceName: string;
};

const formatOptions = [
  { value: "png", label: "PNG" },
  { value: "jpeg", label: "JPG" },
  { value: "webp", label: "WEBP" },
  { value: "avif", label: "AVIF" },
] as const;

export function ConverterTool({ tool }: { tool: Tool }) {
  const preset = tool.converter;
  const allowFormat = preset?.allowFormat ?? true;
  const multiple = preset?.multiple ?? true;
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<OutputFormat>(preset?.format ?? "webp");
  const [quality, setQuality] = useState(90);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [results, setResults] = useState<ResultFile[]>([]);
  const toast = useToast();
  const singleFile = files.length === 1 ? files[0] : null;
  const singlePreview = useObjectUrl(singleFile);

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

  useEffect(() => {
    return () => {
      resultItems.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [resultItems]);

  const reset = () => {
    setFiles([]);
    setResults([]);
    setError("");
    setProgress(0);
  };

  const addFiles = (incoming: File[]) => {
    if (!multiple) {
      setFiles(incoming.slice(0, 1));
      setResults([]);
      setError("");
      return;
    }
    const merged = [...files];
    incoming.forEach((file) => {
      if (
        !merged.some(
          (existing) =>
            existing.name === file.name &&
            existing.size === file.size &&
            existing.lastModified === file.lastModified,
        )
      ) {
        merged.push(file);
      }
    });
    if (merged.length > 30) {
      toast("You can process up to 30 files at once.", "error");
    }
    setFiles(merged.slice(0, 30));
    setResults([]);
    setError("");
  };

  const process = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setProgress(0);
    setError("");
    setResults([]);
    try {
      if (
        (format === "avif" || format === "webp") &&
        !(await checkCanvasFormat(OUTPUT_MIME[format]))
      ) {
        throw new Error(
          `${format.toUpperCase()} encoding isn't available in this browser. Try JPG or PNG, or open this page in a recent Chrome, Edge, or Firefox.`,
        );
      }
      const output: ResultFile[] = [];
      const failed: string[] = [];
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        try {
          const result = await convertImageFile(
            file,
            format,
            quality / 100,
          );
          output.push({
            name: result.name,
            blob: result.blob,
            width: result.width,
            height: result.height,
            sourceName: file.name,
          });
        } catch (fileError) {
          failed.push(
            `${file.name}: ${fileError instanceof Error ? fileError.message : "Conversion failed."}`,
          );
        }
        setProgress(((index + 1) / files.length) * 100);
      }
      if (output.length === 0) {
        throw new Error(failed[0] ?? "Nothing could be converted.");
      }
      setResults(output);
      if (failed.length > 0) {
        setError(
          `${failed.length} file${failed.length === 1 ? "" : "s"} could not be converted. ${failed[0]}`,
        );
      } else {
        toast(
          output.length === 1
            ? "Image converted successfully."
            : `${output.length} images converted.`,
        );
      }
    } catch (processError) {
      setError(
        processError instanceof Error ? processError.message : "Conversion failed.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadAll = () => {
    void downloadZip(
      results.map((result) => ({ name: result.name, blob: result.blob })),
      `nkfykit-converted-${format}.zip`,
    );
  };

  const isLossy = format !== "png";

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title={files.length > 0 ? "Source files" : "Add your images"}
            subtitle={
              files.length > 0
                ? `${files.length} file${files.length === 1 ? "" : "s"} selected · ${formatBytes(files.reduce((sum, file) => sum + file.size, 0))}`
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
              accept={preset?.accept ?? "image/*"}
              multiple={multiple}
              title="Drop your images here"
              hint={`${allowFormat ? "JPG, PNG, WEBP, AVIF, GIF, BMP" : format.toUpperCase()} · up to 30 files · max 150 MB each`}
              actionLabel="Choose images"
            />
          ) : (
            <>
              {singleFile ? (
                <MediaStage label="Selected image preview">
                  {singlePreview ? (
                    <img src={singlePreview} alt={singleFile.name} />
                  ) : (
                    <div className="media-placeholder">
                      <FileImage size={28} />
                      <span>Preview unavailable</span>
                    </div>
                  )}
                </MediaStage>
              ) : null}
              <div className="file-list">
                {files.map((file, index) => (
                  <FileRow
                    key={`${file.name}-${file.size}-${file.lastModified}`}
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
                  accept={preset?.accept ?? "image/*"}
                  multiple
                  compact
                  title="Add more images"
                  actionLabel="Add files"
                />
              )}
              {singleFile && (
                <div className="source-meta">
                  <span>
                    <strong>{singleFile.name}</strong>
                  </span>
                  <span>{formatBytes(singleFile.size)}</span>
                  <span>{singleFile.type || "Unknown type"}</span>
                </div>
              )}
            </>
          )}
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="Output settings"
            subtitle="Choose a format and fine-tune the quality."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            {allowFormat ? (
              <Field
                label="Convert to"
                hint="Transparency is preserved in PNG, WEBP, and AVIF. JPG uses a white background."
              >
                <Segmented
                  value={format}
                  onChange={(value) => {
                    setFormat(value);
                    setResults([]);
                  }}
                  options={[...formatOptions]}
                  label="Output format"
                />
              </Field>
            ) : (
              <div className="format-fixed">
                <span className="format-fixed-icon">
                  <ImageDown size={18} />
                </span>
                <span>
                  <small>Output format</small>
                  <strong>{format === "jpeg" ? "JPG" : format.toUpperCase()}</strong>
                </span>
                <Check size={16} />
              </div>
            )}

            <Slider
              label={isLossy ? "Quality" : "Quality (not applied to PNG)"}
              value={quality}
              min={20}
              max={100}
              step={1}
              onChange={setQuality}
              formatValue={(value) => `${value}%`}
              hint={
                isLossy
                  ? "90% is a great balance for most images. Lower values create smaller files."
                  : "PNG is lossless, so the quality slider has no effect."
              }
              disabled={!isLossy}
            />

            <div className="setting-summary">
              <span>
                <FileImage size={15} /> {files.length} input{files.length === 1 ? "" : "s"}
              </span>
              <span>
                <Download size={15} /> {format === "jpeg" ? "JPG" : format.toUpperCase()}
              </span>
              <span>
                <Layers size={15} /> {multiple ? "Batch ready" : "Single file"}
              </span>
            </div>

            {processing && <Progress value={progress} label="Converting images" />}
            {error && <Alert tone="error">{error}</Alert>}

            <Button
              size="lg"
              fullWidth
              icon={Sparkles}
              onClick={process}
              loading={processing}
              disabled={files.length === 0}
            >
              {processing ? "Converting…" : multiple && files.length > 1 ? `Convert ${files.length} images` : "Convert image"}
            </Button>
            <p className="settings-footnote">
              Files are processed in your browser. Nothing is uploaded.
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
          note="Metadata is removed during conversion to keep the output clean and private."
          preview={
            <MediaStage checkerboard>
              <img src={resultItems[0].url} alt={resultItems[0].name} />
            </MediaStage>
          }
        />
      ) : results.length > 1 ? (
        <ResultGallery
          items={resultItems}
          onDownload={(item) => downloadBlob(item.blob, item.name)}
          onDownloadAll={handleDownloadAll}
          onReset={reset}
        />
      ) : null}
    </>
  );
}
