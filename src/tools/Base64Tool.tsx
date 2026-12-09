import { useEffect, useMemo, useState } from "react";
import {
  Binary,
  Check,
  Copy,
  Download,
  ImagePlus,
  RotateCcw,
  Upload,
} from "lucide-react";
import type { Tool } from "../data/tools";
import {
  downloadBlob,
  downloadText,
  extensionForMime,
  fileBaseName,
  formatBytes,
  readFileAsDataUrl,
} from "../lib/utils";
import { FileDropzone } from "../components/FileDropzone";
import {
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
  Segmented,
  TextArea,
} from "../components/ui";
import { useToast } from "../components/Toast";
import { useObjectUrl } from "../hooks/useObjectUrl";

type Mode = "encode" | "decode";

function parseBase64(value: string) {
  const trimmed = value.trim();
  if (!trimmed) throw new Error("Paste a Base64 string or data URI first.");
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(trimmed);
  const mime = match?.[1] || "application/octet-stream";
  const payload = (match ? match[3] : trimmed).replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(payload)) {
    throw new Error("That does not look like a valid Base64 string.");
  }
  const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
  let binary: string;
  try {
    binary = atob(normalized);
  } catch {
    throw new Error("The Base64 data could not be decoded.");
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return { blob: new Blob([bytes], { type: mime }), mime };
}

export function Base64Tool({ tool }: { tool: Tool }) {
  void tool;
  const [mode, setMode] = useState<Mode>("encode");
  const [file, setFile] = useState<File | null>(null);
  const [dataUri, setDataUri] = useState("");
  const [decoded, setDecoded] = useState<{ blob: Blob; mime: string } | null>(null);
  const [input, setInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileUrl = useObjectUrl(file);
  const decodedUrl = useObjectUrl(decoded?.blob);
  const toast = useToast();

  useEffect(() => {
    setDecoded(null);
    setError("");
  }, [input, mode]);

  useEffect(() => {
    setDataUri("");
    setError("");
  }, [file]);

  const encodedUri = useMemo(() => dataUri, [dataUri]);

  const encode = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const uri = await readFileAsDataUrl(file);
      setDataUri(uri);
      toast("Image encoded as a Base64 data URI.");
    } catch (encodeError) {
      setError(
        encodeError instanceof Error ? encodeError.message : "Encoding failed.",
      );
    } finally {
      setBusy(false);
    }
  };

  const decode = () => {
    setBusy(true);
    setError("");
    try {
      const result = parseBase64(input);
      setDecoded(result);
      toast("Base64 decoded successfully.");
    } catch (decodeError) {
      setDecoded(null);
      setError(
        decodeError instanceof Error ? decodeError.message : "Decoding failed.",
      );
    } finally {
      setBusy(false);
    }
  };

  const copy = async (value: string, label: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast(`${label} copied to clipboard.`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast("Clipboard access was blocked. Select the text and copy manually.", "error");
    }
  };

  const reset = () => {
    setFile(null);
    setDataUri("");
    setInput("");
    setDecoded(null);
    setError("");
  };

  const decodedExtension = decoded ? extensionForMime(decoded.mime) : "bin";
  const decodedName = decoded
    ? `decoded-image.${decodedExtension}`
    : "decoded-file.bin";

  return (
    <Workbench>
      <Panel className="workspace-editor">
        <PanelHeader
          title={mode === "encode" ? "Encode an image" : "Decode Base64"}
          subtitle={
            mode === "encode"
              ? "Create a data URI you can paste directly into HTML or CSS."
              : "Turn a data URI or raw Base64 string back into a file."
          }
          action={
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset}>
              Reset
            </Button>
          }
        />
        <div className="mode-tabs" role="tablist" aria-label="Base64 mode">
          <Segmented
            value={mode}
            onChange={(next) => setMode(next)}
            options={[
              { value: "encode", label: "Encode" },
              { value: "decode", label: "Decode" },
            ]}
          />
        </div>

        {mode === "encode" ? (
          <>
            {!file ? (
              <FileDropzone
                onFiles={(files) => setFile(files[0] ?? null)}
                accept="image/*,.heic,.heif,.svg"
                title="Drop an image to encode"
                hint="PNG, JPG, WEBP, GIF, SVG, or HEIC · max 50 MB"
                actionLabel="Choose image"
              />
            ) : (
              <>
                <div className="base64-source">
                  <MediaStage checkerboard className="base64-preview">
                    {fileUrl ? <img src={fileUrl} alt={file.name} /> : <ImagePlus size={24} />}
                  </MediaStage>
                  <div className="base64-source-meta">
                    <strong>{file.name}</strong>
                    <span>{file.type || "Unknown type"}</span>
                    <span>{formatBytes(file.size)}</span>
                    <span>
                      Base64 is roughly {formatBytes(Math.ceil(file.size * 1.37))} at
                      this size.
                    </span>
                  </div>
                </div>
                {dataUri ? (
                  <div className="code-block">
                    <div className="code-block-head">
                      <span>data URI · {formatBytes(dataUri.length)} of text</span>
                      <div className="code-block-actions">
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={copied ? Check : Copy}
                          onClick={() => copy(dataUri, "Data URI")}
                        >
                          {copied ? "Copied" : "Copy"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Download}
                          onClick={() =>
                            downloadText(
                              dataUri,
                              `${fileBaseName(file.name)}-base64.txt`,
                            )
                          }
                        >
                          .txt
                        </Button>
                      </div>
                    </div>
                    <textarea
                      readOnly
                      value={dataUri}
                      rows={9}
                      className="code-area"
                      onFocus={(event) => event.currentTarget.select()}
                      aria-label="Base64 data URI"
                    />
                  </div>
                ) : (
                  <div className="base64-cta">
                    <Button
                      size="lg"
                      icon={Binary}
                      onClick={encode}
                      loading={busy}
                      fullWidth
                    >
                      {busy ? "Encoding…" : "Encode as Base64"}
                    </Button>
                    <p className="settings-footnote">
                      The encoded text is about 37% larger than the original file.
                    </p>
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <Field
              label="Base64 input"
              hint="Accepts a full data:image/... URI or a raw Base64 string."
            >
              <TextArea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                rows={10}
                placeholder="data:image/png;base64,iVBORw0KGgo…"
                className="code-area"
                spellCheck={false}
              />
            </Field>
            <div className="base64-actions">
              <Button
                size="lg"
                icon={Upload}
                onClick={decode}
                loading={busy}
                disabled={!input.trim()}
              >
                Decode to file
              </Button>
              {input && (
                <Button
                  variant="ghost"
                  size="lg"
                  icon={RotateCcw}
                  onClick={() => {
                    setInput("");
                    setDecoded(null);
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
            {error && <Alert tone="error">{error}</Alert>}
            {decoded && decodedUrl && (
              <OutputBlock
                title="Decoded file ready"
                filename={decodedName}
                size={decoded.blob.size}
                onDownload={() => downloadBlob(decoded.blob, decodedName)}
                onReset={() => {
                  setDecoded(null);
                  setInput("");
                }}
                preview={
                  decoded.mime.startsWith("image/") ? (
                    <MediaStage checkerboard>
                      <img src={decodedUrl} alt="Decoded preview" className="output-image" />
                    </MediaStage>
                  ) : (
                    <div className="binary-preview">
                      <Binary size={28} />
                      <strong>{decoded.mime}</strong>
                      <span>{formatBytes(decoded.blob.size)}</span>
                    </div>
                  )
                }
              />
            )}
            {!decoded && !error && input.trim() && (
              <p className="settings-footnote">
                Click “Decode to file” to verify and preview the result.
              </p>
            )}
          </>
        )}
      </Panel>
    </Workbench>
  );
}
