// Dashboard card: the master with its LEDs and diagnostics, without the attached sensors.
const BASE = '/iolink_master_static';
// Loaded with the version of this file, a plain import could come outdated from the browser cache.
const leds = import(`./leds.js${new URL(import.meta.url).search}`);
const number = (value, digits, unit) => value == null ? '—' : `${new Intl.NumberFormat('de-DE',{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value)} ${unit}`;
// [key, label, text, entity that opens on click]; the current is an attribute of the power sensor.
const DIAGNOSTICS = [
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
`;

class IoLinkMasterCard extends HTMLElement {
  static getStubConfig() { return {}; }
  static getConfigForm() {
    const labels={entry_id:'Master',name:'Name'},helpers={entry_id:'Ohne Auswahl zeigt die Karte den ersten Master.',name:'Leer lassen für den Namen des Masters.'};
    return {
      schema:[{name:'entry_id',selector:{config_entry:{integration:'iolink_master'}}},{name:'name',selector:{text:{}}}],
      computeLabel:field=>labels[field.name],
      computeHelper:field=>helpers[field.name],
    };
  }
  constructor() { super(); this.attachShadow({mode:'open'}); this.config={}; }
  setConfig(config) { this.config=config || {}; this.master=null; this.message=''; if(this.timer)this.refresh(); }
  set hass(value) { this._hass=value; this.start(); }
  connectedCallback() { this.start(); }
  disconnectedCallback() { clearInterval(this.timer); this.timer=null; }
  getCardSize() { return this.master?.identity.ports===8?12:9; }
  getGridOptions() { return {columns:12,min_columns:6,rows:'auto'}; }
  start() {
    if(this.timer || !this._hass || !this.isConnected)return;
    this.timer=setInterval(()=>{if(!document.hidden)this.refresh();},2000); this.refresh();
  }
  async refresh() {
    const config=this.config;
    if(this.loading===config)return; this.loading=config;
    let master,message='';
    try {
      this.leds=await leds;
      const {masters}=await this._hass.callWS({type:'iolink_master/masters'});
      master=config.entry_id?masters.find(item=>item.entry_id===config.entry_id):masters[0];
      if(!master)message='Der Master wird geladen oder ist nicht erreichbar.';
      else if(!master.online)message='Der Master ist nicht erreichbar.';
    } catch { message='Keine Verbindung zur IO-Link-Integration.'; }
    if(this.loading===config)this.loading=null;
    if(config!==this.config)return;
    // Keep the picture while a master is missing, but with its LEDs off.
    this.master=master || (this.master && {...this.master,online:false}); this.message=message; this.paint();
  }
  paint() {
    const root=this.shadowRoot,master=this.master;
    if(!root.querySelector('ha-card'))this.build();
    const find=selector=>root.querySelector(selector);
    find('h2').textContent=this.config.name || master?.name || 'IO-Link Master';
    find('.message').textContent=this.message; find('.message').hidden=!this.message;
    find('.subtitle').hidden=find('.body').hidden=!master;
    if(!master)return;
    const {model,ports,firmware}=master.identity;
    find('.subtitle').textContent=[model,`${ports} Ports`,firmware && `Firmware ${firmware}`].filter(Boolean).join(' · ');
    const picture=find('img'),source=`${BASE}/images/${model.toLowerCase()}.svg`;
    if(picture.getAttribute('src')!==source){picture.src=source;picture.alt=`ifm ${model}`;find('.leds').setAttribute('viewBox',`0 0 240 ${ports===4?600:820}`);}
    // Only touch the LEDs on a change, otherwise their blinking would start over every time.
    const shapes=this.leds.ledStates(master).map(this.leds.ledShape).join('');
    if(this.shapes!==shapes){this.shapes=shapes;find('.leds').innerHTML=shapes;}
    const values=master.online?master.diagnostics || {}:{};
    DIAGNOSTICS.forEach(([key,,text,entity])=>{
      const row=find(`[data-key="${key}"]`),value=row.querySelector('b');
      value.textContent=text(values); row.disabled=!master.entities?.[entity];
      if(key==='status'){value.classList.toggle('ok',values.status===0);value.classList.toggle('problem',!!values.status);}
    });
  }
  build() {
    // Add to what is there instead of replacing it: extensions such as card-mod put their own element in first.
    this.shadowRoot.prepend(document.createRange().createContextualFragment(`<style>${STYLES}${this.leds?.LED_STYLES || ''}</style><ha-card lang="de"><h2></h2><p class="subtitle"></p><div class="body"><div class="master"><img alt=""><svg class="leds" aria-hidden="true"></svg></div><div class="diagnostics">${DIAGNOSTICS.map(([key,label])=>`<button type="button" data-key="${key}"><span>${label}</span><b></b></button>`).join('')}</div></div><p class="message" role="status"></p></ha-card>`));
    DIAGNOSTICS.forEach(([key,,,entity])=>{
      this.shadowRoot.querySelector(`[data-key="${key}"]`).onclick=()=>this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId:this.master.entities[entity]}}));
    });
  }
}

if(!customElements.get('iolink-master-card')){
  customElements.define('iolink-master-card',IoLinkMasterCard);
  (window.customCards=window.customCards || []).push({
    type:'iolink-master-card',name:'IO-Link Master',preview:true,
    description:'Der Master mit seinen LEDs und Diagnosewerten',
    documentationURL:'https://github.com/100prznt/ha-iolink-master#karte-für-dashboards',
  });
}
