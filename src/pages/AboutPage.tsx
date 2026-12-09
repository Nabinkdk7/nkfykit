import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Code2,
  Compass,
  Gauge,
  Heart,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { toolCount } from "../data/tools";
import { usePageMeta } from "../hooks/usePageMeta";

const principles = [
  {
    icon: Lock,
    title: "Privacy is not a setting",
    copy: "There is no upload step because there is no server in the processing path. Files are read from disk and written back as downloads.",
  },
  {
    icon: Compass,
    title: "One clear path",
    copy: "Every tool follows the same rhythm: add a file, adjust a few meaningful controls, download the result. No buried menus.",
  },
  {
    icon: Gauge,
    title: "Fast enough to stay in flow",
    copy: "Local processing means no queue and no round trip. Most jobs finish before you would have finished uploading.",
  },
  {
    icon: Heart,
    title: "Honest about limits",
    copy: "We describe what each tool actually does. No invented AI claims, no implied magic, no surprise quality loss.",
  },
];

export function AboutPage() {
  usePageMeta({
    title: "About NKfyKit — a calmer toolkit for everyday files",
    description:
      "Why NKfyKit exists: private, focused, browser-based image and document tools with one consistent interface and no account required.",
    path: "/about",
  });

  return (
    <div className="page about-page">
      <section className="page-hero">
        <div className="shell">
          <div className="breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>About</span>
          </div>
          <div className="page-hero-grid">
            <div>
              <span className="eyebrow">About NKfyKit</span>
              <h1>
                Built for the file
                <br />
                <em>already on your desk.</em>
              </h1>
            </div>
            <div className="page-hero-side">
              <p>
                Most file tools make you upload, wait, create an account, and
                accept a watermark. NKfyKit is the opposite: open a tab, finish
                the job, close the tab.
              </p>
              <div className="page-hero-tags">
                <span>{toolCount} tools</span>
                <span>Local-first</span>
                <span>Free to use</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell about-story">
          <div className="about-story-copy">
            <span className="eyebrow">The premise</span>
            <h2>A utility belt, not a design suite.</h2>
            <p>
              NKfyKit started from a simple observation: most people do not need
              another creative platform. They need a file to be smaller, a photo
              to be the right shape, a PDF to be merged, or metadata to be gone
              before it is shared.
            </p>
            <p>
              Those jobs are small but constant. They deserve a tool that opens
              instantly, explains itself, and respects the fact that the file is
              yours. That is the whole product direction.
            </p>
            <div className="about-check-row">
              <span><Check size={14} /> No account wall</span>
              <span><Check size={14} /> No upload queue</span>
              <span><Check size={14} /> No watermark</span>
            </div>
          </div>
          <div className="about-facts">
            <div>
              <strong>{toolCount}</strong>
              <span>focused tools</span>
            </div>
            <div>
              <strong>4</strong>
              <span>clear categories</span>
            </div>
            <div>
              <strong>0</strong>
              <span>files uploaded</span>
            </div>
            <div>
              <strong>1</strong>
              <span>consistent interface</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-muted">
        <div className="shell">
          <div className="section-heading">
            <div>
              <span className="eyebrow">How we build</span>
              <h2>Four principles</h2>
              <p>These are constraints, not marketing lines. They decide what we ship and what we leave out.</p>
            </div>
          </div>
          <div className="principles-grid">
            {principles.map((principle, index) => {
              const Icon = principle.icon;
              return (
                <div className="principle-card" key={principle.title}>
                  <div className="principle-top">
                    <span className="tool-icon"><Icon size={19} strokeWidth={1.7} /></span>
                    <span className="principle-number">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <h3>{principle.title}</h3>
                  <p>{principle.copy}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell about-build">
          <div>
            <span className="eyebrow">Under the hood</span>
            <h2>Modern browser APIs, used carefully.</h2>
            <p>
              Canvas for image work, PDF.js and pdf-lib for documents, and
              focused libraries for formats like DOCX and HEIC. The stack is
              deliberately boring so the results are predictable.
            </p>
            <div className="about-stack">
              <span><Code2 size={14} /> React + TypeScript</span>
              <span><Sparkles size={14} /> Canvas & Web APIs</span>
              <span><ShieldCheck size={14} /> No upload endpoints</span>
            </div>
          </div>
          <div className="about-build-cards">
            <div>
              <Users size={18} />
              <strong>For everyone</strong>
              <p>No technical knowledge required. Each tool explains its settings in plain language.</p>
            </div>
            <div>
              <Compass size={18} />
              <strong>For the in-between work</strong>
              <p>Social crops, passport photos, QR codes, favicons, and the small tasks that stall a project.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-muted" id="contact">
        <div className="shell">
          <div className="contact-panel">
            <div>
              <span className="eyebrow">Contact</span>
              <h2>Tell us what is missing.</h2>
              <p>
                A tool request, a bug, or a workflow that still takes too many
                steps — we read every note. Include the tool name and your
                browser if something is not working.
              </p>
            </div>
            <div className="contact-actions">
              <a href="mailto:hello@nkfykit.com" className="button button-primary button-lg">
                <Mail size={16} />
                hello@nkfykit.com
              </a>
              <Link to="/tools" className="button button-secondary button-lg">
                Browse the toolkit
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
