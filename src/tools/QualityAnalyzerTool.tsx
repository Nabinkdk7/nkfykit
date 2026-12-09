import { useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Gauge,
  ImagePlus,
  RotateCcw,
  ScanLine,
  SlidersHorizontal,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { Tool } from "../data/tools";
import {
  createCanvas,
  drawImageToCanvas,
  loadImageFile,
  qualityMetrics,
  type LoadedImage,
} from "../lib/image";
import { downloadText, formatBytes, formatNumber } from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import { MediaStage, Panel, PanelHeader, Workbench } from "../components/ToolWorkspace";
import { Alert, Button, Progress, Stat } from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type Metrics = ReturnType<typeof qualityMetrics> | null;

function scoreLabel(score: number) {
  if (score >= 82) return "Excellent";
  if (score >= 68) return "Good";
  if (score >= 52) return "Fair";
  return "Needs attention";
}

function metricNote(key: string, value: number) {
  if (key === "sharpness") {
    if (value < 30) return "Soft edges — consider light sharpening.";
    if (value > 80) return "Crisp detail with strong edge definition.";
    return "Natural detail across the frame.";
  }
  if (key === "brightness") {
    if (value < 34) return "Underexposed; shadows may hide detail.";
    if (value > 72) return "Bright exposure; highlights may clip.";
    return "Balanced exposure in the midtones.";
  }
  if (key === "contrast") {
    if (value < 34) return "Flat contrast; the image may look hazy.";
    if (value > 80) return "Punchy contrast with deep shadows.";
    return "Comfortable contrast range.";
  }
  if (value < 20) return "Low color presence; nearly monochrome.";
  if (value > 75) return "Vivid, saturated color palette.";
  return "Moderate, natural color presence.";
}

export function QualityAnalyzerTool({ tool }: { tool: Tool }) {
  void tool;
  const [file, setFile] = useState<File | null>(null);
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [metrics, setMetrics] = useState<Metrics>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const fileUrl = useObjectUrl(file);
  const toast = useToast();

  useEffect(() => {
    if (!file) {
      setLoaded(null);
      setMetrics(null);
      return;
    }
    let cancelled = false;
    setAnalyzing(true);
    setError("");
    setMetrics(null);
    loadImageFile(file)
      .then((image) => {
        if (cancelled) return;
        setLoaded(image);
        const maxSide = 1500;
        const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
        const canvas =
          scale < 1
            ? (() => {
                const resized = createCanvas(image.width * scale, image.height * scale);
                const context = resized.getContext("2d");
                context?.drawImage(image.element, 0, 0, resized.width, resized.height);
                return resized;
              })()
            : drawImageToCanvas(image.element);
        window.setTimeout(() => {
          if (cancelled) return;
          try {
            setMetrics(qualityMetrics(canvas));
          } catch (metricError) {
            setError(
              metricError instanceof Error
                ? metricError.message
                : "Could not analyze this image.",
            );
          } finally {
            setAnalyzing(false);
          }
        }, 60);
      })
      .catch((loadError) => {
        if (cancelled) return;
        setAnalyzing(false);
        setError(
          loadError instanceof Error ? loadError.message : "Could not open that image.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  const downloadReport = () => {
    if (!file || !loaded || !metrics) return;
    const report = [
      "NKfyKit — Image Quality Report",
      "",
      `File: ${file.name}`,
      `Dimensions: ${loaded.width} × ${loaded.height} px`,
      `Megapixels: ${((loaded.width * loaded.height) / 1_000_000).toFixed(2)} MP`,
      `File size: ${formatBytes(file.size)}`,
      `Overall score: ${metrics.score}/100 (${scoreLabel(metrics.score)})`,
      `Sharpness: ${metrics.sharpness}/100`,
      `Brightness: ${metrics.brightness}/100`,
      `Contrast: ${metrics.contrast}/100`,
      `Color presence: ${metrics.colorfulness}/100`,
      "",
      `Generated locally at ${new Date().toISOString()}`,
    ].join("\n");
    downloadText(report, "nkfykit-quality-report.txt");
    toast("Quality report downloaded.");
  };

  const reset = () => {
    setFile(null);
    setLoaded(null);
    setMetrics(null);
    setError("");
  };

  const breakdown = metrics
    ? [
        { key: "sharpness", label: "Sharpness", value: metrics.sharpness },
        { key: "brightness", label: "Brightness", value: metrics.brightness },
        { key: "contrast", label: "Contrast", value: metrics.contrast },
        { key: "colorfulness", label: "Color presence", value: metrics.colorfulness },
      ]
    : [];

  return (
    <Workbench>
      <Panel className="workspace-editor">
        <PanelHeader
          title={file ? "Quality report" : "Analyze an image"}
          subtitle={
            file
              ? `${file.name} · ${formatBytes(file.size)}`
              : "A practical read on resolution, exposure, detail, and color."
          }
          action={
            file ? (
              <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset}>
                New image
              </Button>
            ) : undefined
          }
        />
        {!file ? (
          <FileDropzone
            onFiles={(files) => setFile(files[0] ?? null)}
            accept="image/*,.heic,.heif"
            title="Drop an image to analyze"
            hint="PNG, JPG, WEBP, AVIF, or HEIC · processed on-device"
            actionLabel="Choose image"
          />
        ) : (
          <>
            <div className="analyzer-source">
              <MediaStage className="analyzer-preview">
                {fileUrl ? <img src={fileUrl} alt={file.name} /> : <ImagePlus size={26} />}
              </MediaStage>
              <div className="analyzer-source-copy">
                <strong>{file.name}</strong>
                <span>
                  {loaded ? `${loaded.width} × ${loaded.height} px` : "Reading…"}
                  {loaded ? ` · ${((loaded.width * loaded.height) / 1_000_000).toFixed(2)} MP` : ""}
                </span>
                <span>{formatBytes(file.size)}</span>
                {loaded && (
                  <span>
                    {formatNumber(Math.round((file.size * 8) / (loaded.width * loaded.height)))} bits
                    per pixel
                  </span>
                )}
              </div>
            </div>

            {analyzing && <Progress label="Measuring sharpness, exposure, and color" />}
            {error && <Alert tone="error">{error}</Alert>}

            {metrics && (
              <>
                <div className="score-panel">
                  <div
                    className="score-ring"
                    style={{
                      background: `conic-gradient(#0a0a0a ${metrics.score * 3.6}deg, #ececec 0deg)`,
                    }}
                    role="img"
                    aria-label={`Overall quality score ${metrics.score} out of 100`}
                  >
                    <span>
                      <strong>{metrics.score}</strong>
                      <small>/ 100</small>
                    </span>
                  </div>
                  <div className="score-copy">
                    <span className="eyebrow">Overall quality</span>
                    <h3>{scoreLabel(metrics.score)}</h3>
                    <p>
                      Weighted from sharpness, exposure, contrast, and color. A
                      higher score usually means the image will hold up after
                      resizing or compression.
                    </p>
                    <div className="score-tags">
                      <span><Gauge size={13} /> {formatNumber(metrics.pixels)} sampled pixels</span>
                      <span><ScanLine size={13} /> Local analysis</span>
                    </div>
                  </div>
                </div>

                <div className="metric-list">
                  {breakdown.map((metric) => (
                    <div className="metric-row" key={metric.key}>
                      <div className="metric-row-head">
                        <span>{metric.label}</span>
                        <strong>{metric.value}</strong>
                      </div>
                      <div className="metric-track">
                        <span style={{ width: `${metric.value}%` }} />
                      </div>
                      <p>{metricNote(metric.key, metric.value)}</p>
                    </div>
                  ))}
                </div>

                <div className="analyzer-stats">
                  <Stat label="Dimensions" value={loaded ? `${loaded.width} × ${loaded.height}` : "—"} sub="pixels" />
                  <Stat label="Megapixels" value={loaded ? ((loaded.width * loaded.height) / 1_000_000).toFixed(2) : "—"} sub="MP" />
                  <Stat label="File size" value={formatBytes(file.size)} sub={file.type || "image"} />
                  <Stat label="Brightness" value={`${metrics.brightness}%`} sub="mean luminance" />
                </div>

                <div className="recommendations">
                  <h3><Sparkles size={16} /> Recommended next steps</h3>
                  <ul>
                    {metrics.sharpness < 45 && (
                      <li>
                        <TriangleAlert size={14} />
                        <span>Sharpening could recover perceived detail.</span>
                        <Link to="/tools/hd-image-enhancer">Enhance <ArrowUpRight size={12} /></Link>
                      </li>
                    )}
                    {metrics.brightness < 38 && (
                      <li>
                        <TriangleAlert size={14} />
                        <span>Brightness is low; lift the midtones in the editor.</span>
                        <Link to="/tools/image-editor">Adjust <ArrowUpRight size={12} /></Link>
                      </li>
                    )}
                    {metrics.brightness > 74 && (
                      <li>
                        <TriangleAlert size={14} />
                        <span>Highlights are bright; check for clipped detail.</span>
                        <Link to="/tools/image-editor">Adjust <ArrowUpRight size={12} /></Link>
                      </li>
                    )}
                    {metrics.contrast < 40 && (
                      <li>
                        <TriangleAlert size={14} />
                        <span>Contrast is flat; a small boost adds depth.</span>
                        <Link to="/tools/image-editor">Adjust <ArrowUpRight size={12} /></Link>
                      </li>
                    )}
                    {metrics.sharpness >= 45 &&
                      metrics.brightness >= 38 &&
                      metrics.brightness <= 74 &&
                      metrics.contrast >= 40 && (
                        <li>
                          <CheckCircle2 size={14} />
                          <span>This image is well exposed and ready to use.</span>
                          <Link to="/tools/image-compressor">Compress <ArrowUpRight size={12} /></Link>
                        </li>
                      )}
                    <li>
                      <Activity size={14} />
                      <span>Large files can be compressed without visible loss.</span>
                      <Link to="/tools/smart-file-size-compressor">Target size <ArrowUpRight size={12} /></Link>
                    </li>
                  </ul>
                </div>

                <div className="analyzer-actions">
                  <Button icon={Download} onClick={downloadReport}>
                    Download report
                  </Button>
                  <Button variant="secondary" icon={SlidersHorizontal} onClick={reset}>
                    Analyze another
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
