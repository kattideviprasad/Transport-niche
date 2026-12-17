/**
 * Section marker shaped like an Indian national-highway milestone: white stone,
 * yellow cap, place code on the cap and the number below. "HYD 01" reads as a
 * stone one kilometre out of Hyderabad.
 */
export default function Milestone({ n, code = "HYD", className = "" }: { n: string; code?: string; className?: string }) {
  return (
    <span className={`milestone ${className}`} role="img" aria-label={`Section ${Number(n)}`}>
      <span className="milestone-cap" aria-hidden="true">{code}</span>
      <span className="milestone-n" aria-hidden="true">{n}</span>
    </span>
  );
}
