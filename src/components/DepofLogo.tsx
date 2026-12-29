export function DepofLogo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-baseline font-mono font-bold tracking-tight ${className}`}
      aria-label="depof AI"
    >
      <span className="text-primary">d</span>
      <span>epof</span>
      <span className="ml-1.5 rounded-md bg-primary/15 px-1.5 py-0.5 text-[0.6em] font-semibold text-primary">
        AI
      </span>
    </span>
  );
}
