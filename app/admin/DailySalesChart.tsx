import type { DailyMetric } from "../lib/adminMetrics";

function smoothPath(points: Array<{ x: number; y: number }>): string {
  // Avoid introducing interpolated peaks between discrete, observed values.
  return points.map((point, index) => (index ? "L" : "M") + point.x + "," + point.y).join(" ");
}

export function DailySalesChart({ data, revenueLabel, ordersLabel, title, noData, index, select, lang = "en", tone }: {
  data: DailyMetric[]; revenueLabel: string; ordersLabel: string; title: string; noData: string;
  index?: number; select?: (index: number) => void; lang?: "en" | "nl"; tone?: string;
}) {
  if (!data.length) return <p role="status">{noData}</p>;
  const locale = lang === "nl" ? "nl-NL" : "en-GB";
  const dates = new Intl.DateTimeFormat(locale, { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
  const price = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const date = (item: DailyMetric) => dates.format(Date.parse(item.date + "T12:00Z"));
  const maxValue = data.reduce((n, d) => Math.max(n, d.revenue), 0);
  const maxCount = data.reduce((n, d) => Math.max(n, d.orders), 0);
  const x = (n: number) => data.length === 1 ? 500 : 15 + n * 970 / (data.length - 1);
  const value = data.map((item, i) => ({ x: x(i), y: 190 - 168 * item.revenue / (maxValue || 1) }));
  const counts = data.map((item, i) => ({ x: x(i), y: 190 - 168 * item.orders / (maxCount || 1) }));
  const line = smoothPath(value);
  const selected = index ?? data.length - 1;
  return <figure aria-label={title} className={tone}>
    <figcaption>
      <span>{revenueLabel} · {price.format(maxValue)}</span>
      <span>{ordersLabel} · {maxCount}</span>
    </figcaption>
    <div className="overflow-x-auto">
      <svg viewBox="0 0 1000 205" preserveAspectRatio="none" role="img" aria-label={title} width="100%" height="205"
        onClick={event => {
          const box = event.currentTarget.getBoundingClientRect();
          const fraction = ((event.clientX - box.left) * 1000 / box.width - 15) / 970;
          select?.(Math.round(Math.max(0, Math.min(1, fraction)) * (data.length - 1)));
        }}>
        {[22, 64, 106, 148, 190].map(y => <line key={y} x1={15} x2={985} y1={y} y2={y} stroke="var(--shah-line)" strokeDasharray={y === 190 ? undefined : "4 6"}/>)}
        <path d={line + " L985,190 L15,190 Z"} fill="var(--shah-gold)" opacity={data.length > 1 ? ".09" : "0"}/>
        <path d={smoothPath(counts)} fill="none" stroke="var(--shah-muted)" vectorEffect="non-scaling-stroke" strokeWidth="1.6" strokeDasharray="5 5"/>
        <path d={line} fill="none" stroke="var(--shah-gold)" vectorEffect="non-scaling-stroke" strokeWidth="2.5" strokeLinejoin="round"/>
        <line x1={x(selected)} x2={x(selected)} y1="8" y2="200" stroke="var(--shah-ink)" vectorEffect="non-scaling-stroke"/>
        {data.map((d, i) => <g key={d.date}>
          <title>{[date(d), price.format(d.revenue), d.orders + " " + ordersLabel].join(" · ")}</title>
          <circle cx={x(i)} cy={counts[i].y} r={i === selected ? 9 : 2} fill="var(--shah-muted)" />
          <circle cx={x(i)} cy={value[i].y} r={i === selected ? 6 : 3} fill="var(--shah-gold)" stroke="var(--shah-surface)" />
        </g>)}
      </svg>
    </div>
    <footer><span>{date(data[0])}</span><span>{date(data[data.length - 1])}</span></footer>
  </figure>;
}
