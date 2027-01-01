// Drawing of the lit LEDs, shared by the panel (panel.js) and the dashboard card (card.js).

// What the LEDs of the real master show, derived from what its IoT interface reports (see docs/technical-notes.md):
// [name, x, y, side, half, state]. RDY blinking (gateway error, firmware update) is not reported.
export const ledStates = master => {
  if(!master.online)return [];
  const supply=Number(master.diagnostics?.status) || 0,overload=supply&3,undervoltage=supply&8;
  const leds=[['rdy',97,84,0,0,'green']];
  if(master.cloud)leds.push(['iot',120,84,0,0,'green']);
  (master.lan_ports || []).forEach(name=>{const left=name==='X21',x=left?54:186,side=left?1:-1;leds.push([`la-${name}`,x,158,side,-1,'green activity'],[`speed-${name}`,x,158,side,1,'yellow']);});
  if(master.diagnostics?.voltage>0&&!undervoltage)leds.push(['us',54,268,1,-1,'green']);
  Object.values(master.ports).forEach(item=>{
    const left=item.port%2===1,y=378+110*Math.floor((item.port-1)/2),x=left?54:186,side=left?1:-1;
    const io=ioLed(item,overload);
    if(io)leds.push([`io-${item.port}`,x,y,side,-1,io]);
    if(item.pin2)leds.push([`di-${item.port}`,x,y,side,1,'yellow']);
  });
  return leds;
};
const ioLed = (item, overload) => {
  if(item.mode===0)return '';
  if(item.mode===1)return item.pin4?'yellow':'';
  if(item.mode===2)return item.pdout&&item.pdout!=='00'?'yellow':'';
  const status=item.identity?.status;
  if(item.connected||status===2)return 'green';
  if(status===3)return 'red';
  // An overload is reported for the whole master; show it where an assigned device has dropped out.
  if(item.config_error||(overload&&item.profile&&item.profile!=='unknown'))return 'red blink-fast';
  if(status===1)return 'green blink-fast';
  return item.mode===3&&!status?'green blink':'';
};
// The AL5121 drawing, images/al5121.svg: heights of the channel LEDs. Assumed to run from MP0 at the top to MP15,
// the manual does not name the channels; correct the order here if the module shows something else.
const CHANNEL_LEDS = [196,219.4,242.8,266.2,289.6,313,336.4,359.8,403.5,427,450.6,474.1,497.7,521.2,544.8,568.4];
/** LEDs of a connected AL5121. Its ERROR LED stays dark, a short circuit is not part of the process data. */
export const moduleLeds = channels => [
  ['us',120,81.8,0,0,'green'],['iol',120,128.5,0,0,'green'],
  ...CHANNEL_LEDS.flatMap((y,index)=>channels[index]?[[`mp${index}`,120,y,0,0,'orange']]:[]),
];
// Arcs around the centre of the socket, measured in the manufacturer's DXF drawing: upper and lower LED.
const LED_ARCS = {'-1':'M38.3-29.4A48.3 48.3 0 0 1 47.2-10.4',1:'M38.3 25.3A48.3 48.3 0 0 0 47.2 6.3'};
export const ledShape = ([name,x,y,side,half,state]) => side
  ? `<path data-led="${name}" class="led ${state}" transform="translate(${x} ${y}) scale(${side} 1)" d="${LED_ARCS[half]}"/>`
  : `<circle data-led="${name}" class="led ${state}" cx="${x}" cy="${y}" r="5"/>`;

export const LED_STYLES = `
/* Colours of the real LEDs, independent of the theme */
.leds{position:absolute;z-index:3;pointer-events:none;overflow:visible}
.led{--led:#2ee65c;filter:drop-shadow(0 0 5px var(--led))}
.led.yellow{--led:#ffd21f}
.led.orange{--led:#ff9a1f}
.led.red{--led:#ff3b30}
path.led{fill:none;stroke:var(--led);stroke-width:8;stroke-linecap:round}
circle.led{fill:var(--led)}
.led.blink{animation:led 1s steps(1) infinite}
.led.blink-fast{animation:led .5s steps(1) infinite}
.led.activity{animation:led-activity 2s steps(1) infinite}
@keyframes led-activity{0%,8%,20%{opacity:.25}4%,12%,24%{opacity:1}}
@keyframes led{50%{opacity:0}}
@media(prefers-reduced-motion:reduce){.led{animation:none!important}.led.blink,.led.blink-fast{opacity:.55}}
`;
