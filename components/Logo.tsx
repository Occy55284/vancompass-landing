import Image from "next/image";

// The full logo (calendar + words). It sits on a white tile so it stays readable in dark mode too.
export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`mx-auto mb-6 w-fit rounded-2xl bg-white p-4 ${className}`}>
      <Image src="/logo.png" alt="Holiday Planner" width={900} height={643} priority className="h-auto w-44" />
    </div>
  );
}

// Just the calendar picture, small, for the top bar.
export function LogoIcon({ size = 32 }: { size?: number }) {
  return (
    <span className="inline-flex rounded-lg bg-white p-1">
      <Image src="/logo-icon.png" alt="" width={size} height={size} aria-hidden />
    </span>
  );
}
