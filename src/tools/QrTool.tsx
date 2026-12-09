import { useEffect, useRef, useState } from "react";
import {
  Download,
  Link2,
  QrCode,
  RotateCcw,
  Wifi,
} from "lucide-react";
import type { Tool } from "../data/tools";
import { cn, downloadBlob } from "../lib/utils";
import { Panel, PanelHeader, Workbench } from "../components/ToolWorkspace";
import {
  Alert,
  Button,
  Field,
  Select,
  TextArea,
  TextInput,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { Slider } from "../components/ui";

type Mode = "text" | "url" | "wifi";

export function QrTool({ tool }: { tool: Tool }) {
  void tool;
  const [mode, setMode] = useState<Mode>("url");
  const [text, setText] = useState("https://nkfykit.com");
  const [ssid, setSsid] = useState("");
  const [password, setPassword] = useState("");
  const [encryption, setEncryption] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [size, setSize] = useState(1024);
  const [margin, setMargin] = useState(2);
  const [errorCorrection, setErrorCorrection] = useState<"L" | "M" | "Q" | "H">("M");
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [empty, setEmpty] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const toast = useToast();

  const payload =
    mode === "wifi"
      ? ssid.trim()
        ? `WIFI:T:${encryption};S:${ssid.trim().replace(/([\\;,:"])/g, "\\$1")};${
            encryption === "nopass"
              ? ""
              : `P:${password.replace(/([\\;,:"])/g, "\\$1")};`
          };`
        : ""
      : text.trim();

  useEffect(() => {
    if (!payload) {
      setEmpty(true);
      const canvas = canvasRef.current;
      if (canvas) {
        const context = canvas.getContext("2d");
        context?.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }
    setEmpty(false);
    let cancelled = false;
    setGenerating(true);
    const timer = window.setTimeout(async () => {
      try {
        const { default: QRCode } = await import("qrcode");
        if (cancelled || !canvasRef.current) return;
        await QRCode.toCanvas(canvasRef.current, payload, {
          width: Math.min(size, 1024),
          margin,
          errorCorrectionLevel: errorCorrection,
          color: { dark: "#0a0a0a", light: "#ffffff" },
        });
        setError("");
      } catch (generationError) {
        if (!cancelled) {
          setError(
            generationError instanceof Error
              ? generationError.message
              : "Could not generate this QR code.",
          );
        }
      } finally {
        if (!cancelled) setGenerating(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [payload, size, margin, errorCorrection]);

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || empty) return;
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, "nkfykit-qr-code.png");
        toast("QR code downloaded.");
      }
    }, "image/png");
  };

  const downloadSvg = async () => {
    if (!payload) return;
    try {
      const { default: QRCode } = await import("qrcode");
      const svg = await QRCode.toString(payload, {
        type: "svg",
        margin,
        width: size,
        errorCorrectionLevel: errorCorrection,
        color: { dark: "#0a0a0a", light: "#ffffff" },
      });
      downloadBlob(new Blob([svg], { type: "image/svg+xml" }), "nkfykit-qr-code.svg");
      toast("SVG QR code downloaded.");
    } catch {
      toast("Could not create the SVG.", "error");
    }
  };

  const reset = () => {
    setText("");
    setSsid("");
    setPassword("");
    setError("");
  };

  return (
    <>
      <Workbench>
        <Panel className="workspace-editor">
          <PanelHeader
            title="QR preview"
            subtitle="Updates automatically as you type."
            eyebrow="Preview"
          />
          <div className="qr-preview-stage">
            {empty ? (
              <div className="qr-empty">
                <QrCode size={34} />
                <strong>Your QR code appears here</strong>
                <span>Add a link, text, or Wi-Fi details to get started.</span>
              </div>
            ) : (
              <>
                <div className="qr-frame">
                  <canvas ref={canvasRef} aria-label="Generated QR code" />
                </div>
                <div className="qr-caption">
                  <QrCode size={14} />
                  <span>{generating ? "Updating…" : "Scannable · high contrast · quiet zone included"}</span>
                </div>
              </>
            )}
          </div>
          <div className="qr-actions">
            <Button icon={Download} onClick={downloadPng} disabled={empty}>
              Download PNG
            </Button>
            <Button variant="secondary" onClick={downloadSvg} disabled={empty}>
              Download SVG
            </Button>
            <Button variant="ghost" icon={RotateCcw} onClick={reset}>
              Clear
            </Button>
          </div>
        </Panel>

        <Panel className="workspace-settings">
          <PanelHeader
            title="QR content"
            subtitle="Choose what the code should open."
            eyebrow="Settings"
          />
          <div className="settings-stack">
            <div className="qr-mode-tabs" role="tablist" aria-label="QR content type">
              {[
                { id: "url", label: "URL", icon: Link2 },
                { id: "text", label: "Text", icon: QrCode },
                { id: "wifi", label: "Wi-Fi", icon: Wifi },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={mode === item.id}
                    className={cn(mode === item.id && "is-active")}
                    onClick={() => setMode(item.id as Mode)}
                  >
                    <Icon size={15} />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {mode === "url" && (
              <Field label="Destination URL" hint="Include https:// for the best compatibility.">
                <TextInput
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="https://example.com"
                  type="url"
                  inputMode="url"
                />
              </Field>
            )}

            {mode === "text" && (
              <Field label="Text or message">
                <TextArea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  rows={5}
                  placeholder="Enter any text for the QR code…"
                />
              </Field>
            )}

            {mode === "wifi" && (
              <>
                <Field label="Network name (SSID)">
                  <TextInput
                    value={ssid}
                    onChange={(event) => setSsid(event.target.value)}
                    placeholder="My Wi-Fi"
                  />
                </Field>
                <Field label="Password" optional>
                  <TextInput
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Network password"
                    disabled={encryption === "nopass"}
                  />
                </Field>
                <Field label="Security">
                  <Select
                    value={encryption}
                    onChange={(event) => setEncryption(event.target.value as typeof encryption)}
                    options={[
                      { value: "WPA", label: "WPA / WPA2 / WPA3" },
                      { value: "WEP", label: "WEP" },
                      { value: "nopass", label: "No password" },
                    ]}
                  />
                </Field>
              </>
            )}

            <div className="settings-row">
              <Field label="Error correction">
                <Select
                  value={errorCorrection}
                  onChange={(event) => setErrorCorrection(event.target.value as typeof errorCorrection)}
                  options={[
                    { value: "L", label: "Low · 7%" },
                    { value: "M", label: "Medium · 15%" },
                    { value: "Q", label: "Quartile · 25%" },
                    { value: "H", label: "High · 30%" },
                  ]}
                />
              </Field>
              <Field label="Quiet zone">
                <Select
                  value={String(margin)}
                  onChange={(event) => setMargin(Number(event.target.value))}
                  options={[
                    { value: "0", label: "None" },
                    { value: "1", label: "1 module" },
                    { value: "2", label: "2 modules" },
                    { value: "4", label: "4 modules" },
                  ]}
                />
              </Field>
            </div>

            <Slider
              label="Export size"
              value={size}
              min={256}
              max={2048}
              step={128}
              onChange={setSize}
              formatValue={(value) => `${value} × ${value}`}
            />

            {error && <Alert tone="error">{error}</Alert>}
            <p className="settings-footnote">
              The preview is capped at 1024 px for performance. SVG export is
              infinitely scalable.
            </p>
          </div>
        </Panel>
      </Workbench>
    </>
  );
}
