import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileCheck2,
  Lock,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  categories,
  categoryLabel,
  getTool,
  relatedTools,
  toolCount,
} from "../data/tools";
import { toolComponents } from "../tools/registry";
import { ToolCard } from "../components/ToolCard";
import { usePageMeta } from "../hooks/usePageMeta";
import { NotFoundPage } from "./NotFoundPage";

const STEPS = [
  {
    icon: Upload,
    title: "Add your file",
    copy: "Drag it into the drop zone or browse from your device. Files are validated before anything runs.",
  },
  {
    icon: Sparkles,
    title: "Choose your settings",
    copy: "Only the controls that matter are shown. Every change previews instantly where possible.",
  },
  {
    icon: FileCheck2,
    title: "Download the result",
    copy: "Save the finished file, reset, or process another. Nothing is stored anywhere but your device.",
  },
];

export function ToolPage() {
  const { slug } = useParams();
  const tool = getTool(slug ?? "");
  const category = tool
    ? categories.find((item) => item.id === tool.category)
    : undefined;
  const related = tool ? relatedTools(tool, 3) : [];
  const Component = tool ? toolComponents[tool.component] : null;

  const jsonLd = useMemo(
    () =>
      tool
        ? {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: `${tool.name} — NKfyKit`,
            applicationCategory: "MultimediaApplication",
            operatingSystem: "Any modern browser",
            url: `https://nkfykit.com/tools/${tool.slug}`,
            description: tool.description,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            featureList: tool.keywords,
            isAccessibleForFree: true,
            publisher: { "@type": "Organization", name: "NKfyKit" },
          }
        : undefined,
    [tool],
  );

  usePageMeta({
    title: tool ? `${tool.name} — Free Online Tool · NKfyKit` : "Tool not found · NKfyKit",
    description: tool
      ? `${tool.tagline} ${tool.description} Free, private, and processed entirely in your browser.`
      : undefined,
    path: tool ? `/tools/${tool.slug}` : "/tools",
    jsonLd,
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [slug]);

  if (!tool || !Component) {
    return <NotFoundPage />;
  }

  const Icon = tool.icon;

  return (
    <div className="page tool-page">
      <section className="tool-hero">
        <div className="shell">
          <div className="breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/tools">Tools</Link>
            <span>/</span>
            <Link to={`/tools?category=${tool.category}`}>{categoryLabel(tool.category)}</Link>
            <span>/</span>
            <span>{tool.name}</span>
          </div>
          <div className="tool-hero-main">
            <span className="tool-hero-icon">
              <Icon size={26} strokeWidth={1.6} />
            </span>
            <div className="tool-hero-copy">
              <span className="eyebrow">
                {categoryLabel(tool.category)} · Free online tool
              </span>
              <h1>{tool.name}</h1>
              <p>{tool.description}</p>
            </div>
            <div className="tool-hero-aside">
              <span><ShieldCheck size={15} /> 100% local</span>
              <span><Lock size={15} /> No upload</span>
              <span><Check size={15} /> No sign-up</span>
            </div>
          </div>
          {tool.note && <div className="tool-note">{tool.note}</div>}
        </div>
      </section>

      <section className="tool-workspace-section">
        <div className="shell">
          <Component key={tool.slug} tool={tool} />
        </div>
      </section>

      <section className="tool-info">
        <div className="shell">
          <div className="tool-info-grid">
            <div className="tool-info-copy">
              <span className="eyebrow">How it works</span>
              <h2>Three steps, no detours.</h2>
              <div className="steps-list">
                {STEPS.map((step, index) => {
                  const StepIcon = step.icon;
                  return (
                    <div className="step-item" key={step.title}>
                      <span className="step-number">{String(index + 1).padStart(2, "0")}</span>
                      <span className="step-icon"><StepIcon size={17} /></span>
                      <div>
                        <h3>{step.title}</h3>
                        <p>{step.copy}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <aside className="tool-privacy-card">
              <span className="privacy-icon"><ShieldCheck size={22} /></span>
              <span className="eyebrow">Privacy by design</span>
              <h3>Your file never leaves this tab.</h3>
              <p>
                {tool.name} runs entirely in your browser using local processing.
                There is no upload endpoint, no retention window, and no account
                history to clear.
              </p>
              <ul>
                <li><Check size={14} /> Files processed on-device</li>
                <li><Check size={14} /> No trackers inside tools</li>
                <li><Check size={14} /> Reset clears previews & results</li>
              </ul>
              <Link to="/privacy" className="text-link">
                Read the privacy note
                <ArrowRight size={14} />
              </Link>
            </aside>
          </div>
        </div>
      </section>

      <section className="related-section">
        <div className="shell">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Keep going</span>
              <h2>Related tools</h2>
              <p>Useful next steps from the same part of the toolkit.</p>
            </div>
            <Link to="/tools" className="text-link">
              All {toolCount} tools
              <ArrowRight size={15} />
            </Link>
          </div>
          <div className="tool-grid tool-grid-3">
            {related.map((item) => (
              <ToolCard key={item.slug} tool={item} />
            ))}
          </div>
          <div className="back-row">
            <Link to="/tools" className="text-link">
              <ArrowLeft size={15} />
              Back to the tool directory
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
