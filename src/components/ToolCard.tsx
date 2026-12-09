import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import type { Tool } from "../data/tools";
import { categoryLabel } from "../data/tools";
import { cn } from "../lib/utils";

export function ToolCard({
  tool,
  index,
  compact = false,
  className,
}: {
  tool: Tool;
  index?: number;
  compact?: boolean;
  className?: string;
}) {
  const Icon = tool.icon;
  return (
    <Link
      to={`/tools/${tool.slug}`}
      className={cn("tool-card", compact && "is-compact", className)}
    >
      <div className="tool-card-top">
        <span className="tool-icon">
          <Icon size={compact ? 18 : 20} strokeWidth={1.7} aria-hidden="true" />
        </span>
        <span className="tool-card-arrow">
          <ArrowUpRight size={16} aria-hidden="true" />
        </span>
      </div>
      <div className="tool-card-copy">
        <span className="tool-card-category">
          {typeof index === "number" && (
            <span className="tool-card-number">
              {String(index + 1).padStart(2, "0")}
            </span>
          )}
          {categoryLabel(tool.category)}
        </span>
        <h3>{tool.name}</h3>
        {!compact && <p>{tool.tagline}</p>}
      </div>
    </Link>
  );
}

export function ToolListLink({ tool }: { tool: Tool }) {
  const Icon = tool.icon;
  return (
    <Link to={`/tools/${tool.slug}`} className="tool-list-link">
      <span className="tool-list-icon">
        <Icon size={17} strokeWidth={1.7} />
      </span>
      <span className="tool-list-copy">
        <strong>{tool.name}</strong>
        <span>{tool.tagline}</span>
      </span>
      <ArrowUpRight size={15} className="tool-list-arrow" />
    </Link>
  );
}
