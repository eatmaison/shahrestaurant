type ShopLocation = "amsterdam" | "utrecht";

// Original line drawings. They identify the city, not an exact storefront or address.
function Windows({ x, y, columns, rows, dx = 9, dy = 10, width = 3, height = 5 }:
  { x: number; y: number; columns: number; rows: number; dx?: number; dy?: number; width?: number; height?: number }) {
  const windows = ["", ""];
  for (let n = 0; n < columns * rows; n++) {
    windows[n % 5 === 0 ? 1 : 0] += `M${x + (n % columns) * dx} ${y + Math.floor(n / columns) * dy}h${width}v${height}h-${width}z`;
  }
  return <g strokeWidth=".9"><path d={windows[0]} /><path d={windows[1]} fill="currentColor" fillOpacity=".32" /></g>;
}

function Gable({ x, y, step }: { x: number; y: number; step?: boolean }) {
  return <g transform={`translate(${x} ${y})`}>
    <path className="paper" d={`M0 ${145 - y} V0 ${step ? "h4v-5h4v-5h4v-5h6v5h4v5h4v5h4" : "L15 -17 30 0"} V${145 - y}Z`} />
    <path d="M0 2h30M0 17h30M0 33h30M13 -8h4v6h-4z" />
    <Windows x={4} y={6} columns={3} rows={2} dx={9} dy={16} width={4} height={7} />
  </g>;
}

function Amsterdam() {
  return <>
    <g opacity=".65">
      <path d="M69 144v-27h21v-12h15v9h14v-9h11v7h12v-11h7v4h24v5h9V94h8v50Z" />
      <path d="M101 105V60l52 13-24 3h-27l-2 29M79 76h80L101 60l-13 12h64m-66 5v14m-2 0h4m54-15v10M95 105l7-29 7 29" />
      <Windows x={74} y={122} columns={10} rows={2} dx={10} />
      <path d="M260 144v-34h17v-10h6v9h13v-7h27v7h14v-6h12v5h5v-8h9v-8h8v16h15v8h23v28Z" />
    </g>
    <path className="paper" d="M184 144V61l44 5 20-6v84Z" />
    <path d="M182 61l-3-13 49 7 24-8-4 13-20 6-46-5Zm-3-13 27-6 46 5m-61-2v-5l36 4 16-4v6m-51-6 16-3 35 3m-15 15v89M191 40v-6h8v6m24 4v-8h9v6m-26-4v-7" />
    {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M184 ${66 + i * 7.4}l44 5 20-6`} />)}
    {[189,196,203,210,217,224,233,238,243].map(x => <path key={x} d={`M${x} 65V143`} strokeWidth=".85" />)}
    <path className="paper" d="M129 135l36-23 14 5 21-4 13 7 21-1 30 8v17H129Z" />
    <path className="paper" d="M224 129l35-9 40-32 22 3 61 27-16 17-43 9h-85Z" />
    <path d="M224 129l79-12 18-26-8 29 69-2m-79-1-44 3m54 0 10 24m43-9-53-15-75 24m61-56 4 29m-53 18 40-7m-35 11 38-8m39-2 24 5" />
    <path d="M45 145h390M64 149h91m146 0h103" />
    <g transform="translate(151 143)">
      <path className="paper" d="M0 13h95l-12 9H13ZM7 13V2h78v11M21 2v-9h25v9M35-7v-5m10 5h5" />
      <Windows x={11} y={5} columns={10} rows={1} dx={7.5} width={4} height={4} />
      <path d="M22-4h20M9 17h78" />
    </g>
    <path d="M77 159h52m-19-4h30m107 1h34m-150 13h106m13-7h27m21-5h30m-36 5h73m-42 4h21m-80 5h40m-159 3h46" opacity=".7" />
  </>;
}

function Utrecht() {
  return <>
    <g opacity=".66">
      <path d="M58 145v-22h21v-11h10v12h33v-24h17v13h17v-9h15v12h18V93h18v49m53 1V99h24V89l10-17 10 17v4h20v10h15v-3h18v20h33v-7h15v7h22v25" />
      <path d="M329 110V86l4-3 6-21 6 21 4 3v16m-20-16h20m-15 2v10m9-10v10" />
    </g>
    <Gable x={83} y={110} />
    <Gable x={113} y={98} step />
    <Gable x={143} y={108} />
    <Gable x={173} y={95} />
    <Gable x={203} y={111} step />
    <path className="paper" d="M222 143V88h3V56h4V34h3V24l6-10 6 10v10h3v22h4v32h3v55Z" />
    <path d="M238 14V7m-4 1h8m-16 28h24m-25 3h26m-28 17h30m-30 4h30m-30 3h30m-34 25h38m-38 3h38m-37 26h36m-36 3h36
      M222 88v-7m32 7v-7m-29-25v-7m26 7v-7m-22-15v-7m18 7v-7M232 34v-7h12v7m-6-7v7" />
    <circle cx="238" cy="47" r="6" /><path d="M235 44l3 3 4-1" />
    {[230,238,246].map(x => <path key={x} d={`M${x-2} 84v-13l2-4 2 4v13zm-2 30V99l4-5 4 5v15Z`} />)}
    <Gable x={256} y={106} />
    <Gable x={286} y={100} step />
    <Gable x={316} y={109} />
    <Gable x={346} y={99} step />
    <Gable x={376} y={110} />
    <path className="paper" d="M50 141H144Q238 122 331 141H430v11h-110q-19-15-43-6-12 4-13 15h-11q-3-18-39-18t-40 18h-12q-4-15-25-14t-29 5H50" />
    <path d="M51 146h63m221 0h92M137 137q98-22 201 1M160 159q4-21 54-21t49 20m-123-22v-7m27 2v-7m28 3v-6m28 5v-7m28 7v-7m27 9v-6m26 11v-6m25 10v-6m-191-2q95-21 195 1" />
    <path d="M57 157h61m-36 4h72m-34 6h38m-6-4h56m21-6h21m-81 13h51m-18 5h62m-35-10h60m-23-5h45m-10 8h31m-6-10h55m-16 5h30" opacity=".7" />
  </>;
}

export function Skyline({ location }: { location: ShopLocation }) {
  return <svg viewBox="0 0 480 185" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"
    focusable="false" strokeLinecap="round" strokeLinejoin="round">
    <g opacity=".43">
      <circle cx="265" cy="85" r="53" fill="currentColor" fillOpacity=".10" />
      <circle cx="265" cy="85" r="58" strokeDasharray="1 4" />
      <path d="M90 96h58m-7-6h16m99-24h91m-35 5h26m-178 4h47m-93 9h16m202 0h51" />
    </g>
    <path d="M125 57q6-1 10 4 4-6 11-7m5-9q6 0 9 4 4-5 10-6m153-8q5 0 9 3 3-4 9-5" />
    {location === "amsterdam" ? <Amsterdam /> : location === "utrecht" ? <Utrecht /> : null}
  </svg>;
}
