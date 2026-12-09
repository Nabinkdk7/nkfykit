import type { ReactNode } from "react";
import {
  ArrowUpRight,
  Check,
  Download,
  FileText,
  Image as ImageIcon,
  RotateCcw,
  X,
} from "lucide-react";
import { cn, formatBytes } from "../lib/utils";
import { useToast } from "./Toast";
import { Button } from "./ui";

export function Panel({
  children,
  className,
  muted,
}: {
  children: ReactNode;
  className?: string;
  muted?: boolean;
}) {
  return (
    <section className={cn("panel", muted && "panel-muted", className)}>{children}</section>
  );
}

export function PanelHeader({
  title,
  subtitle,
  action,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="panel-header">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2 className="panel-title">{title}</h2>
        {subtitle && <p className="panel-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="panel-header-action">{action}</div>}
    </div>
  );
}

export function Workbench({ children }: { children: ReactNode }) {
  return <div className="workbench">{children}</div>;
}

export function MediaStage({
  children,
  className,
  checkerboard = false,
  label,
}: {
  children: ReactNode;
  className?: string;
  checkerboard?: boolean;
  label?: string;
}) {
  return (
    <div
      className={cn("media-stage", checkerboard && "checkerboard", className)}
      aria-label={label}
    >
      {children}
    </div>
  );
}

export function FileRow({
  name,
  size,
  meta,
  onRemove,
  index,
  selected,
  onClick,
  icon,
}: {
  name: string;
  size?: number;
  meta?: string;
  onRemove?: () => void;
  index?: number;
  selected?: boolean;
  onClick?: () => void;
  icon?: "image" | "pdf" | "file";
}) {
  const Icon = icon === "pdf" ? FileText : icon === "file" ? FileText : ImageIcon;
  const extension = name.split(".").pop()?.slice(0, 4).toUpperCase();
  return (
    <div
      className={cn("file-row", selected && "is-selected", onClick && "is-clickable")}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(event) => {
        if (onClick && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onClick();
        }
      }}
    >
      {typeof index === "number" && <span className="file-index">{index + 1}</span>}
      <span className="file-type-icon">
        <Icon size={16} />
        {extension && <span>{extension}</span>}
      </span>
      <span className="file-copy">
        <strong title={name}>{name}</strong>
        <span>
          {typeof size === "number" ? formatBytes(size) : ""}
          {meta ? `${typeof size === "number" ? " · " : ""}${meta}` : ""}
        </span>
      </span>
      {onRemove && (
        <button
          type="button"
          className="file-remove"
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          aria-label={`Remove ${name}`}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export function OutputBlock({
  title = "Ready to download",
  filename,
  size,
  preview,
  onDownload,
  onReset,
  children,
  note,
  beforeSize,
}: {
  title?: string;
  filename: string;
  size?: number;
  preview?: ReactNode;
  onDownload: () => void;
  onReset?: () => void;
  children?: ReactNode;
  note?: string;
  beforeSize?: number;
}) {
  const toast = useToast();
  const reduction =
    typeof size === "number" && beforeSize && beforeSize > 0
      ? Math.round((1 - size / beforeSize) * 100)
      : null;
  return (
    <Panel className="output-panel">
      <div className="output-head">
        <div className="output-status">
          <span className="output-check">
            <Check size={14} />
          </span>
          <div>
            <h2>{title}</h2>
            <p>
              {filename}
              {typeof size === "number" ? ` · ${formatBytes(size)}` : ""}
              {reduction !== null && reduction > 0 ? (
                <span className="savings"> · {reduction}% smaller</span>
              ) : null}
            </p>
          </div>
        </div>
        <div className="output-actions">
          {onReset && (
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={onReset}>
              Reset
            </Button>
          )}
          <Button
            size="sm"
            icon={Download}
            onClick={() => {
              onDownload();
              toast("Download started.");
            }}
          >
            Download
          </Button>
        </div>
      </div>
      {preview && <div className="output-preview">{preview}</div>}
      {children}
      {note && <p className="output-note">{note}</p>}
    </Panel>
  );
}

export function ResultGallery({
  items,
  onDownload,
  onDownloadAll,
  onReset,
  className,
}: {
  items: Array<{
    name: string;
    size: number;
    url: string;
    blob: Blob;
    meta?: string;
    preview?: ReactNode;
  }>;
  onDownload: (item: (typeof items)[number]) => void;
  onDownloadAll?: () => void;
  onReset?: () => void;
  className?: string;
}) {
  const toast = useToast();
  return (
    <Panel className={cn("result-gallery-panel", className)}>
      <div className="output-head">
        <div className="output-status">
          <span className="output-check">
            <Check size={14} />
          </span>
          <div>
            <h2>{items.length} file{items.length === 1 ? "" : "s"} ready</h2>
            <p>Preview, download individually, or grab everything at once.</p>
          </div>
        </div>
        <div className="output-actions">
          {onReset && (
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={onReset}>
              Reset
            </Button>
          )}
          {onDownloadAll && items.length > 1 && (
            <Button
              size="sm"
              icon={Download}
              onClick={() => {
                onDownloadAll();
                toast("Preparing ZIP download…");
              }}
            >
              Download all
            </Button>
          )}
        </div>
      </div>
      <div className="result-grid">
        {items.map((item, index) => (
          <div className="result-tile" key={`${item.name}-${index}`}>
            <div className="result-thumb">
              {item.preview ?? (
                <img src={item.url} alt={item.name} loading="lazy" />
              )}
            </div>
            <div className="result-tile-copy">
              <strong title={item.name}>{item.name}</strong>
              <span>
                {formatBytes(item.size)}
                {item.meta ? ` · ${item.meta}` : ""}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onDownload(item);
                toast("Download started.");
              }}
              className="result-download"
              aria-label={`Download ${item.name}`}
            >
              <Download size={15} />
            </button>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function ComparePanel({
  before,
  after,
  beforeLabel = "Original",
  afterLabel = "Result",
  beforeMeta,
  afterMeta,
}: {
  before: string;
  after: string;
  beforeLabel?: string;
  afterLabel?: string;
  beforeMeta?: string;
  afterMeta?: string;
}) {
  return (
    <div className="compare-grid">
      <figure className="compare-figure">
        <div className="compare-image checkerboard">
          <img src={before} alt={beforeLabel} />
        </div>
        <figcaption>
          <span>{beforeLabel}</span>
          {beforeMeta && <span>{beforeMeta}</span>}
        </figcaption>
      </figure>
      <div className="compare-arrow">
        <ArrowUpRight size={16} />
      </div>
      <figure className="compare-figure">
        <div className="compare-image checkerboard">
          <img src={after} alt={afterLabel} />
        </div>
        <figcaption>
          <span>{afterLabel}</span>
          {afterMeta && <span>{afterMeta}</span>}
        </figcaption>
      </figure>
    </div>
  );
}
