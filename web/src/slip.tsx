import type { SVGAttributes } from "preact";
import wood1 from "./art/linen-1.webp";
import wood2 from "./art/linen-2.webp";
import wood3 from "./art/linen-3.webp";
import wood4 from "./art/linen-4.webp";

// Four cuts of wood. Every slip on the table is a copy of one of them. Coordinates run down the grain.
export const cuts = [
  { wood: wood1, edge: "M15 3L43 2L91 3Q105 3 106 18L107 64L106 101L107 142Q106 155 94 157L66 158L17 157Q4 156 3 143L2 118L3 60L2 20Q2 5 15 3Z" },
  { wood: wood2, edge: "M18 2L81 2L95 3Q106 5 106 16L107 73L106 135Q106 155 94 157L22 158Q6 157 4 144L3 102L2 37L3 16Q5 3 18 2Z" },
  { wood: wood3, edge: "M14 4L49 2L92 3Q105 4 106 17L107 107L106 144Q105 157 92 157L38 158L15 157Q3 155 3 143L2 96L3 17Q4 6 14 4Z" },
  { wood: wood4, edge: "M16 3L75 2L95 4Q105 5 106 18L107 94L106 137Q106 157 91 157L24 158Q3 157 3 142L2 62L3 18Q4 4 16 3Z" },
];

export const splinters =
  "M10 158l2 5m2-4 1 4m5-4 1 5m1-5 1 4m4-4 1 5m6-6 1 6m6-6 2 6m2-5 1 6m8-6 1 6m1-6 2 6m8-7 1 7m3-6 2 6m9-7 1 6m6-6 1 6m2-6 2 5m4-6 2 4";

export const scratches = {
  light: "M6 22L5 118M11 7L28 5L67 5M4 121L6 145L8 149M76 5L92 6",
  dark: "M100 149L104 143L103 122M92 154L65 155L43 154M103 89L104 66",
};

function Ramp({ id, stops, ...line }: { id: string; stops: [number, string, number?][] } & SVGAttributes<SVGLinearGradientElement>) {
  return (
    <linearGradient id={id} {...line}>
      {stops.map(([offset, color, opacity = 1]) => (
        <stop offset={`${offset}%`} stop-color={color.startsWith("#") ? color : `var(--${color})`} stop-opacity={opacity} />
      ))}
    </linearGradient>
  );
}

/** The four cuts, once in the page. */
export function Masters() {
  return (
    <svg class="masters" width="0" height="0" aria-hidden="true">
      <defs>
        <Ramp id="edge" stops={[[0, "base"], [6, "edge-dark"], [13, "edge-light"], [27, "edge-mid"], [43, "edge-light"], [78, "edge-mid"], [91, "edge-dark"], [100, "base"]]} />
        <Ramp id="polish" x1=".2" y1="0" x2=".55" y2="1" stops={[[0, "#fff6d8", 0.2], [35, "#fff6d8", 0.03], [77, "#381900", 0.02], [100, "#28170a", 0.12]]} />
        <Ramp id="bevel" x1="0" y1="0" x2=".85" y2="1" stops={[[0, "#fffcdf", 0.62], [27, "#fff7da", 0.25], [53, "#ba7f50", 0.12], [70, "#522406", 0.11], [100, "base", 0.65]]} />
        <Ramp id="lip" x1=".1" y1="0" x2=".8" y2="1" stops={[[0, "#ffffef", 0.6], [40, "#fff4d5", 0.18], [100, "edge-dark", 0.72]]} />
        {cuts.map(({ wood, edge }, i) => (
          <>
            <path id={`cut${i}`} d={edge} />
            <clipPath id={`crop${i}`}><use href={`#cut${i}`} /></clipPath>
            <g id={`piece${i}`}>
              <use href={`#cut${i}`} x="2" y="9" fill="var(--base)" stroke="var(--base)" stroke-width="1.2" />
              <use href={`#cut${i}`} x="1.8" y="8" fill="url(#edge)" />
              <use href={`#cut${i}`} x="1.2" y="5" fill="url(#edge)" />
              <use href={`#cut${i}`} x=".5" y="2" fill="url(#edge)" />
              <path d={splinters} stroke="var(--base)" opacity=".48" stroke-width=".75" />
              <g clip-path={`url(#crop${i})`}>
                <image width="110" height="160" href={wood} />
                <use href={`#cut${i}`} fill="url(#polish)" stroke="url(#bevel)" stroke-width="10" />
                <use href={`#cut${i}`} stroke="url(#lip)" fill="none" stroke-width="3" />
                <path d={scratches.light} stroke="#fff9dc" opacity=".38" stroke-width="1.15" fill="none" />
                <path d={scratches.dark} fill="none" stroke="var(--edge-dark)" opacity=".46" stroke-width="1.1" />
              </g>
            </g>
          </>
        ))}
      </defs>
    </svg>
  );
}

/** A wooden slip. `glyph` holds the strokes of its rune, without it the slip lies face down. */
export function Slip({ glyph, cut = 0, turn = 0 }: { glyph?: string; cut?: number; turn?: number }) {
  return (
    <span class="slip" style={{ "--turn": `${turn}deg` }} aria-hidden="true">
      <svg viewBox="0 0 112 170">
        <use href={`#piece${cut % cuts.length}`} />
        {glyph && (
          <g fill="none" stroke-linejoin="miter" stroke-miterlimit="5">
            <path d={glyph} stroke="var(--cut-light)" transform="translate(1 1.4)" stroke-width="8.5" opacity=".91" />
            <path d={glyph} stroke="var(--cut-deep)" transform="translate(-.6 -.6)" stroke-width="8.1" />
            <path d={glyph} stroke="var(--cut-side)" transform="translate(.8 .7)" stroke-width="6.8" />
            <path d={glyph} stroke="var(--cut)" transform="translate(-.4 -.45)" stroke-width="5.6" />
            <path d={glyph} stroke="var(--cut-deep)" stroke-width="1.15" opacity=".48" />
          </g>
        )}
      </svg>
    </span>
  );
}
