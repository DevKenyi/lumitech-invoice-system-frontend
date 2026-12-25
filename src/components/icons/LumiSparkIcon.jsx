// LumiLedger's own mark for the "Ask Lumi" assistant: a speech bubble (it's a chat)
// with three small spark rays above it (it's Lumi) — replaces the generic lucide
// Sparkles icon so Ask Lumi doesn't read as a templated AI-chatbot widget.
export default function LumiSparkIcon({ size = 16, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M8.6 2.6l.6 2.1" />
      <path d="M12 1.8v2.6" />
      <path d="M15.4 2.6l-.6 2.1" />
      <path d="M4 10.5a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6 6 6 0 0 1-6 6h-5l-3.2 2.4a.6.6 0 0 1-.96-.48V16.3A6 6 0 0 1 4 10.5z" />
      <circle cx="9.5" cy="10.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="10.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="10.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}
