/* Pure synchronization rules. Shared by the app and meaningful offline tests. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ProwaySyncCore=factory();})(globalThis,function(){
  'use strict';
  const settingKeys=['basePrice','productPrices','cutPrice','rates','shortCosts','issuer','calendar','isrControl','designs','expenses','quoteBrand'];
  // JSONB may return object keys in a different order. Order is meaningful only in arrays.
  function equal(a,b){
    if(a===b||(a==null&&b==null))return true;
    if(a==null||b==null||typeof a!=='object'||typeof b!=='object')return false;
    if(Array.isArray(a)||Array.isArray(b)){
      if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)return false;
      for(let i=0;i<a.length;i++)if(!equal(a[i],b[i]))return false;
      return true;
    }
    const keys=Object.keys(a).filter(k=>a[k]!==undefined),other=Object.keys(b).filter(k=>b[k]!==undefined);
    return keys.length===other.length&&keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
  }
  const clone=x=>structuredClone(x);
  function validCreatedAt(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;}
  function entryTime(order){if(validCreatedAt(order.createdAt))return Date.parse(order.createdAt);const day=order.orderDate;if(typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day+'T12:00:00Z'))&&new Date(day+'T12:00:00Z').toISOString().slice(0,10)===day)return Date.parse(day+'T12:00:00Z');return null;}
  function orderedOrders(orders){return orders.map((order,index)=>({order,index,time:entryTime(order)})).sort((a,b)=>{
    if(a.time!==b.time){if(a.time===null)return -1;if(b.time===null)return 1;return a.time-b.time;}
    if(a.time!==null)return String(a.order.id).localeCompare(String(b.order.id),'en',{numeric:true});
    return a.index-b.index;
  }).map(x=>x.order);}
  const orderDefaults={printParts:[],printReadyAt:'',designSentAt:'',quoteStatus:'active',shippingQuote:{amount:0,description:''},plannedCosts:{fabric:0,sewing:0,shipping:0,other:0},cancellation:{date:'',reason:''},refunds:[],quality:{counts:{},names:false,design:false,notes:'',checkedAt:''},milestones:{design:'',sewing:'',packing:'',shipping:''}};
  function normalizeOrder(o){return {...clone(orderDefaults),...o,additionalDesigns:o.additionalDesigns||[]};}
  function settings(state){return Object.fromEntries(settingKeys.filter(k=>!['productPrices','quoteBrand'].includes(k)||state[k]!==undefined).map(k=>[k,clone(state[k]??(['designs','expenses'].includes(k)?[]:null))]));}
  function difference(data,base){const patch={},expected={};for(const k of Object.keys(data)){if(k==='additionalDesigns'&&equal(data[k]??[],base?.[k]??[]))continue;if(Object.hasOwn(orderDefaults,k)&&equal(data[k]??orderDefaults[k],base?.[k]??orderDefaults[k]))continue;if(!equal(data[k],base?.[k])){patch[k]=clone(data[k]);expected[k]=clone(base?.[k]??null);}}return {patch,expected};}
  function guardsFor(patch,base){
    const guards={};if(!base)return guards;
    const critical=['rows','images','additionalDesigns','name','orderDate','dataOk','confirmed','designOk','designSentAt','paymentOk','advance','advanceDate','advanceIsr','advanceRecord','payments','payerType','vatMode','startDate','quoteStatus','shippingQuote','refunds','cancellation'];
    let keys=[];
    if(critical.some(k=>Object.hasOwn(patch,k)))keys=['dataOk','confirmed','designOk','designSentAt','paymentOk','startDate','released','sewn','packed','shipped','delivered','quoteStatus','shippingQuote','advanceRecord','payments','refunds','cancellation','quality'];
    else if(['released','sewn','packed','shipped','delivered','shipment','quality','milestones'].some(k=>Object.hasOwn(patch,k)))keys=['rows','images','additionalDesigns','designOk','designSentAt','startDate','released','sewn','packed','shipped','delivered','quoteStatus','shippingQuote','refunds','cancellation','quality'];
    if(Object.hasOwn(patch,'designSentAt'))keys=[...keys,'rows','images','additionalDesigns'];
    if(['printParts','printReadyAt','released','rows','images','additionalDesigns','designOk','confirmed','dataOk','quoteStatus','startDate','paymentOk'].some(k=>Object.hasOwn(patch,k)))keys=[...keys,'printParts','printReadyAt','rows','images','additionalDesigns','dataOk','confirmed','designOk','startDate','paymentOk','released','quoteStatus','delivered'];
    if(['shipped','delivered'].some(k=>Object.hasOwn(patch,k))||patch.shipment&&patch.shipment.status!==base.shipment?.status)keys=[...keys,'address','contact','phone'];
    for(const k of keys)if(!Object.hasOwn(patch,k))guards[k]=clone(base[k]??null);
    return guards;
  }
  function pending(id,data,base,old,uuid){
    const diff=difference(data,base?.data);if(!Object.keys(diff.patch).length)return null;
    if(old?.operationId&&old?.patch&&equal(old.desired,data))return clone(old);
    return {operationId:uuid(),baseVersion:base?.version||0,expected:diff.expected,patch:diff.patch,
      guards:id==='settings'?{}:guardsFor(diff.patch,base?.data),desired:clone(data)};
  }
  // An edit can be saved locally after a pull starts. Validate it against
  // the returned server fields using the same optimistic checks as a write.
  function pullConflict(op,remote){
    if(!op)return false;
    if(op.baseVersion===0)return Object.keys(difference(op.desired,remote).patch).length>0;
    return Object.keys(op.patch||{}).some(k=>!equal(remote?.[k]??null,op.expected?.[k]??null)&&!equal(remote?.[k],op.patch[k]))||Object.keys(op.guards||{}).some(k=>!equal(remote?.[k]??null,op.guards[k]??null));
  }
  function prepare(meta,state,uuid){
    const next=clone(meta);next.pending={};
    for(const data of state.orders){const q=pending(data.id,data,next.bases[data.id],meta.pending?.[data.id],uuid);if(q)next.pending[data.id]=q;}
    if(meta.role==='admin'){const q=pending('settings',settings(state),next.settingsBase,meta.pending?.settings,uuid);if(q)next.pending.settings=q;}
    return next;
  }
  function rebase(current,comparison,remote){
    if(!current)return clone(remote);const result=clone(remote);
    // Normalized legacy defaults are not local edits. A remote named design
    // must replace the empty list introduced only by normalizeOrder().
    for(const k of Object.keys(current)){
      const baseline=k==='additionalDesigns'?(comparison?.[k]??[]):Object.hasOwn(orderDefaults,k)?(comparison?.[k]??orderDefaults[k]):comparison?.[k];
      if(!equal(current[k],baseline)&&!equal(current[k],remote[k]))result[k]=clone(current[k]);
    }
    return result;
  }
  function stateFrom(baseState,meta){
    const state=clone(baseState),existing=new Map(state.orders.map(o=>[o.id,o]));
    const ids=new Set([...Object.keys(meta.bases),...Object.keys(meta.pending).filter(k=>k!=='settings')]);
    const previous=[...existing.keys()].filter(id=>ids.has(id));
    state.orders=orderedOrders([...new Set([...previous,...ids])].map(id=>clone(meta.pending[id]?.desired||meta.bases[id]?.data||existing.get(id))).filter(Boolean));
    if(!state.orders.length)state.orders=baseState.orders;
    state.orders=state.orders.map(normalizeOrder);
    if(!state.orders.some(o=>o.id===state.activeOrderId))state.activeOrderId=state.orders[0]?.id;
    if(meta.role==='admin'){const selectedSettings=meta.pending.settings?.desired||meta.settingsBase?.data||settings(state);Object.assign(state,clone(selectedSettings));if(!Object.hasOwn(selectedSettings,'productPrices'))delete state.productPrices;}
    else{delete state.quoteBrand;state.basePrice=0;state.productPrices={Butarga:null,Playera:null,Short:null};state.cutPrice=0;state.rates=[];state.shortCosts={};state.designs=[];state.expenses=[];state.issuer={name:'',rfc:'',cp:'',regime:'626 · Régimen Simplificado de Confianza',legalType:'PF'};state.isrControl={month:new Date().toISOString().slice(0,7),external:{}};if(meta.settingsBase?.data?.calendar)state.calendar=clone(meta.settingsBase.data.calendar);state.jobs=[];state.revisions=[];state.exportsMade=[];}
    state.profile={id:meta.userId,name:meta.displayName||'Proway'};
    if(meta.events)state.activity=meta.events.map(e=>({client:e.client||state.orders[0].id,action:(e.actor?e.actor+' · ':'')+e.action,time:e.time,section:'equipo'}));
    return state;
  }
  return {equal,clone,settings,difference,guardsFor,prepare,rebase,pullConflict,stateFrom,orderDefaults,normalizeOrder,validCreatedAt,entryTime,orderedOrders};
});

