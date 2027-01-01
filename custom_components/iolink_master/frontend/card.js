// Dashboard cards: the master with its LEDs and diagnostics, the SM9000 and the PG1406 with their displays and the AL5121 with its channels.
const BASE = '/iolink_master_static';
// Loaded with the version of this file, a plain import could come outdated from the browser cache.
const load = file => import(`./${file}${new URL(import.meta.url).search}`);
const number = (value, digits, unit) => value == null ? '—' : `${new Intl.NumberFormat('de-DE',{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value)} ${unit}`;
// [key, label, text, entity that opens on click]; the current is an attribute of the power sensor.
const MASTER_ROWS = [
  ['status','Status',d=>d.status==null?'—':d.status?`Störung (Code ${d.status})`:'OK','status'],
  ['temperature','Temperatur',d=>number(d.temperature,0,'°C'),'temperature'],
  ['voltage','Spannung',d=>number(d.voltage,1,'V'),'voltage'],
  ['current','Strom',d=>number(d.current,2,'A'),'power'],
  ['power','Leistung',d=>number(d.power,1,'W'),'power'],
];
const STYLES = `
:host{display:block;height:100%}
ha-card{display:block;height:100%;box-sizing:border-box;padding:16px;color:var(--primary-text-color,#141414);font-family:var(--ha-font-family-body,Roboto,Arial,sans-serif)}
[hidden]{display:none!important}
h2{margin:0;font-size:var(--ha-font-size-xl,20px);font-weight:500;line-height:1.3;overflow-wrap:anywhere}
.subtitle,.message{color:var(--secondary-text-color,#5e5e5e);font-size:var(--ha-font-size-m,14px)}
.subtitle{margin:2px 0 16px}
.message{margin:8px 0 0}
.body{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:20px}
.master{position:relative;flex:none;width:150px}
.master img{display:block;width:100%;height:auto;filter:drop-shadow(0 6px 8px #0004)}
.master .leds{inset:0;width:100%;height:100%}
.diagnostics{flex:1 1 140px;min-width:0;max-width:340px}
.diagnostics button{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0 12px;width:100%;min-height:48px;padding:4px 8px;border:0;border-bottom:1px solid var(--divider-color,#0000001f);background:none;color:inherit;font:inherit;font-size:var(--ha-font-size-m,14px);text-align:left;cursor:pointer}
.diagnostics button:last-child{border-bottom:0}
.diagnostics button:disabled{cursor:default}
.diagnostics button:not(:disabled):hover{background:var(--secondary-background-color,#e5e5e5)}
.diagnostics button:focus-visible{outline:2px solid var(--primary-color,#009ac7);outline-offset:-2px}
.diagnostics span{color:var(--secondary-text-color,#5e5e5e)}
.diagnostics b{font-weight:500}
.diagnostics .ok{color:var(--success-color,#43a047)}
.diagnostics .problem{color:var(--error-color,#db4437)}
.body.wide{display:block}
.sensor{position:relative;max-width:560px;margin:0 auto 12px}
.sensor img{display:block;width:100%;height:auto;filter:drop-shadow(0 6px 8px #0004)}
.sensor .next{position:absolute;left:38%;top:36%;width:30%;height:28%;padding:0;border:0;border-radius:8px;background:none;cursor:pointer}
.sensor .next:focus-visible{outline:2px solid var(--primary-color,#009ac7)}
.view{margin:0 0 8px;text-align:center;color:var(--secondary-text-color,#5e5e5e);font-size:var(--ha-font-size-s,12px)}
.channels .master{width:132px}
.channels .diagnostics{display:grid;grid-auto-flow:column;grid-template:auto repeat(8,auto)/repeat(2,minmax(0,1fr));column-gap:8px;flex-basis:180px}
.channels .diagnostics button{min-height:44px;padding:4px;column-gap:6px;overflow-wrap:anywhere;border-bottom:1px solid var(--divider-color,#0000001f)}
.channels .diagnostics button:first-child{grid-column:1/-1}
.channels .diagnostics .on{color:var(--warning-color,#b26a00)}
.sensor.manometer{max-width:300px}
.wide .diagnostics{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));column-gap:12px;max-width:none}
.wide .diagnostics button:last-child{border-bottom:1px solid var(--divider-color,#0000001f)}
`;

// What all cards have in common: they ask the integration every two seconds and draw the answer.
class IoLinkCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); this.config={}; }
  setConfig(config) { this.config=config || {}; this.item=null; this.message=''; if(this.timer)this.refresh(); }
  set hass(value) { this._hass=value; this.start(); }
  connectedCallback() { this.start(); }
  disconnectedCallback() { clearInterval(this.timer); this.timer=null; }
  getGridOptions() { return {columns:12,min_columns:6,rows:'auto'}; }
  start() {
    if(this.timer || !this._hass || !this.isConnected)return;
    this.timer=setInterval(()=>{if(!document.hidden)this.refresh();},2000); this.refresh();
  }
  async refresh() {
    const config=this.config,{command,drawing}=this.constructor;
    if(this.loading===config)return; this.loading=config;
    let item,message='';
    try {
      this.drawing=await drawing;
      item=this.select(await this._hass.callWS({type:`iolink_master/${command}`}),config);
      message=this.explain(item);
    } catch { message='Keine Verbindung zur IO-Link-Integration.'; }
    if(this.loading===config)this.loading=null;
    if(config!==this.config)return;
    // Keep the picture while a device is missing, but switched off.
    this.item=item || (this.item && {...this.item,online:false}); this.message=message; this.paint();
  }
  paint() {
    const root=this.shadowRoot;
    if(!root.querySelector('ha-card'))this.build();
    const find=selector=>root.querySelector(selector);
    find('.message').textContent=this.message; find('.message').hidden=!this.message;
    this.draw(find);
  }
  // Rows: [key, label]; a click opens the entity of the row.
  frame(styles, body, rows) {
    // Add to what is there instead of replacing it: extensions such as card-mod put their own element in first.
    this.shadowRoot.prepend(document.createRange().createContextualFragment(`<style>${STYLES}${styles || ''}</style><ha-card lang="de"><h2></h2><p class="subtitle"></p>${body(`<div class="diagnostics">${rows.map(([key,label])=>`<button type="button" data-key="${key}"><span>${label}</span><b></b></button>`).join('')}</div>`)}<p class="message" role="status"></p></ha-card>`));
    rows.forEach(([key])=>{
      this.shadowRoot.querySelector(`[data-key="${key}"]`).onclick=()=>this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId:this.entity(key)}}));
    });
  }
  row(key, text, state) {
    const row=this.shadowRoot.querySelector(`[data-key="${key}"]`),value=row.querySelector('b');
    value.textContent=text; row.disabled=!this.entity(key);
    value.classList.toggle('ok',state==='ok'); value.classList.toggle('problem',state==='problem');
  }
}

class IoLinkMasterCard extends IoLinkCard {
  static command = 'masters';
  static drawing = load('leds.js');
  static getStubConfig() { return {}; }
  static getConfigForm() {
    const labels={entry_id:'Master',name:'Name'},helpers={entry_id:'Ohne Auswahl zeigt die Karte den ersten Master.',name:'Leer lassen für den Namen des Masters.'};
    return {
      schema:[{name:'entry_id',selector:{config_entry:{integration:'iolink_master'}}},{name:'name',selector:{text:{}}}],
      computeLabel:field=>labels[field.name],
      computeHelper:field=>helpers[field.name],
    };
  }
  getCardSize() { return this.item?.identity.ports===8?12:9; }
  select({masters}, config) { return config.entry_id?masters.find(item=>item.entry_id===config.entry_id):masters[0]; }
  explain(master) { return !master?'Der Master wird geladen oder ist nicht erreichbar.':master.online?'':'Der Master ist nicht erreichbar.'; }
  entity(key) { return this.item?.entities?.[MASTER_ROWS.find(row=>row[0]===key)[3]]; }
  draw(find) {
    const master=this.item;
    find('h2').textContent=this.config.name || master?.name || 'IO-Link Master';
    find('.subtitle').hidden=find('.body').hidden=!master;
    if(!master)return;
    const {model,ports,firmware}=master.identity;
    find('.subtitle').textContent=[model,`${ports} Ports`,firmware && `Firmware ${firmware}`].filter(Boolean).join(' · ');
    const picture=find('img'),source=`${BASE}/images/${model.toLowerCase()}.svg`;
    if(picture.getAttribute('src')!==source){picture.src=source;picture.alt=`ifm ${model}`;find('.leds').setAttribute('viewBox',`0 0 240 ${ports===4?600:820}`);}
    // Only touch the LEDs on a change, otherwise their blinking would start over every time.
    const shapes=this.drawing.ledStates(master).map(this.drawing.ledShape).join('');
    if(this.shapes!==shapes){this.shapes=shapes;find('.leds').innerHTML=shapes;}
    const values=master.online?master.diagnostics || {}:{};
    MASTER_ROWS.forEach(([key,,text])=>this.row(key,text(values),key!=='status'||values.status==null?'':values.status?'problem':'ok'));
  }
  build() {
    this.frame(this.drawing?.LED_STYLES,rows=>`<div class="body"><div class="master"><img alt=""><svg class="leds" aria-hidden="true"></svg></div>${rows}</div>`,MASTER_ROWS);
  }
}

// What the display can show: [key, name, unit, decimals, indicator]
const VIEWS = [
  ['m3h','Durchfluss','m³/h',2,'m3h'],
  ['lmin','Durchfluss','l/min',1,'lmin'],
  ['total','Zählerstand','m³',1,'m3'],
  ['temperature','Temperatur','°C',1,'c'],
];
const SM9000_ROWS = [['status','Status'],['flow','Durchfluss'],['total','Zähler'],['temperature','Temperatur'],['OUT1','OUT1'],['OUT2','OUT2']];
const SM9000_CLASSES = {flow:'volume_flow_rate',total:'volume',temperature:'temperature'};

class Sm9000Card extends IoLinkCard {
  static command = 'sensors';
  static drawing = load('display.js');
  static getStubConfig() { return {}; }
  static getConfigForm() {
    const labels={device_id:'Sensor',name:'Name',display:'Display zeigt'};
    const helpers={device_id:'Ohne Auswahl zeigt die Karte den ersten SM9000.',name:'Leer lassen für den Namen des Sensors.',display:'Ein Tipp auf das Display schaltet für 30 Sekunden weiter.'};
    return {
      schema:[
        {name:'device_id',selector:{device:{filter:{integration:'iolink_master',model:'SM9000'}}}},
        {name:'name',selector:{text:{}}},
        {name:'display',selector:{select:{mode:'dropdown',options:VIEWS.map(([value,name,unit])=>({value,label:`${name} in ${unit}`}))}}},
      ],
      computeLabel:field=>labels[field.name],
      computeHelper:field=>helpers[field.name],
    };
  }
  getCardSize() { return 7; }
  select({sensors}, config) { return sensors.find(item=>item.model==='SM9000'&&(!config.device_id||item.device_id===config.device_id)); }
  explain(sensor) {
    if(!sensor)return 'Kein SM9000 gefunden. Weise ihn in der IO-Link Übersicht einem Port zu.';
    return !sensor.online?'Der Master ist nicht erreichbar.':!sensor.connected?'Der Sensor antwortet nicht.':sensor.error || '';
  }
  field(key) { return this.item?.fields.find(field=>SM9000_CLASSES[key]?field.device_class===SM9000_CLASSES[key]:field.name===key); }
  entity(key) { return key==='status'?this.item?.connection:this.field(key)?.entity_id; }
  view() {
    const chosen=Date.now()<this.until?this.chosen:this.config.display;
    return VIEWS.find(([key])=>key===chosen) || VIEWS[0];
  }
  next() {
    this.chosen=VIEWS[(VIEWS.indexOf(this.view())+1)%VIEWS.length][0]; this.until=Date.now()+30000;
    clearTimeout(this.back); this.back=setTimeout(()=>this.paint(),30050); this.paint();
  }
  draw(find) {
    const sensor=this.item,on=!!(sensor?.online&&sensor.connected&&!sensor.error);
    const value=key=>on?this.field(key)?.value ?? null:null;
    const flow=value('flow'),litres=/^l\/min$/i.test(this.field('flow')?.unit || ''),total=value('total');
    const cubic=flow==null?null:litres?flow*.06:flow;
    find('h2').textContent=this.config.name || sensor?.name || 'SM9000';
    find('.subtitle').textContent=['SM9000',sensor && `Port X0${sensor.port}`,sensor?.master].filter(Boolean).join(' · ');

    const [key,name,unit,decimals,indicator]=this.view(),thousands=key==='total'&&total>=9999.5;
    // The device resolves half a litre per minute.
    const shown={m3h:cubic,lmin:flow==null?null:Math.round((litres?flow:flow/.06)*2)/2,total:thousands?total/1000:total,temperature:value('temperature')}[key];
    const lit=[indicator,thousands&&'k',value('OUT1')&&'OUT1',value('OUT2')&&'OUT2'].filter(Boolean);
    const text=on?this.drawing.displayText(shown,thousands?2:decimals):'';
    find('.display').innerHTML=on?this.drawing.displayShapes(text,lit):'';
    find('.view').textContent=on?`Display: ${name} in ${thousands?'1000 m³':unit}`:'Display aus';
    find('.next').setAttribute('aria-label',on?`Display: ${name} ${text.replace('.',',')} ${thousands?'mal 1000 m³':unit}. Nächsten Wert anzeigen`:'Display aus');
    find('.next').disabled=!on;

    const output=state=>state==null?'—':state?'Aktiv':'Inaktiv',invalid=on&&[flow,total,value('temperature')].includes(null);
    if(!sensor?.online)this.row('status','—');
    else this.row('status',!sensor.connected?'Keine Verbindung':sensor.error?'Störung':invalid?'Messwert ungültig':'OK',on&&!invalid?'ok':'problem');
    this.row('flow',number(flow,litres?1:2,litres?'l/min':'m³/h')); this.row('total',number(total,total>=1000?0:1,'m³')); this.row('temperature',number(value('temperature'),1,'°C'));
    this.row('OUT1',output(value('OUT1'))); this.row('OUT2',output(value('OUT2')));
  }
  build() {
    this.frame(this.drawing?.DISPLAY_STYLES,rows=>`<div class="body wide"><div class="sensor"><img src="${BASE}/images/sm9000.svg" width="820" height="432" alt="ifm SM9000"><svg class="display" viewBox="0 0 820 432" aria-hidden="true"></svg><button type="button" class="next"></button></div><p class="view"></p>${rows}</div>`,SM9000_ROWS);
    this.shadowRoot.querySelector('.next').onclick=()=>this.next();
  }
}

const CHANNELS = Array.from({length:16},(_,index)=>`mp${index}`);

class Al5121Card extends IoLinkCard {
  static command = 'sensors';
  static drawing = load('leds.js');
  static getStubConfig() { return {}; }
  static getConfigForm() {
    const labels={device_id:'Modul',name:'Name'},helpers={device_id:'Ohne Auswahl zeigt die Karte das erste AL5121.',name:'Leer lassen für den Namen des Moduls.'};
    return {
      schema:[{name:'device_id',selector:{device:{filter:{integration:'iolink_master',model:'AL5121'}}}},{name:'name',selector:{text:{}}}],
      computeLabel:field=>labels[field.name],
      computeHelper:field=>helpers[field.name],
    };
  }
  getCardSize() { return 10; }
  select({sensors}, config) { return sensors.find(item=>item.model==='AL5121'&&(!config.device_id||item.device_id===config.device_id)); }
  explain(module) {
    if(!module)return 'Kein AL5121 gefunden. Weise es in der IO-Link Übersicht einem Port zu.';
    return !module.online?'Der Master ist nicht erreichbar.':!module.connected?'Das Modul antwortet nicht.':module.error || '';
  }
  // A released channel is shown as the output it is used for, all others as inputs.
  output(key) { return this.item?.outputs?.find(output=>output.key===key); }
  channel(key) { return this.output(key) || this.item?.fields.find(field=>field.key===key); }
  entity(key) { return key==='status'?this.item?.connection:this.channel(key)?.entity_id; }
  label(key) {
    // A name given in Home Assistant says more than the terminal.
    const channel=this.channel(key),name=this._hass?.entities?.[channel?.entity_id]?.name;
    return name&&name!==channel.name?name:key.toUpperCase();
  }
  draw(find) {
    const module=this.item,on=!!(module?.online&&module.connected&&!module.error);
    find('h2').textContent=this.config.name || module?.name || 'AL5121';
    find('.subtitle').textContent=['AL5121',module && `Port X0${module.port}`,module?.master].filter(Boolean).join(' · ');
    // Like on the device, a channel LED shows a signal at the terminal, no matter which side it comes from.
    const signal=key=>!!(this.output(key)?.value || module.fields.find(field=>field.key===key)?.value);
    const shapes=on?this.drawing.moduleLeds(CHANNELS.map(signal)).map(this.drawing.ledShape).join(''):'';
    if(this.shapes!==shapes){this.shapes=shapes;find('.leds').innerHTML=shapes;}
    if(!module?.online)this.row('status','—');
    else this.row('status',!module.connected?'Keine Verbindung':module.error?'Störung':'Verbunden',on?'ok':'problem');
    CHANNELS.forEach(key=>{
      const output=this.output(key),value=on?this.channel(key)?.value:null,row=find(`[data-key="${key}"]`);
      row.querySelector('span').textContent=this.label(key);
      row.title=`${key.toUpperCase()} · ${output?'Ausgang':'Eingang'}`;
      this.row(key,value==null?'—':output?(value?'Ein':'Aus'):value?'Aktiv':'Inaktiv');
      row.querySelector('b').classList.toggle('on',!!value);
    });
  }
  build() {
    this.frame(this.drawing?.LED_STYLES,rows=>`<div class="body channels"><div class="master"><img src="${BASE}/images/al5121.svg" width="240" height="650" alt="ifm AL5121"><svg class="leds" viewBox="0 0 240 650" aria-hidden="true"></svg></div>${rows}</div>`,[['status','Status'],...CHANNELS.map(key=>[key,key.toUpperCase()])]);
  }
}

const PG1406_ROWS = [['status','Status'],['pd_1','Druck'],['pd_4','Gerätestatus'],['pd_6','SSC1.1'],['pd_5','SSC1.2']];
const DEVICE_STATES = ['OK','Wartung erforderlich','Außerhalb der Spezifikation','Funktionsprüfung','Fehler'];
const PSI = 14.5038;

class Pg1406Card extends IoLinkCard {
  static command = 'sensors';
  static drawing = Promise.all([load('gauge.js'),load('display.js')]).then(([gauge,{displayText}])=>({...gauge,displayText}));
  static getStubConfig() { return {}; }
  static getConfigForm() {
    const labels={device_id:'Sensor',name:'Name',unit:'Digitalanzeige',ring:'LED-Kranz'};
    const helpers={device_id:'Ohne Auswahl zeigt die Karte das erste PG1406.',name:'Leer lassen für den Namen des Sensors.',unit:'Die Einstellung am Gerät wird nicht übernommen.',ring:'Eigene Farbbereiche am Gerät werden nicht übernommen.'};
    const select=options=>({select:{mode:'dropdown',options:options.map(([value,label])=>({value,label}))}});
    return {
      schema:[
        {name:'device_id',selector:{device:{filter:{integration:'iolink_master',model:'PG1406'}}}},
        {name:'name',selector:{text:{}}},
        {name:'unit',selector:select([['bar','bar'],['psi','psi']])},
        {name:'ring',selector:select([['pointer','Nur Zeiger'],['zones','Farbbereiche der Werkseinstellung']])},
      ],
      computeLabel:field=>labels[field.name],
      computeHelper:field=>helpers[field.name],
    };
  }
  getCardSize() { return 10; }
  select({sensors}, config) { return sensors.find(item=>item.model==='PG1406'&&(!config.device_id||item.device_id===config.device_id)); }
  explain(sensor) {
    if(!sensor)return 'Kein PG1406 gefunden. Weise es in der IO-Link Übersicht einem Port zu.';
    return !sensor.online?'Der Master ist nicht erreichbar.':!sensor.connected?'Der Sensor antwortet nicht.':sensor.error || '';
  }
  field(key) { return this.item?.fields.find(field=>field.key===key); }
  entity(key) { return key==='status'?this.item?.connection:this.field(key)?.entity_id; }
  draw(find) {
    const sensor=this.item,on=!!(sensor?.online&&sensor.connected&&!sensor.error);
    const value=key=>on?this.field(key)?.value ?? null:null;
    const bar=value('pd_1'),state=value('pd_4'),unit=this.config.unit==='psi'?'psi':'bar';
    find('h2').textContent=this.config.name || sensor?.name || 'PG1406';
    find('.subtitle').textContent=['PG1406',sensor && `Port X0${sensor.port}`,sensor?.master].filter(Boolean).join(' · ');
    const text=on?this.drawing.displayText(bar==null?null:unit==='psi'?bar*PSI:bar,unit==='psi'?2:3):'';
    find('.gauge').innerHTML=on?this.drawing.gaugeShapes({bar,text,unit,output:value('pd_6'),ok:!state,zones:this.config.ring==='zones'}):'';
    find('.sensor').setAttribute('aria-label',on?`ifm PG1406 zeigt ${text.replace('.',',')} ${unit}`:'ifm PG1406, Anzeige aus');
    const output=active=>active==null?'—':active?'Aktiv':'Inaktiv',invalid=on&&bar==null;
    if(!sensor?.online)this.row('status','—');
    else this.row('status',!sensor.connected?'Keine Verbindung':sensor.error?'Störung':invalid?'Messwert ungültig':'OK',on&&!invalid?'ok':'problem');
    this.row('pd_1',number(bar,3,'bar'));
    this.row('pd_4',state==null?'—':DEVICE_STATES[state] || `Code ${state}`,state==null?'':state?'problem':'ok');
    this.row('pd_6',output(value('pd_6'))); this.row('pd_5',output(value('pd_5')));
  }
  build() {
    this.frame(this.drawing?.GAUGE_STYLES,rows=>`<div class="body wide"><div class="sensor manometer" role="img"><img src="${BASE}/images/pg1406.svg" width="640" height="1000" alt=""><svg class="gauge" viewBox="0 0 640 1000" aria-hidden="true"></svg></div>${rows}</div>`,PG1406_ROWS);
  }
}

const register = (type, card, name, description) => {
  if(customElements.get(type))return;
  customElements.define(type,card);
  (window.customCards=window.customCards || []).push({type,name,description,preview:true,documentationURL:'https://github.com/100prznt/ha-iolink-master#karten-für-dashboards'});
};
register('iolink-master-card',IoLinkMasterCard,'IO-Link Master','Der Master mit seinen LEDs und Diagnosewerten');
register('iolink-sm9000-card',Sm9000Card,'IO-Link SM9000','Der Durchflusssensor SM9000 mit Live-Display und Diagnosewerten');
register('iolink-al5121-card',Al5121Card,'IO-Link AL5121','Das E/A-Modul AL5121 mit leuchtenden Kanal-LEDs und den Zuständen aller Kanäle');
register('iolink-pg1406-card',Pg1406Card,'IO-Link PG1406','Das Manometer PG1406 mit LED-Zeiger, Digitalanzeige und Messwerten');
