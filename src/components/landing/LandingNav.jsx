import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Menu, X as XIcon } from "lucide-react";
import LumiWordmark from "../LumiWordmark";

const LINKS = [
  { label: "Platform", href: "/#features" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Pricing", href: "/#pricing" },
];

export default function LandingNav() {
  const [open, setOpen] = useState(false);

  const startFree = () => {
    if (window.fbq) window.fbq("track", "Lead", { content_name: "nav_cta" });
  };

  return (
    <nav className="ll-landing-nav sticky top-0 z-50 border-b bg-white">
      <div className="ll-nav-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-5">
        <Link to="/" className="flex items-center shrink-0" aria-label="LumiLedger home">
          <LumiWordmark className="text-lg" />
        </Link>

        <div className="ll-nav-links hidden lg:flex items-center gap-6">
          {LINKS.map(item => (
            <a key={item.label} href={item.href} className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
              {item.label}
            </a>
          ))}
          <Link to="/pricing" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
            Plans &amp; FAQ
          </Link>
          <Link to="/for-accountants" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
            For accountants
          </Link>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link to="/login" className="hidden sm:inline-flex text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
            Sign in
          </Link>
          <Link to="/register" onClick={startFree} className="ll-nav-primary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold transition-colors">
            Start free <ChevronRight size={15} aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen(value => !value)}
            className="ll-nav-toggle lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="landing-mobile-navigation"
          >
            {open ? <XIcon size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>

      {open && (
        <div id="landing-mobile-navigation" className="ll-nav-mobile lg:hidden border-t border-slate-200 bg-white px-4 py-3">
          <div className="max-w-7xl mx-auto space-y-1">
            {LINKS.map(item => (
              <a key={item.label} href={item.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {item.label}
              </a>
            ))}
            <Link to="/pricing" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Plans &amp; FAQ
            </Link>
            <Link to="/for-accountants" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              For accountants
            </Link>
            <Link to="/login" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:hidden">
              Sign in
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
