export default function LumiWordmark({ className = "" }) {
  return (
    <span className={`ll-wordmark ${className}`.trim()}>
      Lumi<span>Ledger</span>
    </span>
  );
}
