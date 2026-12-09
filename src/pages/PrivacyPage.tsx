import { Link } from "react-router-dom";
import {
  ArrowRight,
  Cookie,
  Download,
  Eye,
  FileX2,
  HardDrive,
  Lock,
  RotateCcw,
  ServerOff,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";

const facts = [
  {
    icon: ServerOff,
    title: "No uploads",
    copy: "Files are read directly from your device into browser memory. There is no file upload endpoint in any tool.",
  },
  {
    icon: HardDrive,
    title: "No file storage",
    copy: "We do not store, copy, or back up your files. When you close or refresh the tab, the working data is gone.",
  },
  {
    icon: Eye,
    title: "No account needed",
    copy: "There is no profile, no processing history, and no identity attached to the files you open.",
  },
  {
    icon: Cookie,
    title: "No tracking inside tools",
    copy: "Tools do not include advertising pixels or behavioral profiles. Basic hosting logs may exist at the edge.",
  },
];

export function PrivacyPage() {
  usePageMeta({
    title: "Privacy — your files stay on your device · NKfyKit",
    description:
      "NKfyKit processes images and documents locally in your browser. No uploads, no file storage, no account, and no tracking inside tools.",
    path: "/privacy",
  });

  return (
    <div className="page privacy-page">
      <section className="page-hero">
        <div className="shell">
          <div className="breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Privacy</span>
          </div>
          <div className="page-hero-grid">
            <div>
              <span className="eyebrow">Privacy note</span>
              <h1>
                Your files stay
                <br />
                <em>on your device.</em>
              </h1>
            </div>
            <div className="page-hero-side">
              <p>
                This is the short version: the tools run in your browser. We do
                not receive your files, and there is no account or cloud library
                behind the scenes.
              </p>
              <div className="page-hero-tags">
                <span><ShieldCheck size={14} /> Local processing</span>
                <span>No uploads</span>
                <span>No account</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <div className="privacy-grid">
            {facts.map((fact) => {
              const Icon = fact.icon;
              return (
                <div className="privacy-card" key={fact.title}>
                  <span className="tool-icon"><Icon size={19} strokeWidth={1.7} /></span>
                  <h3>{fact.title}</h3>
                  <p>{fact.copy}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-muted">
        <div className="shell privacy-body">
          <div className="privacy-copy">
            <span className="eyebrow">The details</span>
            <h2>How processing works</h2>
            <p>
              When you add a file, the browser reads it into memory and hands it
              to the tool running on this page. Images are drawn to a canvas;
              documents are parsed with client-side libraries. The result is
              created as a local Blob and downloaded directly.
            </p>
            <p>
              There is no server-side step. If you disconnect from the internet
              after the page has loaded, the tools continue to work. That is the
              practical test of local processing.
            </p>

            <h2>What leaves your device</h2>
            <p>
              Only ordinary web requests needed to load the site and its code.
              Your file contents, filenames, and generated results are not part
              of those requests. We do not operate a file-processing API.
            </p>

            <h2>Downloads and previews</h2>
            <p>
              Preview images and result files use temporary browser object URLs.
              They exist only for the current page session and are released when
              you reset the tool, replace the file, or close the tab.
            </p>

            <h2>Analytics and cookies</h2>
            <p>
              The tools do not require cookies to function, and we do not use
              advertising trackers inside the workspace. If aggregate, privacy-
              respecting analytics are ever added, they will not receive file
              data or tool inputs. Hosting providers may keep standard access
              logs such as IP address and requested URL for security and
              reliability.
            </p>

            <h2>Third-party libraries</h2>
            <p>
              Some formats rely on open-source browser libraries (for example
              PDF.js, pdf-lib, JSZip, and exifr). They run locally as part of the
              page bundle. They do not transmit your files on our behalf.
            </p>

            <h2>Your controls</h2>
            <div className="privacy-controls">
              <div>
                <RotateCcw size={16} />
                <span><strong>Reset</strong> clears the current file and result previews.</span>
              </div>
              <div>
                <Trash2 size={16} />
                <span><strong>Close the tab</strong> discards the in-memory working data.</span>
              </div>
              <div>
                <Download size={16} />
                <span><strong>Keep a copy</strong> of any result you need; nothing is saved for you.</span>
              </div>
              <div>
                <FileX2 size={16} />
                <span><strong>Strip metadata</strong> before sharing photos with the EXIF remover.</span>
              </div>
            </div>

            <div className="privacy-contact">
              <Lock size={18} />
              <div>
                <strong>Questions about privacy?</strong>
                <p>
                  Email <a href="mailto:hello@nkfykit.com">hello@nkfykit.com</a> and
                  include the tool name. We will answer plainly.
                </p>
              </div>
            </div>
          </div>

          <aside className="privacy-aside">
            <span className="eyebrow">Quick summary</span>
            <ul>
              <li><ShieldCheck size={15} /> Files processed locally</li>
              <li><ServerOff size={15} /> No upload endpoint</li>
              <li><HardDrive size={15} /> No cloud storage</li>
              <li><Eye size={15} /> No account history</li>
              <li><Cookie size={15} /> No ad trackers</li>
            </ul>
            <Link to="/tools" className="button button-primary button-md button-full">
              Open a tool
              <ArrowRight size={15} />
            </Link>
            <p>
              Last updated: December 2026. Material changes will be reflected on
              this page.
            </p>
          </aside>
        </div>
      </section>
    </div>
  );
}
