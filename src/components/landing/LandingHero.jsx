import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";

const EXAMPLE_INVOICES = [
  { id: "INV-2026-0042", client: "Araba Mensah & Co", amount: "₵12,400", status: "Paid" },
  { id: "INV-2026-0007", client: "Chinonso Foods Ltd", amount: "₦485,000", status: "Paid" },
  { id: "INV-2026-0091", client: "Cape Town Creatives", amount: "R32,500", status: "Sent" },
];

function InvoiceActivityPreview() {
  return (
    <div className="ll-hero-preview" aria-label="Illustrative invoice activity preview">
      <div className="ll-hero-preview-heading">
        <div>
          <p className="ll-hero-preview-kicker">Example workspace</p>
          <h2>Recent invoices</h2>
        </div>
        <span className="ll-hero-preview-count">3 invoices</span>
      </div>

      <div className="ll-hero-preview-list">
        {EXAMPLE_INVOICES.map(invoice => (
          <div className="ll-hero-invoice-row" key={invoice.id}>
            <div className="ll-hero-invoice-client">
              <span className="ll-hero-invoice-number">{invoice.id}</span>
              <span className="ll-hero-invoice-name">{invoice.client}</span>
            </div>
            <div className="ll-hero-invoice-amount">
              <span>{invoice.amount}</span>
              <span className={`ll-invoice-status ll-invoice-status--${invoice.status.toLowerCase()}`}>
                {invoice.status}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="ll-hero-preview-footer">
        <Check size={15} aria-hidden="true" />
        <span>Invoices, payments and balances in one place</span>
      </div>
    </div>
  );
}

export default function LandingHero() {
  return (
    <section className="ll-landing-hero">
      <div className="ll-hero-layout max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="ll-hero-copy">
          <p className="ll-hero-eyebrow">Business finances, clearly</p>
          <h1>Know what’s owed. Know where you stand.</h1>
          <p className="ll-hero-description">
            Create invoices, follow customer payments, manage expenses and understand your numbers from one workspace.
          </p>

          <div className="ll-hero-actions">
            <Link
              to="/register"
              onClick={() => window.fbq && window.fbq("track", "Lead", { content_name: "hero_cta" })}
              className="ll-hero-primary"
            >
              Start your free trial <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <a href="#how-it-works" className="ll-hero-secondary">
              See how it works
            </a>
          </div>

          <div className="ll-hero-reassurance">
            <span>7-day free trial</span>
            <span aria-hidden="true">·</span>
            <span>No credit card required</span>
            <span aria-hidden="true">·</span>
            <span>Cancel anytime</span>
          </div>
        </div>

        <InvoiceActivityPreview />
      </div>
    </section>
  );
}
