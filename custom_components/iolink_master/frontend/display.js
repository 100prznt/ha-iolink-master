// The lit display of the SM9000, drawn over images/sm9000.svg with the same coordinates.

// Segments of a digit, 20 x 34 units: around the outside a to f, then the middle bar and the two centre strokes.
const SEGMENTS = {a:'M2 1H16',b:'M17 3V15',c:'M17 19V31',d:'M2 33H16',e:'M1 19V31',f:'M1 3V15',g:'M2 17H8M10 17H16',i:'M9 4V15',l:'M9 19V30'};
const CHARACTERS = {0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg','-':'g',O:'abcdef',L:'fed',U:'fedcb'};
// Indicators from left to right: l/min, m³/h, l, m³, °C, 10³ (green), OUT2, OUT1 (yellow).
const INDICATORS = ['lmin','m3h','l','m3','c','k','OUT2','OUT1'];

/** Text for the four digits: fewer decimals for larger numbers, OL/UL like the device when it does not fit. */
export const displayText = (value, decimals) => {
  if(value==null)return '----';
  for(let digits=decimals;digits>=0;digits--){
    let text=value.toFixed(digits); if(Number(text)===0)text=text.replace('-','');
    if(text.replace('.','').length<=4)return text;
  }
  return value>0?'OL':'UL';
};
export const displayShapes = (text, lit) => {
  const cells=[];
  for(const character of text)if(character==='.')cells.at(-1).point=true;else cells.push({character});
  const offset=4-cells.length;
  const digits=cells.map(({character,point},index)=>`<g transform="translate(${25*(index+offset)})"><path d="${[...CHARACTERS[character]].map(name=>SEGMENTS[name]).join('')}"/>${point?'<circle cx="21.6" cy="33" r="2"/>':''}</g>`).join('');
  const leds=INDICATORS.map((name,index)=>lit.includes(name)?`<rect data-indicator="${name}" class="${name.startsWith('OUT')?'yellow':''}" x="${(335+13.14*index).toFixed(1)}" y="193" width="7" height="5"/>`:'').join('');
  return `<g class="digits" transform="translate(341 203) skewX(-6)">${digits}</g><g class="indicators">${leds}</g>`;
};

export const DISPLAY_STYLES = `
/* Colours of the real display, independent of the theme */
.display{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.digits path{fill:none;stroke:#ff4a36;stroke-width:3.4;stroke-linecap:round}
.digits circle{fill:#ff4a36}
.digits{filter:drop-shadow(0 0 3px #ff4a36)}
.indicators rect{fill:#2ee65c}
.indicators .yellow{fill:#ffd21f}
`;
