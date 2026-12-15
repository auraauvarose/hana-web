import { useCountUp } from "../lib/hooks";
import { fmt } from "../lib/api";
import { useI18n } from "../lib/i18n";

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M5 19 19 5M9 5h10v10" />
    </svg>
  );
}

export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\{[^}]+\})/g).map((part, index) =>
        part.startsWith("{") && part.endsWith("}") ? <code key={index}>{part.slice(1, -1)}</code> : part,
      )}
    </>
  );
}

export function TickerNumber({ value }: { value: number | null | undefined }) {
  const shown = useCountUp(value);
  const { lang } = useI18n();
  return <>{value === null || value === undefined ? "—" : fmt.number(shown ?? 0, lang)}</>;
}

export function SectionHead({
  no,
  label,
  title,
  deck,
}: {
  no: string;
  label: string;
  title: string;
  deck: string;
}) {
  return (
    <header className="section-head" data-reveal>
      <span className="section-no">{no}</span>
      <div className="section-title">
        <p className="kicker">{label}</p>
        <h2>{title}</h2>
      </div>
      <p className="section-deck">{deck}</p>
    </header>
  );
}

export function Rule({ className = "" }: { className?: string }) {
  return <span className={`rule-line ${className}`} aria-hidden="true" />;
}
