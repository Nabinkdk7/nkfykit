import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileText,
  Gauge,
  Image,
  Layers,
  Lock,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Star,
  WandSparkles,
  Zap,
} from "lucide-react";
import { categories, popularTools, toolCount, toolsByCategory } from "../data/tools";
import { ToolCard, ToolListLink } from "../components/ToolCard";
import { usePageMeta, DEFAULT_DESCRIPTION, DEFAULT_TITLE } from "../hooks/usePageMeta";

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: { label: string; to: string };
}) {
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action && (
        <Link to={action.to} className="text-link">
          {action.label}
          <ArrowUpRight size={15} />
        </Link>
      )}
    </div>
  );
}

const uniqueIdeas = [
  {
    icon: Gauge,
    title: "Hit an exact file size",
    copy: "Set 100KB, 500KB, or 1MB and let the compressor find the best quality that fits.",
    to: "/tools/smart-file-size-compressor",
    tag: "Smart",
  },
  {
    icon: QrCode,
    title: "QR codes that stay crisp",
    copy: "Make link, text, and Wi-Fi codes with PNG and infinitely scalable SVG export.",
    to: "/tools/qr-code-generator",
    tag: "Utility",
  },
  {
    icon: Star,
    title: "A complete favicon set",
    copy: "One logo in, every icon out: ICO, Apple touch, Android, and a web manifest.",
    to: "/tools/favicon-generator",
    tag: "Developer",
  },
  {
    icon: ShieldCheck,
    title: "Share photos without GPS",
    copy: "See exactly what your camera embedded, then strip it with a clean re-encode.",
    to: "/tools/exif-metadata-remover",
    tag: "Privacy",
  },
  {
    icon: ScanLine,
    title: "Know before you compress",
    copy: "A practical quality score and format report before you commit to an export.",
    to: "/tools/image-quality-analyzer",
    tag: "Analysis",
  },
  {
    icon: WandSparkles,
    title: "Turn text into a document",
    copy: "Paste notes or import a .txt file and get a properly paginated PDF in seconds.",
    to: "/tools/txt-to-pdf",
    tag: "Documents",
  },
];

export function HomePage() {
  const jsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "NKfyKit",
      url: "https://nkfykit.com",
      description: DEFAULT_DESCRIPTION,
      potentialAction: {
        "@type": "SearchAction",
        target: "https://nkfykit.com/tools?q={search_term_string}",
        "query-input": "required name=search_term_string",
      },
    }),
    [],
  );
  usePageMeta({ title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, path: "/", jsonLd });

  return (
    <div className="page home-page">
      <section className="hero">
        <div className="shell hero-grid">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              <span className="status-dot" />
              {toolCount} tools · 100% in-browser
            </span>
            <h1>
              Every file.
              <br />
              <em>One quiet toolkit.</em>
            </h1>
            <p className="hero-lede">
              Convert, compress, crop, clean, and sign off on images and
              documents without an account, an upload queue, or a single pixel
              leaving your device.
            </p>
            <div className="hero-actions">
              <Link to="/tools" className="button button-primary button-lg">
                Explore all {toolCount} tools
                <ArrowRight size={17} />
              </Link>
              <a href="#popular" className="button button-secondary button-lg">
                See what's popular
              </a>
            </div>
            <div className="hero-checks">
              <span><Check size={14} /> No sign-up</span>
              <span><Check size={14} /> No watermarks</span>
              <span><Check size={14} /> No uploads</span>
            </div>
          </div>

          <div className="hero-stage" aria-hidden="true">
            <div className="hero-window">
              <div className="hero-window-bar">
                <span className="window-dots"><i /><i /><i /></span>
                <span className="hero-window-title">nkfykit / image-compressor</span>
                <span className="hero-window-badge">Local</span>
              </div>
              <div className="hero-window-body">
                <div className="hero-file-row">
                  <span className="hero-file-icon"><Image size={17} /></span>
                  <div>
                    <strong>coastline-raw.jpg</strong>
                    <span>6240 × 4160 · 14.8 MB</span>
                  </div>
                  <span className="hero-file-tag">JPG</span>
                </div>
                <div className="hero-preview">
                  <div className="hero-preview-sky" />
                  <div className="hero-preview-sun" />
                  <div className="hero-preview-ridge ridge-one" />
                  <div className="hero-preview-ridge ridge-two" />
                  <div className="hero-preview-ridge ridge-three" />
                  <span className="hero-preview-scale">Preview · 100%</span>
                </div>
                <div className="hero-control">
                  <div className="hero-control-head">
                    <span>Quality</span>
                    <strong>78%</strong>
                  </div>
                  <div className="hero-slider"><span style={{ width: "78%" }} /></div>
                  <div className="hero-control-foot">
                    <span>Smaller</span>
                    <span className="hero-saving">−84% size</span>
                    <span>Sharper</span>
                  </div>
                </div>
              </div>
              <div className="hero-window-foot">
                <span><Lock size={13} /> Processed on this device</span>
                <span className="hero-result-pill">
                  <Zap size={13} /> 2.4 MB result
                </span>
              </div>
            </div>

            <div className="hero-float float-a">
              <span className="float-icon"><FileText size={17} /></span>
              <div>
                <strong>PDF merged</strong>
                <span>6 files · 38 pages</span>
              </div>
              <span className="float-check"><Check size={13} /></span>
            </div>
            <div className="hero-float float-b">
              <span className="float-icon"><Sparkles size={17} /></span>
              <div>
                <strong>Quality score</strong>
                <span>Sharp · well exposed</span>
              </div>
              <strong className="float-score">86</strong>
            </div>
            <div className="hero-caption">
              <Layers size={14} />
              One interface. Every file type.
            </div>
          </div>
        </div>
      </section>

      <div className="trust-strip">
        <div className="shell trust-grid">
          <div><ShieldCheck size={17} /><span><strong>Private by default</strong>Files stay in your browser.</span></div>
          <div><Zap size={17} /><span><strong>Instant results</strong>No queue, no round trip.</span></div>
          <div><Sparkles size={17} /><span><strong>Genuinely useful</strong>{toolCount} focused tools, not filler.</span></div>
          <div><Lock size={17} /><span><strong>No account</strong>Open a tool and get to work.</span></div>
        </div>
      </div>

      <section className="section" id="popular">
        <div className="shell">
          <SectionHeading
            eyebrow="Most used"
            title="Popular Tools"
            description="The everyday jobs people reach for first — fast, focused, and ready without a sign-up."
            action={{ label: "All tools", to: "/tools" }}
          />
          <div className="tool-grid tool-grid-4">
            {popularTools.map((tool, index) => (
              <ToolCard key={tool.slug} tool={tool} index={index} />
            ))}
          </div>
        </div>
      </section>

      <section className="section section-muted" id="core">
        <div className="shell core-layout">
          <div className="core-intro">
            <span className="eyebrow">The foundation</span>
            <h2>Core Tools</h2>
            <p>
              A dependable base for the work you do every week. Each tool shares
              the same clear layout, quality controls, and honest local
              processing.
            </p>
            <div className="core-stats">
              <div><strong>{toolCount}</strong><span>tools live</span></div>
              <div><strong>4</strong><span>categories</span></div>
              <div><strong>0</strong><span>uploads</span></div>
            </div>
            <Link to="/tools" className="text-link">
              Browse the full directory
              <ArrowUpRight size={15} />
            </Link>
          </div>
          <div className="core-columns">
            {categories.map((category) => {
              const items = toolsByCategory(category.id);
              const Icon = category.icon;
              return (
                <div className="core-column" key={category.id}>
                  <div className="core-column-head">
                    <span className="core-column-icon"><Icon size={16} /></span>
                    <div>
                      <h3>{category.name}</h3>
                      <span>{items.length} tools</span>
                    </div>
                  </div>
                  <div className="core-column-list">
                    {items.slice(0, 5).map((tool) => (
                      <ToolListLink key={tool.slug} tool={tool} />
                    ))}
                  </div>
                  <Link to={`/tools?category=${category.id}`} className="core-column-link">
                    View all {category.shortName.toLowerCase()}
                    <ArrowRight size={14} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section" id="ideas">
        <div className="shell">
          <SectionHeading
            eyebrow="Beyond the basics"
            title="More Unique Ideas"
            description="Small, specific problems solved properly — the tools you don't know you need until the moment you do."
            action={{ label: "Try the smart tools", to: "/tools?category=smart" }}
          />
          <div className="ideas-grid">
            {uniqueIdeas.map((idea, index) => {
              const Icon = idea.icon;
              return (
                <Link to={idea.to} className="idea-card" key={idea.title}>
                  <div className="idea-card-top">
                    <span className="tool-icon"><Icon size={19} strokeWidth={1.7} /></span>
                    <span className="idea-number">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <span className="idea-tag">{idea.tag}</span>
                  <h3>{idea.title}</h3>
                  <p>{idea.copy}</p>
                  <span className="idea-link">
                    Open tool <ArrowUpRight size={14} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section" id="direction">
        <div className="shell">
          <div className="direction-panel">
            <div className="direction-head">
              <span className="eyebrow">Best product direction</span>
              <h2>
                A calm utility belt for
                <br />
                <em>the files in your way.</em>
              </h2>
              <p>
                NKfyKit is not trying to be a design suite. It is the reliable
                place you go when a file needs to be smaller, cleaner, the right
                size, or simply finished — and then you get on with your day.
              </p>
            </div>
            <div className="direction-principles">
              <div>
                <span className="direction-number">01</span>
                <h3>Local is the feature</h3>
                <p>Your files never touch a server. That changes the trust equation completely.</p>
              </div>
              <div>
                <span className="direction-number">02</span>
                <h3>One interface, learned once</h3>
                <p>Drop a file, adjust the few settings that matter, download the result.</p>
              </div>
              <div>
                <span className="direction-number">03</span>
                <h3>Honest about limits</h3>
                <p>No fake AI claims. We explain what each tool can and cannot do.</p>
              </div>
            </div>
            <div className="direction-foot">
              <span>Built for focus, not feature-count theater.</span>
              <Link to="/about" className="button button-light button-md">
                Read the principles
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-muted" id="categories">
        <div className="shell">
          <SectionHeading
            eyebrow="Pick a lane"
            title="Browse by category"
            description="Start broad, then narrow down. Every category is built around a real kind of work."
          />
          <div className="category-grid">
            {categories.map((category) => {
              const Icon = category.icon;
              const count = toolsByCategory(category.id).length;
              return (
                <Link
                  key={category.id}
                  to={`/tools?category=${category.id}`}
                  className="category-card"
                >
                  <div className="category-card-top">
                    <span className="category-icon"><Icon size={21} strokeWidth={1.6} /></span>
                    <span className="category-count">{count} tools</span>
                  </div>
                  <h3>{category.name}</h3>
                  <p>{category.description}</p>
                  <span className="category-link">
                    Explore category <ArrowUpRight size={15} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="home-cta">
            <div className="home-cta-copy">
              <span className="eyebrow">Ready when you are</span>
              <h2>Drop a file. Get a result.</h2>
              <p>
                No account, no upload, no watermark. Just a clean tool that does
                the one thing you need.
              </p>
            </div>
            <div className="home-cta-actions">
              <Link to="/tools" className="button button-primary button-lg">
                Browse all tools
                <ArrowRight size={17} />
              </Link>
              <Link to="/tools?category=document" className="button button-secondary button-lg">
                Start with documents
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
