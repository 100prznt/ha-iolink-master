// The lit display of the PG1406, drawn over images/pg1406.svg with the same coordinates.

const CENTRE = 320, START = -139, SWEEP = 278, SEGMENTS = 72, RANGE = 2.5;
const point = (radius, angle) => { const a=angle*Math.PI/180; return `${(CENTRE+radius*Math.sin(a)).toFixed(1)} ${(CENTRE-radius*Math.cos(a)).toFixed(1)}`; };
const angleOf = index => START+SWEEP*(index+.5)/SEGMENTS;
// Colour ranges of the LED ring as set at the factory (manual, chapter 15), in parts of the display range.
const zone = part => part>=.35&&part<=.65?'green':part>=.2&&part<=.8?'yellow':'red';

/** LED segment for a pressure in bar; the 72 segments cover 0 to 2.5 bar, below 0 the device shows no pointer. */
export const segmentOf = bar => bar==null||bar<0?null:Math.min(SEGMENTS-1,Math.floor(bar/RANGE*SEGMENTS+1e-9));
export const gaugeShapes = ({bar, text, unit, output, ok, zones}) => {
  const pointer=segmentOf(bar),ring=[];
  for(let index=0;index<SEGMENTS;index++){
    const state=index===pointer?'white':zones?zone((index+.5)/SEGMENTS):'';
    if(state)ring.push(`<path data-segment="${index}" class="${state}" d="M${point(185,angleOf(index))}L${point(200,angleOf(index))}"/>`);
  }
  return `<g class="ring">${ring.join('')}</g>`
    +(pointer==null?'':`<path class="pointer" d="M${point(124,angleOf(pointer))}L${point(184,angleOf(pointer))}"/>`)
    +(output?'<rect data-led="output" class="yellow" x="298" y="260" width="44" height="5" rx="2"/>':'')
    +`<rect data-led="status" class="${ok?'green':'red'}" x="288" y="359" width="64" height="5" rx="2"/>`
    +`<text class="value" x="320" y="321">${text.replace('.',',')}</text>`
    +`<rect data-led="${unit}" class="white" x="${unit==='psi'?289:247}" y="336" width="22" height="3" rx="1.5"/>`;
};

export const GAUGE_STYLES = `
/* Colours of the real display, independent of the theme */
.gauge{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.gauge .white{--led:#fff}.gauge .green{--led:#2ee65c}.gauge .yellow{--led:#ffd21f}.gauge .red{--led:#ff3b30}
.ring path{stroke:var(--led);stroke-width:6.6}
.pointer{stroke:#fff;stroke-width:7;filter:drop-shadow(0 0 4px #fff)}
.gauge rect{fill:var(--led);stroke:#24282b;stroke-width:.8}
.gauge .value{fill:#fff;font:700 50px ui-monospace,Menlo,Consolas,monospace;text-anchor:middle}
`;
