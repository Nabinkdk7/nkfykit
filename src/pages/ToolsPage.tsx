import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, LayoutGrid, Search, SlidersHorizontal, X } from "lucide-react";
import {
  categories,
  categoryLabel,
  toolCount,
  tools,
  toolsByCategory,
  type Tool,
  type ToolCategoryId,
} from "../data/tools";
import { ToolCard } from "../components/ToolCard";
import { searchTools } from "../components/SearchDialog";
import { usePageMeta } from "../hooks/usePageMeta";

type SortMode = "popular" | "az" | "category";

type ToolsPageProps = {
  /**
   * When provided, the page is rendered as an internal view (no URL reads or
   * writes) and category changes are reported back to the caller instead.
   */
  controlledCategory?: ToolCategoryId | null;
  onCategoryChange?: (category: ToolCategoryId | null) => void;
};

export function ToolsPage({ controlledCategory, onCategoryChange }: ToolsPageProps = {}) {
  const [params, setParams] = useSearchParams();
  const isControlled = controlledCategory !== undefined;
  const categoryParam = isControlled ? controlledCategory : params.get("category");
  const activeCategory = categories.find((category) => category.id === categoryParam);
  const [query, setQuery] = useState(() => (isControlled ? "" : (params.get("q") ?? "")));
  const [sort, setSort] = useState<SortMode>("popular");

  const categoryTools: Tool[] = useMemo(() => {
    if (!activeCategory) return tools;
    return toolsByCategory(activeCategory.id as ToolCategoryId);
  }, [activeCategory]);

  const results = useMemo(() => {
    const searched = query.trim() ? searchTools(query) : categoryTools;
    const filtered = activeCategory
      ? searched.filter(
          (tool) => tool.category === activeCategory.id || tool.secondaryCategory === activeCategory.id,
        )
      : searched;
    if (sort === "az") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sort === "category") {
      return [...filtered].sort(
        (a, b) =>
          categoryLabel(a.category).localeCompare(categoryLabel(b.category)) ||
          a.name.localeCompare(b.name),
      );
    }
    return [...filtered].sort(
      (a, b) => Number(Boolean(b.popular)) - Number(Boolean(a.popular)),
    );
  }, [query, categoryTools, activeCategory, sort]);

  const title = activeCategory
    ? `${activeCategory.name} — ${toolCount} free browser tools`
    : `All Tools — ${toolCount} image & document tools`;
  usePageMeta({
    title: `${title} · NKfyKit`,
    description: activeCategory
      ? `${activeCategory.description} All ${activeCategory.name.toLowerCase()} run privately in your browser with no signup.`
      : "Browse every NKfyKit tool: image converters, compressors, resizers, PDF utilities, QR codes, favicons, and more. Free, private, and browser-based.",
    path: isControlled
      ? undefined
      : activeCategory
        ? `/tools?category=${activeCategory.id}`
        : "/tools",
  });

  const setCategory = (category?: ToolCategoryId) => {
    if (isControlled) {
      onCategoryChange?.(category ?? null);
      return;
    }
    const next = new URLSearchParams(params);
    if (category) next.set("category", category);
    else next.delete("category");
    setParams(next, { replace: true });
  };

  const resetFilters = () => {
    setQuery("");
    setSort("popular");
    if (isControlled) {
      onCategoryChange?.(null);
      return;
    }
    setParams({}, { replace: true });
  };

  return (
    <div className="page tools-page">
      <section className="page-hero">
        <div className="shell">
          <div className="breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Tools</span>
          </div>
          <div className="page-hero-grid">
            <div>
              <span className="eyebrow">Tool directory</span>
              <h1>
                All the tools.
                <br />
                <em>None of the uploads.</em>
              </h1>
            </div>
            <div className="page-hero-side">
              <p>
                {toolCount} focused tools for images, PDFs, documents, and the
                small web tasks in between. Everything runs in your browser, free
                and without an account.
              </p>
              <div className="page-hero-tags">
                <span><LayoutGrid size={14} /> {toolCount} tools</span>
                <span>4 categories</span>
                <span>0 uploads</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="directory">
        <div className="shell">
          <div className="directory-toolbar">
            <div className="directory-search">
              <Search size={17} aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name, format, or task…"
                aria-label="Search tools"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="directory-search-clear"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <div className="directory-sort">
              <SlidersHorizontal size={15} />
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortMode)}
                aria-label="Sort tools"
              >
                <option value="popular">Popular first</option>
                <option value="az">A–Z</option>
                <option value="category">By category</option>
              </select>
            </div>
          </div>

          <div className="category-tabs" role="navigation" aria-label="Tool categories">
            <button
              type="button"
              className={!activeCategory ? "category-tab is-active" : "category-tab"}
              onClick={() => setCategory(undefined)}
            >
              All tools
              <span>{toolCount}</span>
            </button>
            {categories.map((category) => {
              const Icon = category.icon;
              const count = toolsByCategory(category.id).length;
              return (
                <button
                  key={category.id}
                  type="button"
                  className={
                    activeCategory?.id === category.id
                      ? "category-tab is-active"
                      : "category-tab"
                  }
                  onClick={() => setCategory(category.id)}
                >
                  <Icon size={15} />
                  {category.shortName}
                  <span>{count}</span>
                </button>
              );
            })}
          </div>

          <div className="directory-meta">
            <div>
              <strong>
                {results.length} {results.length === 1 ? "tool" : "tools"}
              </strong>
              <span>
                {query.trim()
                  ? ` matching “${query.trim()}”`
                  : activeCategory
                    ? ` in ${activeCategory.name}`
                    : " across the full toolkit"}
              </span>
            </div>
            {(query || activeCategory) && (
              <button type="button" className="text-link" onClick={resetFilters}>
                Clear filters
                <X size={14} />
              </button>
            )}
          </div>

          <h2 className="visually-hidden">Tool results</h2>

          {results.length > 0 ? (
            <div className="tool-grid tool-grid-3 directory-grid">
              {results.map((tool, index) => (
                <ToolCard key={tool.slug} tool={tool} index={index} />
              ))}
            </div>
          ) : (
            <div className="directory-empty">
              <span className="directory-empty-icon"><Search size={24} /></span>
              <h2>No tools match that search</h2>
              <p>
                Try a format like “PDF”, “WEBP”, or “HEIC”, or browse the full
                toolkit instead.
              </p>
              <button type="button" className="button button-primary button-md" onClick={resetFilters}>
                Clear search
              </button>
            </div>
          )}

          {activeCategory && (
            <div className="directory-category-note">
              <span className="eyebrow">About this category</span>
              <div>
                <h2>{activeCategory.name}</h2>
                <p>{activeCategory.description}</p>
                {isControlled ? (
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => setCategory(undefined)}
                  >
                    See all {toolCount} tools
                    <ArrowUpRight size={15} />
                  </button>
                ) : (
                  <Link to="/tools" className="text-link">
                    See all {toolCount} tools
                    <ArrowUpRight size={15} />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
