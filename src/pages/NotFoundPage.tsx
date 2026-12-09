import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { popularTools, toolCount } from "../data/tools";
import { ToolCard } from "../components/ToolCard";
import { usePageMeta } from "../hooks/usePageMeta";

export function NotFoundPage() {
  usePageMeta({
    title: "Page not found · NKfyKit",
    description: "That page does not exist. Browse the NKfyKit tool directory instead.",
    path: "/404",
  });

  return (
    <div className="page notfound-page">
      <section className="notfound-hero">
        <div className="shell">
          <span className="notfound-code">404</span>
          <h1>
            This file
            <br />
            <em>isn't here.</em>
          </h1>
          <p>
            The page may have moved, or the link may be incomplete. The toolkit
            is still where you left it.
          </p>
          <div className="notfound-actions">
            <Link to="/tools" className="button button-primary button-lg">
              <Search size={16} />
              Browse {toolCount} tools
            </Link>
            <Link to="/" className="button button-secondary button-lg">
              <ArrowLeft size={16} />
              Back home
            </Link>
          </div>
          <div className="notfound-tools">
            <span className="eyebrow">Popular right now</span>
            <div className="tool-grid tool-grid-4">
              {popularTools.slice(0, 4).map((tool) => (
                <ToolCard key={tool.slug} tool={tool} compact />
              ))}
            </div>
          </div>
          <Link to="/tools" className="text-link">
            See the full directory
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </div>
  );
}
