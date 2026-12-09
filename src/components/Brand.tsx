import { Link } from "react-router-dom";
import { cn } from "../lib/utils";
import { useViewState } from "./ViewState";

export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="15" fill="currentColor" />
      <path
        d="M17.5 46V18h7.6l13.8 17.3V18h7.6v28h-7.6L25.1 28.6V46h-7.6Z"
        fill="#fff"
      />
      <circle cx="49.8" cy="14.8" r="3.7" fill="#fff" />
    </svg>
  );
}

export function Brand({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { clearView } = useViewState();
  return (
    <Link
      to="/"
      className={cn("brand", className)}
      aria-label="NKfyKit home"
      onClick={clearView}
    >
      <LogoMark size={30} className="brand-mark" />
      {!compact && (
        <span className="brand-word">
          NKfy<span>Kit</span>
        </span>
      )}
    </Link>
  );
}
