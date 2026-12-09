import { useId, useRef, useState, type DragEvent } from "react";
import { CloudUpload, FolderOpen, Plus } from "lucide-react";
import { cn } from "../lib/utils";
import { useToast } from "./Toast";

function matchesAccept(file: File, accept?: string) {
  if (!accept) return true;
  return accept.split(",").some((token) => {
    const trimmed = token.trim().toLowerCase();
    if (!trimmed) return false;
    if (trimmed.startsWith(".")) {
      return file.name.toLowerCase().endsWith(trimmed);
    }
    if (trimmed.endsWith("/*")) {
      const prefix = trimmed.replace("*", "");
      if (file.type.toLowerCase().startsWith(prefix)) return true;
      if (trimmed === "image/*" && !file.type) {
        return /\.(?:jpe?g|png|webp|avif|gif|bmp|svg|heic|heif)$/i.test(file.name);
      }
      return false;
    }
    return file.type.toLowerCase() === trimmed;
  });
}

export function FileDropzone({
  onFiles,
  accept,
  multiple = false,
  title = "Drop your file here",
  hint,
  compact = false,
  disabled = false,
  actionLabel = "Browse files",
  maxSizeMb = 150,
}: {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  title?: string;
  hint?: string;
  compact?: boolean;
  disabled?: boolean;
  actionLabel?: string;
  maxSizeMb?: number;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const toast = useToast();

  const handleFiles = (files: File[]) => {
    const valid: File[] = [];
    const rejected: string[] = [];
    const tooLarge: string[] = [];
    files.forEach((file) => {
      if (file.size > maxSizeMb * 1024 * 1024) {
        tooLarge.push(file.name);
        return;
      }
      if (!matchesAccept(file, accept)) {
        rejected.push(file.name);
        return;
      }
      valid.push(file);
    });
    if (tooLarge.length > 0) {
      toast(
        `${tooLarge[0]} is larger than ${maxSizeMb} MB. Try a smaller file.`,
        "error",
      );
    }
    if (rejected.length > 0) {
      toast("That file type isn't supported for this tool.", "error");
    }
    if (valid.length > 0) {
      onFiles(multiple ? valid : valid.slice(0, 1));
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (disabled) return;
    const files = Array.from(event.dataTransfer.files ?? []);
    if (files.length > 0) handleFiles(files);
  };

  return (
    <div
      className={cn(
        "dropzone",
        dragging && "is-dragging",
        compact && "is-compact",
        disabled && "is-disabled",
      )}
      onDragEnter={(event) => {
        event.preventDefault();
        if (disabled) return;
        dragDepth.current += 1;
        setDragging(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (disabled) return;
        event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(event) => {
        event.preventDefault();
        dragDepth.current -= 1;
        if (dragDepth.current <= 0) {
          dragDepth.current = 0;
          setDragging(false);
        }
      }}
      onDrop={handleDrop}
      onClick={(event) => {
        if (disabled) return;
        // A programmatic/native click on the input already opened the picker.
        // Do not invoke click() again when that click bubbles to the dropzone.
        if (event.target === inputRef.current) return;
        inputRef.current?.click();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (!disabled) inputRef.current?.click();
        }
      }}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={`${title}. ${actionLabel}`}
      aria-disabled={disabled}
    >
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        className="visually-hidden"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length > 0) handleFiles(files);
          event.target.value = "";
        }}
      />
      <span className="dropzone-icon">{compact ? <Plus size={18} /> : <CloudUpload size={24} />}</span>
      <div className="dropzone-copy">
        <strong>{title}</strong>
        {hint && <span>{hint}</span>}
      </div>
      <span className="dropzone-action">
        <FolderOpen size={15} aria-hidden="true" />
        {actionLabel}
      </span>
    </div>
  );
}
