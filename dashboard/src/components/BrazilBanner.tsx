export function BrazilBanner({ className = "" }: { className?: string }) {
  return (
    <div
      className={`pointer-events-none select-none w-full h-3 ${className}`}
      style={{
        backgroundImage:
          "repeating-linear-gradient(135deg, #009C3B 0 18px, #FFDF00 18px 36px, #002776 36px 54px, #FFFFFF 54px 72px)",
        backgroundSize: "72px 12px",
      }}
      aria-hidden
    />
  );
}
