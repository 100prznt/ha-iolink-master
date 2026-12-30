const { chromium } = require('playwright');
const path = require('path');
const assert = require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL || 'chrome'});
  const page=await browser.newPage({viewport:{width:1440,height:1080},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // Opening the panel with a slow stylesheet must neither show it unstyled nor ask to add a first master.
  await page.route('**/panel.css*',async route=>{await new Promise(done=>setTimeout(done,300));await route.continue();});
  await page.addInitScript(()=>{window.frames_=[];const look=()=>{const app=document.querySelector('iolink-master-panel')?.shadowRoot?.querySelector('.app');if(app)window.frames_.push(getComputedStyle(app).padding==='0px'?'unstyled':app.querySelector('.empty')?'empty':'ok');requestAnimationFrame(look);};look();});
  await page.goto('http://127.0.0.1:8765');
  await page.getByRole('heading',{name:'Heizungsraum · AL1350 (Demo)'}).waitFor();
  await page.waitForTimeout(100);
  assert.deepEqual(await page.evaluate(()=>[...new Set(window.frames_)]),['ok']);
  const button=page.locator('#assignment > .primary'),background=()=>button.evaluate(e=>getComputedStyle(e).backgroundColor);
  await page.mouse.move(0,0);
  assert.equal(await background(),'rgb(0, 154, 199)');
  await page.evaluate(()=>document.documentElement.style.setProperty('--primary-color','rgb(120, 60, 180)'));
  assert.equal(await background(),'rgb(120, 60, 180)'); // follows the Home Assistant theme
  await page.evaluate(()=>document.documentElement.style.removeProperty('--primary-color'));
  const surface=()=>page.locator('.inspector').evaluate(e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).color]);
  const dark={'--card-background-color':'rgb(28, 28, 28)','--primary-text-color':'rgb(225, 225, 225)'};
  await page.evaluate(v=>Object.entries(v).forEach(([k,c])=>document.documentElement.style.setProperty(k,c)),dark);
  assert.deepEqual(await surface(),Object.values(dark)); // dark mode comes from the same theme variables
  await page.evaluate(v=>Object.keys(v).forEach(k=>document.documentElement.style.removeProperty(k)),dark);
  assert.match(await page.locator('footer span').last().textContent(),/^v\d+\.\d+\.\d+$/);
  assert.equal(await page.locator('[data-port]').count(),4);
  assert.equal(await page.locator('[data-value="1:flow"]').first().textContent(),'4,424 m³/h');
  const lan=n=>[`la-${n}:green activity`,`speed-${n}:yellow`],base=['rdy:green',...lan('X21')];
  const leds=()=>page.evaluate(()=>[...document.querySelector('iolink-master-panel').shadowRoot.querySelectorAll('.led')].map(e=>`${e.dataset.led}:${e.getAttribute('class').slice(4)}`));
  assert.deepEqual(await leds(),[...base,'us:green','io-1:green','io-2:green','di-2:yellow','io-3:green blink','io-4:green']);
  const patched=changes=>page.evaluate(c=>{const e=document.querySelector('iolink-master-panel'),before=e.data;e.data=structuredClone(before);const m=e.master;Object.assign(m,c.master);for(const [k,v] of Object.entries(c.ports||{}))Object.assign(m.ports[k],v);e.paint();const shown=[...e.shadowRoot.querySelectorAll('.led')].map(x=>`${x.dataset.led}:${x.getAttribute('class').slice(4)}`);e.data=before;e.paint();return shown;},changes);
  assert.deepEqual(await patched({ports:{1:{mode:2,pdout:'01',connected:false},2:{mode:1,pin4:false,connected:false,pin2:0},3:{identity:{status:1}},4:{mode:0,connected:false}}}),[...base,'us:green','io-1:yellow','io-3:green blink-fast']);
  assert.deepEqual(await patched({master:{online:false}}),[]);
  assert.deepEqual(await patched({master:{cloud:true,lan_ports:['X21','X22'],diagnostics:{voltage:12,status:8}},ports:{1:{connected:false,identity:{status:3}},2:{connected:false,identity:{status:0},config_error:true,pin2:0}}}),['rdy:green','iot:green',...lan('X21'),...lan('X22'),'io-1:red','io-2:red blink-fast','io-3:green blink','io-4:green']);
  const overload=await patched({master:{diagnostics:{voltage:24,status:2}},ports:{4:{connected:false,identity:{status:0}}}});
  assert(overload.includes('io-4:red blink-fast')&&overload.includes('io-3:green blink')&&overload.includes('io-1:green'));
  await page.getByRole('button',{name:'Master verwalten'}).click();
  await page.locator('#lan-ports select').selectOption('X22');
  await page.getByRole('button',{name:'Buchse speichern'}).click();
  await page.getByText('Netzwerkbuchse gespeichert.').waitFor();
  assert((await leds()).includes('la-X22:green activity')&&!(await leds()).includes('la-X21:green activity'));
  await page.screenshot({path:'tmp/overview-desktop.png',fullPage:true});
  await page.locator('#master').selectOption('demo8');
  assert.equal(await page.locator('[data-port]').count(),8);
  await page.screenshot({path:'tmp/overview-8ports.png',fullPage:true});
  for(const [id,ports] of [['demo4grey',4],['demo8grey',8]]){
    await page.locator('#master').selectOption(id);
    assert.equal(await page.locator('[data-port]').count(),ports);
    await page.waitForFunction(()=>document.querySelector('iolink-master-panel').shadowRoot.querySelector('.master-device img').naturalWidth>0);
    assert.equal(await page.locator('.wires path').count(),ports);
    await page.screenshot({path:`tmp/overview-${id}.png`,fullPage:true});
  }
  await page.locator('#master').selectOption('demo4');
  await page.locator('[data-port="2"]').click();
  await page.getByLabel('Gerätebezeichnung',{exact:true}).fill('Poolfilter Test');
  await page.locator('[name=location]').selectOption('Technikraum');
  await page.getByRole('button',{name:'Portzuweisung speichern'}).click();
  await page.getByText('Portzuweisung gespeichert.',{exact:false}).waitFor();
  await page.waitForTimeout(2200);
  assert.equal(await page.locator('[name=location]').inputValue(),'Technikraum');
  // Parameter switches apply at once, stay open on refresh and survive the master reloading.
  const server=()=>page.evaluate(async()=>(await document.querySelector('iolink-master-panel').call('snapshot')).masters.find(m=>m.entry_id==='demo4').ports[2].assignment.entities);
  const parameters=page.locator('.parameter-list'),switches=page.locator('[data-entity]');
  assert((await parameters.locator('summary').boundingBox()).height>=48);
  await parameters.locator('summary').click();
  const first=Number(await switches.nth(0).getAttribute('data-entity')),second=Number(await switches.nth(1).getAttribute('data-entity'));
  await switches.nth(0).check();await switches.nth(1).check();
  await page.getByText('Übernommen.',{exact:false}).waitFor();
  assert.deepEqual(await server(),[first,second]);
  await page.evaluate(async()=>{const e=document.querySelector('iolink-master-panel'),call=e.call;e.call=async(...a)=>{const r=await call.apply(e,a);return a[0]==='snapshot'?{...r,masters:[]}:r;};await e.refresh();e.call=call;await e.refresh(true);});
  assert.equal(await switches.nth(0).isVisible(),true);
  assert.equal(await switches.nth(0).isChecked(),true);
  // A rejected change restores the stored state and says so.
  await page.evaluate(()=>{const e=document.querySelector('iolink-master-panel');e.reloadUntil=0;e.realCall=e.call;e.call=async(type,...a)=>{if(type==='set_parameter_entities')throw Error('Abgelehnt');return e.realCall(type,...a);};});
  await switches.nth(0).uncheck();
  await page.getByText('Entities konnten nicht geändert werden').waitFor();
  assert.equal(await switches.nth(0).isChecked(),true);
  await page.screenshot({path:'tmp/parameters.png',fullPage:true});
  // A connection error disappears by itself once the connection is back.
  await page.evaluate(async()=>{const e=document.querySelector('iolink-master-panel');e.call=async()=>{throw Error('Zeitüberschreitung');};await e.refresh();});
  await page.getByText('Keine Verbindung zu Home Assistant',{exact:true}).waitFor();
  await page.evaluate(async()=>{const e=document.querySelector('iolink-master-panel');e.call=e.realCall;await e.refresh();});
  await page.getByText('Keine Verbindung zu Home Assistant',{exact:true}).waitFor({state:'detached'});
  await page.getByRole('button',{name:/Gerätebibliothek/}).click();
  const filename=process.argv[2] || path.join(process.cwd(),'tests/fixtures/pn7096_status_b.xml');
  await page.locator('#iodd-upload').setInputFiles(filename);
  await page.locator('#variant').waitFor();
  assert.equal(await page.locator('#variant option').count(),2);
  await page.locator('#test-raw').fill('4E5C0100');
  await page.getByRole('button',{name:'Übersetzung testen'}).click();
  await page.waitForFunction(()=>document.querySelector('iolink-master-panel').shadowRoot.querySelector('#test-output').textContent.includes('2.006'));
  await page.screenshot({path:'tmp/library-import.png',fullPage:true});
  await page.getByRole('button',{name:'Geräteprofil speichern'}).click();
  await page.getByText('Geräteprofil gespeichert.',{exact:false}).waitFor();
  await page.getByRole('button',{name:'Portübersicht',exact:true}).click();
  const profileId=await page.locator('[name=profile] option').filter({hasText:/^PN7096/}).first().getAttribute('value');
  assert(profileId.startsWith('custom_'));
  await page.locator('[name=profile]').selectOption(profileId);
  await page.getByRole('button',{name:'Portzuweisung speichern'}).click();
  await page.waitForTimeout(1800);
  await page.locator('[data-port="4"]').click();
  await page.locator('[name=profile]').selectOption(profileId);
  await page.getByRole('button',{name:'Portzuweisung speichern'}).click();
  await page.waitForTimeout(1800);
  await page.locator('[data-port="3"]').click();
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Portzuweisung speichern'}).click();
  assert((await download).suggestedFilename().includes('debug'));
  await page.setViewportSize({width:390,height:844});
  // Phones hide Home Assistant's sidebar, the panel has to offer the way back.
  const menu=page.getByRole('button',{name:'Seitenleiste öffnen'}),panel=page.locator('iolink-master-panel');
  assert.equal(await menu.isVisible(),false);
  await panel.evaluate(e=>{e.narrow=true;window.toggled=0;document.addEventListener('hass-toggle-menu',()=>window.toggled++);});
  await menu.click();
  assert.equal(await page.evaluate(()=>window.toggled),1);
  await panel.evaluate(e=>{e.narrow=false;});assert.equal(await menu.isVisible(),false);
  await panel.evaluate(e=>{e.hass={...e._hass,dockedSidebar:'always_hidden'};});assert.equal(await menu.isVisible(),true);
  // Long words have to break inside their card, with or without a hyphenation dictionary.
  const overflowing=await page.evaluate(()=>{
    const root=document.querySelector('iolink-master-panel').shadowRoot;const name=root.querySelector('.port-card .device-row strong');const before=name.textContent;
    name.textContent='Hauptvolumenstromüberwachung';
    const wide=[...root.querySelectorAll('.port-card')].filter(card=>card.scrollWidth>card.clientWidth).map(card=>card.dataset.port);
    name.textContent=before;return wide;
  });
  if(overflowing.length)throw Error('Text leaves port card '+overflowing);
  await page.screenshot({path:'tmp/overview-mobile.png',fullPage:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  // The dashboard card shares the LEDs with the panel, adds the diagnostics and leaves the sensors out.
  await page.setViewportSize({width:900,height:900});
  let answer=masters=>masters;
  await page.route('**/api',async route=>{const response=await route.fetch();const data=await response.json();await route.fulfill({json:{...data,masters:answer(data.masters)}});});
  await page.goto('http://127.0.0.1:8765/card');
  const cards=page.locator('iolink-master-card'),card=cards.first(),lit=element=>element.evaluate(e=>[...e.shadowRoot.querySelectorAll('.led')].map(led=>led.dataset.led));
  await card.locator('[data-key="voltage"] b').getByText('24,1 V').waitFor();
  assert.deepEqual(await card.locator('.diagnostics b').allTextContents(),['OK','38 °C','24,1 V','0,12 A','2,9 W']);
  assert.deepEqual(await lit(card),['rdy','la-X22','speed-X22','us','io-1','io-2','di-2','io-3','io-4']);
  assert.match(await cards.nth(1).locator('.subtitle').textContent(),/^AL1352 · 8 Ports/);
  await page.evaluate(()=>document.addEventListener('hass-more-info',e=>{window.opened=e.detail.entityId;}));
  await card.locator('[data-key="current"]').click();
  assert.equal(await page.evaluate(()=>window.opened),'sensor.power');
  await page.screenshot({path:'tmp/card.png'});
  // card-mod adds its element to a card as soon as it exists, before the first data has arrived.
  assert.deepEqual(await page.evaluate(async()=>{
    const old=document.querySelector('iolink-master-card'),added=document.createElement('iolink-master-card');added.setConfig({});
    added.shadowRoot.append(document.createElement('card-mod'));added.hass=old._hass;document.body.append(added);
    await new Promise(done=>setTimeout(done,700));const found=[...added.shadowRoot.children].map(e=>e.localName);added.remove();return found;
  }),['style','ha-card','card-mod']);
  answer=masters=>masters.map(m=>({...m,diagnostics:{...m.diagnostics,status:8}}));
  await card.getByText('Störung (Code 8)').waitFor();
  assert.equal((await lit(card)).includes('us'),false);
  answer=()=>[];
  await card.getByText('Der Master wird geladen oder ist nicht erreichbar.').waitFor();
  assert.deepEqual(await lit(card),[]);
  assert.equal(await card.locator('[data-key="voltage"] b').textContent(),'—');
  assert.deepEqual(errors,[]);
  console.log('PASS: dashboard card, 4/8 ports, live rendering, assignment, areas, entity switches, alerts, IODD variant import, decoding, profile reuse, unknown debug, mobile width; no page errors.');
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
