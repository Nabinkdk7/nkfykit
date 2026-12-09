import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Search, X } from "lucide-react";
import { categories, popularTools, tools, type Tool } from "../data/tools";
import { cn } from "../lib/utils";

export function scoreTool(tool: Tool, query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return 0;
  const name = tool.name.toLowerCase();
  const haystack = [
    tool.name,
    tool.tagline,
    tool.description,
    tool.keywords.join(" "),
    categories.find((category) => category.id === tool.category)?.name ?? "",
  ]
    .join(" ")
    .toLowerCase();
  let score = 0;
  if (name === normalized) score += 100;
  if (name.startsWith(normalized)) score += 60;
  if (name.includes(normalized)) score += 40;
  if (tool.keywords.some((keyword) => keyword.includes(normalized))) score += 30;
  if (haystack.includes(normalized)) score += 10;
  const parts = normalized.split(/\s+/).filter(Boolean);
  if (parts.length > 1 && parts.every((part) => haystack.includes(part))) score += 15;
  return score;
}

export function searchTools(query: string) {
  return tools
    .map((tool) => ({ tool, score: scoreTool(tool, query) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.tool);
}

export function SearchDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => {
    if (!query.trim()) return popularTools.slice(0, 6);
    return searchTools(query).slice(0, 8);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const go = (tool: Tool) => {
    navigate(`/tools/${tool.slug}`);
    onClose();
    setQuery("");
  };

  return (
    <div
      className="search-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="search-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Search NKfyKit tools"
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((index) => (index + 1) % Math.max(1, results.length));
          }
          if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex(
              (index) => (index - 1 + Math.max(1, results.length)) % Math.max(1, results.length),
            );
          }
          if (event.key === "Enter" && results[activeIndex]) {
            event.preventDefault();
            go(results[activeIndex]);
          }
        }}
      >
        <div className="search-dialog-input">
          <Search size={19} aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search 43 tools…"
            aria-label="Search tools"
          />
          <button
            type="button"
            className="search-close"
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={16} />
          </button>
        </div>
        <div className="search-dialog-body">
          <span className="search-section-label">
            {query.trim() ? `${results.length} result${results.length === 1 ? "" : "s"}` : "Popular tools"}
          </span>
          {results.length > 0 ? (
            <ul className="search-results">
              {results.map((tool, index) => {
                const Icon = tool.icon;
                return (
                  <li key={tool.slug}>
                    <button
                      type="button"
                      className={cn("search-result", index === activeIndex && "is-active")}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => go(tool)}
                    >
                      <span className="search-result-icon">
                        <Icon size={17} />
                      </span>
                      <span className="search-result-copy">
                        <strong>{tool.name}</strong>
                        <span>{tool.tagline}</span>
                      </span>
                      <ArrowRight size={15} className="search-result-arrow" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="search-empty">
              <Search size={20} />
              <p>No tools found for “{query}”.</p>
              <span>Try “compress”, “pdf”, “resize”, or “background”.</span>
            </div>
          )}
        </div>
        <div className="search-dialog-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> to navigate</span>
          <span><kbd>↵</kbd> to open</span>
          <span><kbd>esc</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}
