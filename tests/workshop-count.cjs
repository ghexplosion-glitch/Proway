const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const P=require('../www/presentation-order.js'),C=require('../www/collaboration-core.js');
const handlers={},context={window:{},structuredClone,Intl,ProwayPresentation:P,ProwaySyncCore:C,document:{getElementById:()=>({addEventListener:(name,fn)=>{handlers[name]=fn;}})}};
vm.runInNewContext(fs.readFileSync(require.resolve('../www/design-batch.js'),'utf8'),context);
const B=context.window.ProwayDesignBatch,checks=[],ok=(name,result)=>{assert(result,name);checks.push(name);};
const row=(product,size,cut,qty,color='Azul',design='Principal',extra={})=>({product,size,cut,qty,color,design,...extra});
const order=(id,name,rows,extra={})=>({id,name,rows,confirmed:true,delivered:false,quoteStatus:'active',createdAt:'2026-11-01T00:00:00.000Z',images:{},...extra});
const state={profile:{id:'test'},activeOrderId:'DRAFT',orders:[
 order('LATER','Alfa',[row('Short','G','Mujer',3)],{createdAt:'2026-11-03T00:00:00.000Z'}),
 order('FIRST','Zeta',[row('Butarga','M','Mujer',2),row('Butarga','4','Hombre',3),row('Playera','CH','Hombre',4)],{createdAt:'2026-11-01T00:00:00.000Z',special:9876.54,advance:123.45}),
 order('MIDDLE','Beta',[row('Butarga','M','Hombre',5,'  azul  '),row('Playera','CH','Hombre',2,'Azul'),row('Playera','CH','Hombre',1,'Rojo y Azul')],{createdAt:'2026-11-02T00:00:00.000Z'}),
 order('DRAFT','Borrador',[row('Playera','8','Mujer',6)],{confirmed:false}),
 order('DELIVERED','Entregado',[row('Butarga','M','Hombre',99)],{delivered:true}),
 order('DISCARDED','Descartado',[row('Butarga','M','Hombre',99)],{quoteStatus:'discarded'}),
 order('CANCELLED','Cancelado',[row('Butarga','M','Hombre',99)],{quoteStatus:'cancelled'}),order('EMPTY','Vacío',[])
]};
const before=JSON.stringify(state);
B.bind({getState:()=>state,repaint:()=>{},openDocument:()=>{},exportDocument:()=>{},announce:()=>{}});
const click=async action=>handlers.click({target:{closest:()=>({dataset:{designBatchAction:action}})}});
const change=value=>handlers.change({target:{id:'pia-count-breakdown',value}});
const filter=value=>handlers.change({target:{id:'pia-count-product',value}});
(async()=>{
 ok('Default selects approved open orders in arrival order, not active draft or alphabetical order',B.selection(state).map(x=>x.id).join(',')==='FIRST,MIDDLE,LATER');
 const basic=B.countDocument(state),sum=rows=>rows.reduce((n,r)=>n+r.at(-1),0);
 ok('Real quantities total 20 pieces across 3 products and 3 customers',sum(basic.rows)===20&&new Map(basic.summary).get('Total de prendas')==='20');
 ok('Subtotals count butargas, playeras and shorts separately',JSON.stringify(B.totals(B.selection(state)).products)==='{"Butarga":10,"Playera":7,"Short":3}');
 ok('Size and cut sorting stays within each product',JSON.stringify(basic.rows.slice(0,3).map(r=>r.slice(0,3)))==='[["Butarga","4","Hombre"],["Butarga","M","Hombre"],["Butarga","M","Mujer"]]');
 ok('Basic table combines compatible products across customers',basic.rows.find(r=>r[0]==='Playera').at(-1)===7);
 ok('Audit table keeps arrival order and exact quantities',basic.extraTables[0].rows.map(r=>r[0]).join(',')==='Zeta,Beta,Alfa'&&basic.extraTables[0].rows.map(r=>r[2]).join(',')==='9,8,3');
 ok('Pure counts are separated into a table per product with no redundant product column',basic.extraTables.slice(1).map(t=>t.title).join(',')==='Butargas,Playeras,Shorts'&&basic.extraTables.slice(1).every(t=>t.heads.join(',')==='Talla,Corte,Cantidad'));
 filter('Short');const shorts=B.countDocument(state);ok('A product filter exports only its quantities and matching per-customer totals',shorts.rows.length===1&&sum(shorts.rows)===3&&shorts.extraTables.length===2&&shorts.extraTables[1].title==='Shorts'&&shorts.extraTables[0].rows.map(r=>r[2]).join(',')==='0,0,3');
 filter('all');
 for(const mode of ['color','design','color_design']){
  change(mode);const data=B.countDocument(state);ok('Grouping '+mode+' preserves the same total',sum(data.rows)===20);
 }
 change('color');const colors=B.countDocument(state);
 ok('Color spelling case and surrounding spaces do not split the same color',colors.rows.find(r=>r[0]==='Playera'&&r[3]==='Azul').at(-1)===6);
 ok('A combined recorded color is never guessed or double counted',colors.rows.find(r=>r[3]==='Rojo y Azul').at(-1)===1);
 change('design');const designs=B.countDocument(state);
 ok('Identically named designs from different orders stay separate',designs.rows.filter(r=>r[0]==='Playera').length===2&&designs.rows.filter(r=>r[0]==='Playera').every(r=>r[4].includes(' · ')));
 const separate=B.aggregate([order('ONE','One',[row('Butarga','M','Hombre',1,'Azul','Principal',{designId:'A'}),row('Butarga','M','Hombre',2,'Azul','Principal',{designId:'B'})])],'design');
 ok('Different design identities remain distinct even if renamed identically',separate.rows.length===2&&sum(separate.rows)===3);
 ok('Workshop documents omit financial data, printed identities and artwork',!JSON.stringify(designs).includes('9876.54')&&!JSON.stringify(designs).includes('123.45')&&!('images' in designs)&&!designs.heads.includes('Nombre'));
 await click('all');ok('Manual selection can include a draft, with a visible approval warning',B.selection(state).length===4&&new Map(B.countDocument(state).summary).get('Pedidos sin aprobar')==='1');
 await click('none');ok('Clearing selection produces a valid empty count with zero totals',B.countDocument(state).rows.length===0&&new Map(B.countDocument(state).summary).get('Total de prendas')==='0');
 await click('approved');ok('Approved-pending shortcut excludes drafts and all terminal orders',B.selection(state).map(o=>o.id).join(',')==='FIRST,MIDDLE,LATER');
 const other=structuredClone(state);filter('Short');other.profile.id='other';other.orders=other.orders.filter(o=>o.id==='DRAFT');B.selection(other);ok('Changing profile clears prior selection and grouping',B.selection(other).length===0&&new Map(B.countDocument(other).summary).get('Desglose')==='Producto, talla y corte'&&new Map(B.countDocument(other).summary).get('Productos')==='Todos los productos');
 ok('No count, grouping, selection or export projection mutates source orders',JSON.stringify(state)===before);
 fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/workshop-count-checks.json',JSON.stringify({passed:checks.length,checks},null,2));console.log(JSON.stringify({passed:checks.length,area:'workshop-count'}));
})().catch(e=>{console.error(e);process.exitCode=1;});
