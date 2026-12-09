import { Link } from "react-router-dom";
import { ArrowUpRight, Lock, ShieldCheck } from "lucide-react";
import { Brand } from "./Brand";
import { categories, popularTools, tools } from "../data/tools";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Brand />
          <p>
            A focused toolkit for images, documents, and the everyday files in
            between. Fast, private, and free to use.
          </p>
          <div className="footer-note">
            <ShieldCheck size={15} />
            Your files never leave your device.
          </div>
        </div>
        <div className="footer-links">
          <div>
            <h3>Popular</h3>
            {popularTools.slice(0, 5).map((tool) => (
              <Link key={tool.slug} to={`/tools/${tool.slug}`}>
                {tool.name}
              </Link>
            ))}
          </div>
          <div>
            <h3>Categories</h3>
            {categories.map((category) => (
              <Link key={category.id} to={`/tools?category=${category.id}`}>
                {category.shortName}
              </Link>
            ))}
            <Link to="/tools">All tools</Link>
          </div>
          <div>
            <h3>Company</h3>
            <Link to="/about">About</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/about#contact">Contact</Link>
            <Link to="/tools">Tool directory</Link>
          </div>
        </div>
      </div>
      <div className="footer-cta">
        <div>
          <span className="eyebrow">No account. No upload queue.</span>
          <h2>Get the file. Get on with your day.</h2>
        </div>
        <Link to="/tools" className="button button-light button-lg">
          Open the toolkit
          <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="footer-bottom">
        <span>© {year} NKfyKit. All rights reserved.</span>
        <span className="footer-status">
          <Lock size={13} />
          Local-first processing
        </span>
        <span>{tools.length} tools · Built for the open web</span>
      </div>
    </footer>
  );
}
