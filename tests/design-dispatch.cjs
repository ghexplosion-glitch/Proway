const assert=require('node:assert/strict');
const W=require('../www/workflow.js'),C=require('../www/collaboration-core.js');
const {chromium}=require('playwright'),{spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),timestamp='2026-12-18T15:30:00.000Z';
const order={id:'TEST',quoteStatus:'active',rows:[{id:1,qty:2}],designOk:false,designSentAt:'',startDate:'',released:false,delivered:false};
assert(!W.canSendDesign(order));assert(!W.designTask(order));
const approved={...order,designOk:true};assert(W.canSendDesign(approved));assert(!W.canSendDesign(approved,'diseno'));assert(!W.designTask(approved));
const sent={...approved,designSentAt:timestamp};assert(W.designTask(sent));assert(!W.canSendDesign(sent));assert(!W.designTask({...sent,designOk:false}));assert(!W.designTask({...sent,released:true}));assert(!W.designTask({...sent,quoteStatus:'cancelled'}));assert(!W.designTask({...sent,delivered:true}));
assert(W.designTask({...approved,startDate:'2026-12-18'}),'Existing started orders stay visible');
const guards=C.guardsFor({designSentAt:timestamp},{...approved,images:{front:'a'},additionalDesigns:[]});assert.equal(guards.designOk,true);assert.deepEqual(guards.rows,order.rows);assert.deepEqual(guards.images,{front:'a'});
assert.deepEqual(C.difference(C.normalizeOrder(approved),approved).patch,{},'empty default must not write to legacy orders');
(async()=>{const port=4419,server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:String(port)}});await new Promise(resolve=>server.stdout.once('data',resolve));let browser;
try{
  browser=await chromium.launch({headless:true,executablePath:process.env.PROWAY_CHROME,args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:390,height:820},serviceWorkers:'block'});
  // No production session, no server writes. Exercise real UI and local state using a synthetic fixture.
  await context.route('**/cloud-config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.PROWAY_CLOUD=null;'}));
  await context.route('**/collaboration.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(root,'www/collaboration.js'),'utf8')+'\n{const start=ProwayCollaboration.start;ProwayCollaboration.start=async b=>{window.testBridge=b;return start(b);};}'}));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost:'+port);await page.waitForFunction(()=>window.testBridge);
  const img='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a6eEAAAAASUVORK5CYII=';
  await page.evaluate(img=>{const s=testBridge.getState(),r=s.orders[0];r.name='EQUIPO DE PRUEBA';r.images.front=img;r.additionalDesigns=[{id:'D-azul',name:'Azul',images:{front:img,back:null}}];r.rows=[{id:1,product:'Butarga',size:'M',cut:'Hombre',qty:2,printed:'ATLETA UNO',color:'Rojo',design:'',placement:'A',special:800,priceMode:'manual'},{id:2,product:'Playera',size:'CH',cut:'Mujer',qty:1,printed:'ATLETA DOS',color:'Azul',design:'Azul',placement:'B',special:300,priceMode:'manual'}];testBridge.apply(s,{restoreSelection:true});},img);
  const designBtn=page.locator('[data-action="send-design-task"]');
  const state=()=>page.evaluate(()=>structuredClone(testBridge.getState().orders));
  await page.locator('[data-screen="taller"]').click();await page.locator('[data-work="diseño"]').click();
  assert(await designBtn.isDisabled(),'unapproved designs cannot be dispatched');
  await page.locator('#pia-design-ok').check();assert(await designBtn.isEnabled());
  await page.evaluate(()=>testBridge.setRole('diseno'));await page.locator('[data-screen="inicio"]').click();
  assert.equal(await page.locator('[data-open-job="C1"]').count(),0,'approval alone is not a dispatched task');
  await page.evaluate(()=>testBridge.setRole('admin'));await page.locator('[data-screen="taller"]').click();await designBtn.click();await page.waitForFunction(()=>!!testBridge.getState().orders[0].designSentAt);
  assert(await designBtn.isDisabled());const after=await state();assert.equal(after[0].startDate,'');assert.equal(after[0].released,false);
  await page.evaluate(()=>testBridge.setRole('diseno'));await page.locator('[data-screen="inicio"]').click();
  assert.equal(await page.locator('[data-open-job="C1"]').count(),1,'sent task appears in design role');
  await page.locator('[data-open-job="C1"]').click();assert.equal(await page.locator('[data-design-task="C1"]').count(),1);assert.equal(await designBtn.count(),0);
  await page.evaluate(()=>testBridge.setRole('admin'));
  await page.locator('#pia-quick-design-row-1').selectOption('id:D-azul');await page.waitForFunction(()=>testBridge.getState().orders[0].rows[0].design==='Azul');
  const updated=await state();assert.equal(updated[0].designOk,false);assert.equal(updated[0].designSentAt,'');assert.equal(updated[0].rows[1].design,'Azul');assert.equal(updated[0].rows[0].special,800);assert.equal(updated[0].rows[0].qty,2);assert.deepEqual(updated.slice(1),after.slice(1));
  await page.locator('#pia-design-quick-search').fill('ATLETA DOS');assert.equal(await page.locator('[data-quick-design-row]').count(),1);
  await page.locator('#pia-design-quick-search').fill('');await page.locator('[data-split-design-row="1"]').click();await page.waitForFunction(()=>testBridge.getState().orders[0].rows.length===3);
  const split=(await state())[0];assert.equal(split.rows.reduce((n,x)=>n+x.qty,0),3);assert.equal(split.rows.reduce((n,x)=>n+x.qty*x.special,0),1900);const id=split.rows[1].id;await page.locator('#pia-quick-design-row-'+id).selectOption('primary');await page.waitForFunction(id=>testBridge.getState().orders[0].rows.find(x=>x.id===id).design==='',id);
  for(const width of [320,390,1024]){await page.setViewportSize({width,height:820});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'design controls fit '+width);}
  await page.locator('#pia-design-ok').check();await designBtn.click();await page.evaluate(()=>ProwayPlatform.flush());await page.reload();await page.waitForFunction(()=>window.testBridge);assert((await state())[0].designSentAt,'assignment persists after reload');
  assert.deepEqual(errors,[]);console.log('Design dispatch and direct garment assignment: passed');
}finally{await browser?.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
