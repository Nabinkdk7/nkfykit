import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Command, Menu, Search, X } from "lucide-react";
import { Brand } from "./Brand";
import { SearchDialog } from "./SearchDialog";
import { categories } from "../data/tools";
import { cn } from "../lib/utils";

export function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  return (
    <>
      <header className={cn("site-header", scrolled && "is-scrolled")}>
        <div className="header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Primary navigation">
            <NavLink
              to="/tools"
              className={({ isActive }) => cn("nav-link", isActive && "is-active")}
            >
              All tools
            </NavLink>
            <NavLink to="/tools?category=image" className="nav-link">
              Images
            </NavLink>
            <NavLink to="/tools?category=document" className="nav-link">
              Documents
            </NavLink>
            <a href="/#direction" className="nav-link">
              Why NKfyKit
            </a>
          </nav>
          <div className="header-actions">
            <button
              type="button"
              className="header-search"
              onClick={() => setSearchOpen(true)}
              aria-label="Search tools"
            >
              <Search size={16} aria-hidden="true" />
              <span>Search tools</span>
              <kbd aria-hidden="true">
                <Command size={11} />
                K
              </kbd>
            </button>
            <Link to="/tools" className="button button-primary button-sm header-cta">
              Browse tools
            </Link>
            <button
              type="button"
              className="mobile-menu-button"
              onClick={() => setMobileOpen((value) => !value)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {mobileOpen && (
          <div className="mobile-drawer">
            <button
              type="button"
              className="mobile-search"
              onClick={() => {
                setMobileOpen(false);
                setSearchOpen(true);
              }}
            >
              <Search size={18} />
              Search 43 tools
              <span>⌘K</span>
            </button>
            <nav className="mobile-nav" aria-label="Mobile navigation">
              <Link to="/tools" className="mobile-nav-link">
                <span>All tools</span>
                <small>43</small>
              </Link>
              {categories.map((category) => (
                <Link
                  key={category.id}
                  to={`/tools?category=${category.id}`}
                  className="mobile-nav-link"
                >
                  <span>{category.name}</span>
                  <small>{category.shortName}</small>
                </Link>
              ))}
              <a href="/#direction" className="mobile-nav-link">
                <span>Why NKfyKit</span>
                <small>Private by design</small>
              </a>
            </nav>
            <div className="mobile-drawer-foot">
              <p>Fast, private tools for images and documents.</p>
              <Link to="/tools" className="button button-primary button-md button-full">
                Browse all tools
              </Link>
            </div>
          </div>
        )}
      </header>
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
