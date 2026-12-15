import styles from "./ShahEmblem.module.css";

/** Shah Restaurant's two counter-rotating rings surround the original gold mark. */
export function ShahEmblem() {
  return <div className={styles.rosette} aria-hidden="true" data-welcome-emblem>
    <svg viewBox="-180 -180 360 360" fill="none" stroke="currentColor" focusable="false">
      <circle r="174" strokeOpacity=".38" strokeWidth=".8" />
      <circle r="167" strokeDasharray=".6 6" strokeWidth="2" strokeLinecap="round" opacity=".65" />
      <g className={styles.filigree} strokeWidth=".9">
        {Array.from({ length: 12 }, (_, i) => <g key={i} transform={"rotate(" + i * 30 + ")"}>
          <path d="M0 -160 C-8 -145 -38 -139 -26 -113 Q0 -130 26 -113 C38 -139 8 -145 0 -160 Z" strokeOpacity=".75" />
          <path d="M0 -148 C-7 -138 -17 -138 -13 -126 Q0 -133 13 -126 C17 -138 7 -138 0 -148 Z" strokeOpacity=".45" />
          <path d="M0 -146 Q1 -138 4 -136 Q1 -135 0 -130 Q-1 -135 -4 -136 Q-1 -138 0 -146" stroke="none" fill="currentColor" />
          <circle cx="34" cy="-127" r="1.6" fill="currentColor" />
        </g>)}
      </g>
      <circle r="111" strokeOpacity=".7" />
      <circle r="106" strokeOpacity=".36" strokeWidth=".75" />
      <g className={styles.halo}>
        <circle r="174" strokeDasharray="56 217.32" strokeWidth="1.5" />
        {[0, 90, 180, 270].map(angle => <path key={angle} transform={"rotate(" + angle + ")"} d="M0 -180 L3.5 -174 0 -168 -3.5 -174 Z" fill="currentColor" />)}
      </g>
    </svg>
    <span className={styles.emblemFace} />
  </div>;
}
