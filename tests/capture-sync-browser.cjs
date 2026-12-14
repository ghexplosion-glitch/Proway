/* Regression: all-order lookup and deferred SDK snapshots during native size input.
   Completely synthetic accounts, clients, garments and cloud; no production requests. */
const {chromium}=require('playwright'),{spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),C=require('../www/collaboration-core.js');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-results','capture-sync');fs.mkdirSync(out,{recursive:true});
const checks=[],ok=(name,value)=>{assert(value,name);checks.push(name);};
const uid='00000000-0000-4000-8000-000000000071',workspace='00000000-0000-4000-8000-000000000072';
const user={id:uid,aud:'authenticated',role:'authenticated',email:'capture-sync@example.invalid',email_confirmed_at:'2026-01-01T00:00:00Z',app_metadata:{provider:'email',providers:['email']},user_metadata:{},identities:[],created_at:'2026-01-01T00:00:00Z'};
const token=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:uid,aud:'authenticated',role:'authenticated',iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+86400})).toString('base64url')+'.synthetic-test-only';
const model={orders:[],settings:null,settingsVersion:1,events:[],operations:new Map(),calls:0,writes:0};
let gate=null;
function delayNext(action){let start,release;const started=new Promise(r=>start=r),waiting=new Promise(r=>release=r);gate={action,start,waiting};return {started,release};}
const jsonb=v=>Array.isArray(v)?v.map(jsonb):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().reverse().map(k=>[k,jsonb(v[k])])):v;
function rpc(args){const {action,payload:p={}}=args;model.calls++;
 if(action==='memberships')return [{id:workspace}];if(action==='members')return [];
 if(action==='sync')return {role:'admin',displayName:'Captura de prueba',name:'Equipo de prueba',orders:model.orders.filter(o=>(p.versions?.[o.id]||0)<o.version).map(jsonb),settings:(p.settingsVersion||0)<model.settingsVersion?jsonb(model.settings):null,settingsVersion:model.settingsVersion,events:model.events};
 if(!['save_order','save_settings'].includes(action))throw Error('Unexpected action '+action);
 if(model.operations.has(p.operationId))return model.operations.get(p.operationId);
 const setting=action==='save_settings';let record=setting?{id:'settings',version:model.settingsVersion,data:model.settings}:model.orders.find(o=>o.id===p.orderId);
 if(!record)throw Error('Unexpected new synthetic order');
 const conflict=Object.keys(p.patch).some(k=>!C.equal(record.data[k]??null,p.expected[k]??null)&&!C.equal(record.data[k],p.patch[k]))||Object.keys(p.guards||{}).some(k=>!C.equal(record.data[k]??null,p.guards[k]));
 if(conflict)return {conflict:true,id:record.id,version:record.version,data:jsonb(record.data)};
 record.data={...record.data,...structuredClone(p.patch)};record.version++;model.writes++;
 if(setting){model.settings=record.data;model.settingsVersion=record.version;}
 const result={ok:true,id:record.id,version:record.version,data:jsonb(record.data)};model.operations.set(p.operationId,result);return result;
}
(async()=>{const port=4426,server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:String(port)}});await new Promise(r=>server.stdout.once('data',r));let browser,page;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.PROWAY_CHROME});const errors=[],unexpected=[];
 async function device(width,mobile=false){const ctx=await browser.newContext({viewport:{width,height:1040},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});await ctx.route('https://*.supabase.co/**',async route=>{
  const req=route.request(),url=new URL(req.url()),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','content-type':'application/json'};
  if(req.method()==='OPTIONS'){await route.fulfill({status:204,headers});return;}
  if(url.pathname==='/auth/v1/token'){await route.fulfill({headers,body:JSON.stringify({access_token:token,refresh_token:'synthetic-test-refresh',token_type:'bearer',expires_in:86400,user})});return;}
  if(url.pathname==='/auth/v1/user'){await route.fulfill({headers,body:JSON.stringify(user)});return;}
  if(url.pathname==='/rest/v1/rpc/proway_api'){try{const p=req.postDataJSON(),response=rpc(p);if(gate?.action===p.action){const current=gate;gate=null;current.start();await current.waiting;}await route.fulfill({headers,body:JSON.stringify(response)});}catch(e){await route.fulfill({status:400,headers,body:JSON.stringify({code:'P0001',message:e.message})});}return;}
  unexpected.push(url.pathname);await route.abort();
 });const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('http://localhost:'+port);await page.locator('[data-action="new-order"]').waitFor();return {ctx,page};}
 const a=await device(390,true);page=a.page;
 const saved=async(p=page)=>{await p.evaluate(()=>ProwayPlatform.flush());return p.evaluate(()=>ProwayPlatform.readAux('current').then(x=>x.state));};
 const fixture=await saved();fixture.orders=fixture.orders.slice(0,3);
 const garment=(id,product,size,qty)=>({id,product,size,qty,cut:'Hombre',printed:'',person:'Persona ficticia '+id,color:'Azul',design:'Modelo de prueba',placement:'',special:300,priceMode:'manual'});
 fixture.orders.forEach((o,i)=>{o.name=['CLIENTE DE PRUEBA','PEDIDO TORNEO PRUEBA','PEDIDO ARCHIVADO'][i];o.rows=[garment(i+1,'Butarga','M',1)];o.createdAt=new Date(Date.UTC(2026,0,1+i)).toISOString();});
 fixture.orders[1].rows=[garment(11,'Butarga','12',2),garment(12,'Playera','CH',1)];delete fixture.orders[1].quoteStatus;delete fixture.orders[1].additionalDesigns;fixture.orders[2].quoteStatus='discarded';
 model.orders=fixture.orders.map(o=>({id:o.id,data:structuredClone(o),version:1}));model.settings=C.settings(fixture);
 async function login(p){await p.locator('#pia-team').click();await p.locator('#pia-team-auth [name=email]').fill(user.email);await p.locator('#pia-team-auth [name=password]').fill('Synthetic-test-password');await p.locator('#pia-team-auth button').click();await p.waitForFunction(()=>ProwayCollaboration.getRole()==='admin'&&document.getElementById('pia-cloud-status').textContent.includes('Sincronizado'));await p.locator('[data-team="close"]').click();}
 const choose=async(id,p=page)=>{const value=await p.locator('#pia-order option[data-order-id="'+id+'"]').getAttribute('value');await p.locator('#pia-order').selectOption(value);};
 await login(page);
 ok('A legacy active order with an omitted status appears without a data rewrite',await page.locator('#pia-order option[data-order-id="C2"]').count()===1&&model.writes===0);
 await page.locator('#pia-order-search').fill('torneo estatal');ok('All-orders search finds a short alternate name and identifies a partial match',await page.locator('#pia-order-search-result').innerText().then(t=>t.includes('parciales'))&&await page.locator('#pia-order option[data-order-id="C2"]').count()===1&&(await saved()).activeOrderId==='C1');
 await choose('C2');ok('Selecting the search result opens the existing order and clears the search',(await saved()).activeOrderId==='C2'&&await page.locator('#pia-order-search').inputValue()===''&&model.writes===0);
 await page.locator('#pia-order-search').fill('archivo no encontrado');ok('No-result search cannot select a different order',await page.locator('#pia-order').isDisabled()&&(await saved()).activeOrderId==='C2');
 await page.locator('#pia-order-search').fill('archivado');await choose('C3');ok('Archived records are discoverable without restoring or editing them',(await saved()).orders.find(o=>o.id==='C3').quoteStatus==='discarded'&&await page.locator('#pia-order-scope').inputValue()==='all');
 await page.locator('#pia-order-search').fill('C2');await choose('C2');await page.locator('[data-screen="pedido"]').click();await page.locator('#pia-main h2').click();await page.evaluate(()=>document.activeElement.blur());
 // A background pull starts, then the mobile user opens a native size selector.
 model.orders[0].data.contact='Cambio remoto ficticio';model.orders[0].version++;
 const pull=delayNext('sync');await page.evaluate(()=>{window.__pullDone=false;ProwayCollaboration.sync().then(()=>window.__pullDone=true);});await pull.started;
 await page.locator('[data-person-action="basket"]').click();await page.locator('#pia-person-person').fill('NUEVA PERSONA DE PRUEBA');const size=page.locator('[data-person-item-field="size"]').first();await size.focus();await page.evaluate(()=>{window.__originalSize=document.activeElement;window.__repaints=0;new MutationObserver(()=>__repaints++).observe(document.getElementById('pia-main'),{childList:true});});
 pull.release();await page.waitForTimeout(700);
 ok('A pull already in flight never replaces the active native size control',await page.evaluate(()=>__originalSize.isConnected&&document.activeElement===__originalSize&&__repaints===0));
 await size.selectOption('14');await page.locator('[data-person-item-field="cut"]').first().selectOption('Mujer');await page.locator('[data-person-item-field="size"]').nth(1).selectOption('G');
 ok('Each item accepts independent numeric and adult sizes during synchronization',await size.inputValue()==='14'&&await page.locator('[data-person-item-field="size"]').nth(1).inputValue()==='G'&&await page.locator('#pia-person-person').inputValue()==='NUEVA PERSONA DE PRUEBA');
 for(const width of [320,390,1024]){await page.setViewportSize({width,height:1040});ok('Search and capture fit '+width+'px',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
 await page.setViewportSize({width:390,height:1040});await page.screenshot({path:path.join(out,'size-capture.png'),fullPage:true});
 await page.locator('#pia-person-form [type=submit]').click();await page.waitForFunction(()=>document.querySelector('#pia-feedback').textContent.includes(' agregado: '));await page.evaluate(()=>document.activeElement.blur());await page.waitForFunction(()=>window.__pullDone);await page.evaluate(()=>ProwayCollaboration.sync(true));
 const afterPull=await saved(),items=afterPull.orders.find(o=>o.id==='C2').rows.filter(r=>r.person==='NUEVA PERSONA DE PRUEBA');ok('A completed draft and the remote change both survive, under the right folio',items.length===2&&items[0].size==='14'&&items[0].cut==='Mujer'&&items[1].size==='G'&&afterPull.activeOrderId==='C2'&&afterPull.orders[0].contact==='Cambio remoto ficticio'&&C.equal(model.orders[1].data.rows,afterPull.orders[1].rows));
 // Hold a write acknowledgement while the user starts another capture.
 await page.locator('[data-person-action="add"]').click();await page.locator('#pia-person-person').fill('SEGUNDA PERSONA FICTICIA');await page.locator('[data-person-item-field="size"]').selectOption('CH');await page.locator('#pia-person-form [type=submit]').click();await page.waitForFunction(()=>document.querySelector('#pia-feedback').textContent.includes('SEGUNDA PERSONA FICTICIA agregado:'));await page.evaluate(()=>document.activeElement.blur());
 const ack=delayNext('save_order');await page.evaluate(()=>{window.__ackDone=false;ProwayCollaboration.sync().then(()=>window.__ackDone=true);});await ack.started;
 await page.locator('[data-person-action="product"][data-person-product="Playera"]').click();await page.locator('#pia-person-person').fill('TERCERA PERSONA FICTICIA');const nextSize=page.locator('[data-person-item-field="size"]');await nextSize.focus();await page.evaluate(()=>{window.__secondNative=document.activeElement;window.__beforeAck=__repaints;});ack.release();await page.waitForTimeout(700);
 ok('An asynchronous save acknowledgement cannot dismiss the next size selector',await page.evaluate(()=>__secondNative.isConnected&&document.activeElement===__secondNative&&__repaints===__beforeAck));
 await nextSize.selectOption('XG');await page.locator('#pia-person-form [type=submit]').click();await page.waitForFunction(()=>document.querySelector('#pia-feedback').textContent.includes('TERCERA PERSONA FICTICIA agregado:'));await page.evaluate(()=>document.activeElement.blur());await page.waitForFunction(()=>window.__ackDone);await page.evaluate(()=>ProwayCollaboration.sync(true));
 const finalRows=(await saved()).orders.find(o=>o.id==='C2').rows;ok('Outbox acknowledgement and next capture merge once each, without duplicate garments',finalRows.filter(r=>r.person==='SEGUNDA PERSONA FICTICIA'&&r.size==='CH').length===1&&finalRows.filter(r=>r.person==='TERCERA PERSONA FICTICIA'&&r.size==='XG').length===1&&C.equal(finalRows,model.orders[1].data.rows));
 const before=model.calls;await page.locator('#pia-order').focus();await page.evaluate(()=>ProwayCollaboration.sync());ok('Automatic synchronization waits when the top native selector has focus',model.calls===before);await page.evaluate(()=>document.activeElement.blur());await page.evaluate(()=>ProwayCollaboration.sync(true));
 await page.evaluate(()=>{window.__eventsRepaints=0;new MutationObserver(()=>__eventsRepaints++).observe(document.getElementById('pia-main'),{childList:true});});const writes=model.writes;model.events=[{client:'C2',actor:'Equipo ficticio',action:'Evento de prueba',time:'10:00'}];await page.evaluate(()=>ProwayCollaboration.sync(true));await page.evaluate(()=>ProwayCollaboration.sync(true));ok('History-only and unchanged syncs avoid repainting the capture and writing an order',await page.evaluate(()=>__eventsRepaints===0)&&model.writes===writes);
 const reconnect=delayNext('sync');await page.reload();await page.waitForFunction(()=>ProwayCollaboration.getRole()==='admin'&&document.getElementById('pia-cloud-status').textContent.startsWith('Sincronizado'));await reconnect.started;
 ok('The selected folio and all saved rows survive re-opening the account',await page.locator('#pia-order option:checked').getAttribute('data-order-id')==='C2'&&C.equal((await saved()).orders.find(o=>o.id==='C2').rows,finalRows));
 await page.locator('[data-screen="pedido"]').click();await page.locator('[data-person-action="add"]').click();await page.locator('#pia-person-person').fill('BORRADOR DE RECONEXIÓN');const reconnectSize=page.locator('[data-person-item-field="size"]');await reconnectSize.focus();await page.evaluate(()=>window.__reconnectSize=document.activeElement);reconnect.release();await page.waitForTimeout(700);ok('Re-opening a cached account does not reinitialize a new draft when the network responds',await page.evaluate(()=>__reconnectSize.isConnected&&document.activeElement===__reconnectSize));await reconnectSize.selectOption('18');await page.locator('[data-person-action="cancel"]').click();await page.evaluate(()=>document.activeElement.blur());await page.evaluate(()=>ProwayCollaboration.sync(true));
 const b=await device(1280);await login(b.page);ok('A second computer receives the same exact garments without creating any duplicate order',C.equal((await saved(b.page)).orders.find(o=>o.id==='C2').rows,finalRows)&&model.orders.length===3);
 ok('No real production request or browser error',unexpected.length===0&&errors.length===0);
 fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({passed:checks.length,checks,errors},null,2));console.log(JSON.stringify({area:'capture-sync-browser',passed:checks.length,errors}));
}catch(e){console.error('Capture checks completed:',checks);if(page)await page.screenshot({path:path.join(out,'failure.png'),fullPage:true}).catch(()=>{});throw e;}finally{await browser?.close();server.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
