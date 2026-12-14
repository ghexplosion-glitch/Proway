/* Read-only workshop counts and design lists. Never combines or advances orders. */
(() => {
  'use strict';
  const selected=new Set(),heads=['Producto','Talla','Corte','Cantidad','Nombre','Color','Diseño','Indicaciones'];
  const modes={basic:'Producto, talla y corte',color:'También por color',design:'También por diseño y pedido',color_design:'Color, diseño y pedido'};
  const products={Butarga:'Butargas',Playera:'Playeras',Short:'Shorts'},filters={all:'Todos los productos',...products};
  const collator=new Intl.Collator('es-MX',{numeric:true,sensitivity:'base'});
  let scope=null,app,mode='basic',product='all',fullOpen=false;
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const quantity=o=>o.rows.reduce((n,r)=>n+r.qty,0);
  const available=o=>(o.quoteStatus||'active')==='active'&&!o.delivered&&quantity(o)>0;
  function reset(){scope=null;selected.clear();mode='basic';product='all';fullOpen=false;}
  function selection(state){
    const eligible=ProwaySyncCore.orderedOrders(state.orders).filter(available);
    if(scope!==state.profile.id){reset();scope=state.profile.id;for(const o of eligible)if(o.confirmed)selected.add(o.id);}
    const ids=new Set(eligible.map(o=>o.id));for(const id of selected)if(!ids.has(id))selected.delete(id);
    return eligible.filter(o=>selected.has(o.id));
  }
  function status(o){
    if(o.released)return 'Diseño liberado a costura';
    if(o.startDate)return 'Producción iniciada · impresión por validar';
    const pending=[['Pedido por revisar',o.dataOk],['Cotización por aprobar',o.confirmed],['Diseño por aprobar',o.designOk],['Anticipo por validar',o.paymentOk]].filter(([,ready])=>!ready).map(([name])=>name);
    return pending.length?pending.join(' · '):'Listo para validar inicio';
  }
  function snapshot(state){return selection(state).map(o=>({
    id:o.id,name:o.name,status:status(o),images:{...o.images},
    additionalDesigns:structuredClone(o.additionalDesigns||[]),
    data:{heads:[...heads,...(o.rows.some(r=>Object.hasOwn(r,'person'))?['Persona','Personalización']:[])],rows:ProwayPresentation.sorted(o.rows,'size').map(r=>[r.product,r.size,r.cut,r.qty,r.printed||'',r.color||'',r.design||'',r.placement||'',...(o.rows.some(x=>Object.hasOwn(x,'person'))?[r.person||r.printed||'',r.printed?'Con nombre o número':'Sin nombre ni número impreso']:[])]),money:[]}
  }));}
  function batchName(state){const list=selection(state);return list.length?list.map(o=>o.name).join(' + ').slice(0,200):'Seleccionar pedidos';}
  function totals(list){
    const products={Butarga:0,Playera:0,Short:0};
    for(const o of list)for(const r of o.rows)products[r.product]=(products[r.product]||0)+r.qty;
    return {products,total:Object.values(products).reduce((n,q)=>n+q,0)};
  }
  function aggregate(list,breakdown='basic'){
    const color=['color','color_design'].includes(breakdown),design=['design','color_design'].includes(breakdown),groups=new Map();
    const text=x=>String(x||'').trim().replace(/\s+/g,' '),keyText=x=>text(x).toLocaleLowerCase('es-MX');
    for(const [orderIndex,o] of list.entries())for(const r of o.rows){
      const shade=text(r.color)||'Sin color indicado',art=text(r.design)||'Diseño principal';
      // A design belongs to its order. Matching names alone do not prove matching artwork.
      const key=JSON.stringify([r.product,r.size,r.cut,...(color?[keyText(shade)]:[]),...(design?[o.id,r.designId||keyText(art)]:[])]);
      if(!groups.has(key))groups.set(key,{product:r.product,size:r.size,cut:r.cut,color:shade,design:art,order:o.name+' · '+o.id,orderIndex,qty:0});
      groups.get(key).qty+=r.qty;
    }
    const productKey=p=>['Butarga','Playera','Short'].indexOf(p);
    const rows=[...groups.values()].sort((a,b)=>productKey(a.product)-productKey(b.product)||ProwayPresentation.compareSizes(a.size,b.size)||ProwayPresentation.cutKey(a.cut)-ProwayPresentation.cutKey(b.cut)||(color?collator.compare(a.color,b.color):0)||(design?a.orderIndex-b.orderIndex||collator.compare(a.design,b.design):0));
    return {heads:['Producto','Talla','Corte',...(color?['Color']:[]),...(design?['Diseño','Pedido']:[]),'Cantidad'],rows:rows.map(r=>[r.product,r.size,r.cut,...(color?[r.color]:[]),...(design?[r.design,r.order]:[]),r.qty]),money:[]};
  }
  function countDocument(state){
    const list=selection(state).map(o=>({...o,rows:o.rows.filter(r=>product==='all'||r.product===product)})),t=totals(list),unapproved=list.filter(o=>!o.confirmed).length,data=aggregate(list,mode);
    const tables=Object.entries(products).map(([key,title])=>({title,heads:data.heads.slice(1),rows:data.rows.filter(r=>r[0]===key).map(r=>r.slice(1)),money:[]})).filter(t=>t.rows.length);
    return {...data,paperSize:'letter',
      summary:[['Butargas',String(t.products.Butarga)],['Playeras',String(t.products.Playera)],['Shorts',String(t.products.Short)],['Total de prendas',String(t.total)],['Pedidos seleccionados',String(list.length)],['Productos',filters[product]],['Desglose',modes[mode]],...(unapproved?[['Pedidos sin aprobar',String(unapproved)]]:[])],
      extraTables:[{title:'Pedidos incluidos',heads:['Cliente','Folio','Prendas','Cotización'],rows:list.map(o=>[o.name,o.id,quantity(o),o.confirmed?'Aprobada':'Sin aprobar']),money:[]},...tables]
    };
  }
  function countPreview(data,renderTable){
    const tables=(data.extraTables||[]).slice(1),total=data.rows.reduce((n,r)=>n+r.at(-1),0);
    return '<div class="pia-account-line"><span>Total de prendas del conteo</span><strong>'+total+'</strong></div>'+(tables.length?tables.map(t=>'<section class="pia-count-product"><h3>'+esc(t.title)+' · '+t.rows.reduce((n,r)=>n+r.at(-1),0)+' piezas</h3>'+renderTable(t,10000)+'</section>').join(''):renderTable({...data,summary:undefined,extraTables:[]},10000))+(data.extraTables?.[0]?'<details><summary>Totales por pedido · '+data.extraTables[0].rows.length+'</summary>'+renderTable(data.extraTables[0],10000)+'</details>':'');
  }
  function documentData(state){
    const list=selection(state),groups=new Map();
    for(const o of list)for(const r of o.rows){const key=JSON.stringify([r.product,r.size,r.cut]);if(!groups.has(key))groups.set(key,[r.product,r.size,r.cut,0]);groups.get(key)[3]+=r.qty;}
    return ProwayPresentation.withNumbers({heads:['Folio','Cliente',...heads,'Validación',...(list.some(o=>o.rows.some(r=>Object.hasOwn(r,'person')))?['Persona','Personalización']:[])],rows:list.flatMap(o=>ProwayPresentation.sorted(o.rows,'size').map(r=>[o.id,o.name,r.product,r.size,r.cut,r.qty,r.printed||'',r.color||'',r.design||'',r.placement||'',status(o),...(list.some(o=>o.rows.some(x=>Object.hasOwn(x,'person')))?[r.person||r.printed||'',r.printed?'Con nombre o número':'Sin nombre ni número impreso']:[])])),money:[],paperSize:'letter',
      summary:[['Pedidos seleccionados',String(list.length)],['Prendas',String(list.reduce((n,o)=>n+quantity(o),0))]],
      extraTables:[{title:'Pedidos incluidos',heads:['Folio','Cliente','Prendas','Validación'],rows:list.map(o=>[o.id,o.name,quantity(o),status(o)]),money:[]},{title:'Conteo por talla y corte',heads:['Producto','Talla','Corte','Cantidad'],rows:[...groups.values()].sort((a,b)=>ProwayPresentation.compareSizes(a[1],b[1])||ProwayPresentation.cutKey(a[2])-ProwayPresentation.cutKey(b[2])),money:[]}]
    });
  }
  function preview(list,renderTable,renderArt,interactive=false){return list.map(o=>'<details class="pia-design-batch-order" open data-design-batch-preview="'+esc(o.id)+'"><summary>'+esc(o.name)+' · '+o.data.rows.reduce((n,r)=>n+r[3],0)+' prendas</summary><p class="pia-help">'+esc(o.id)+'<br>'+esc(o.status)+'</p>'+renderArt(o)+'<small>Desliza la tabla para ver nombres, colores, diseños e indicaciones.</small>'+renderTable(ProwayPresentation.withNumbers(o.data),10000)+(interactive?'<button type="button" class="pia-secondary-button" data-open-job="'+esc(o.id)+'" data-open-area="taller" data-open-dept="diseño">Abrir este pedido en Diseño</button>':'')+'</details>').join('');}
  function screen(state,renderTable,renderArt){
    const list=selection(state),t=totals(list),data=countDocument(state),count=data.rows.reduce((n,r)=>n+r.at(-1),0),eligible=ProwaySyncCore.orderedOrders(state.orders).filter(available),disabled=list.length?'':'disabled',countDisabled=count?'':'disabled',unapproved=list.filter(o=>!o.confirmed).length;
    return '<section class="pia-panel pia-design-batch"><h3>Conteo general de taller</h3><p>Selecciona pedidos, revisa las piezas y descarga el conteo para taller.</p><small>Se seleccionan al entrar las cotizaciones aprobadas pendientes de entrega. Los pedidos aparecen en orden de llegada. Contar no autoriza ni cambia la producción.</small><div class="pia-batch-actions"><button type="button" data-design-batch-action="approved">Aprobados pendientes</button><button type="button" data-design-batch-action="all">Todos los activos</button><button type="button" data-design-batch-action="none">Quitar selección</button></div><details open><summary>Pedidos disponibles · '+eligible.length+'</summary>'+
      eligible.map(o=>'<label class="pia-check pia-batch-check"><input type="checkbox" data-design-batch-order="'+esc(o.id)+'" '+(selected.has(o.id)?'checked':'')+'><span><strong>'+esc(o.name)+'</strong><small>'+esc(o.id)+' · '+quantity(o)+' prendas · '+(o.confirmed?'Cotización aprobada':'Sin aprobar')+'</small></span></label>').join('')+(eligible.length?'':'<p>No hay pedidos activos con prendas. Agrega o importa un pedido para comenzar.</p>')+'</details><div class="pia-account-line"><span>Pedidos seleccionados</span><strong id="pia-design-batch-count">'+list.length+'</strong></div>'+
      (unapproved?'<p class="pia-notice" id="pia-count-warning">Incluyes '+unapproved+' pedido'+(unapproved===1?'':'s')+' sin cotización aprobada. Es un conteo de consulta; valida cada pedido antes de producir.</p>':'')+
      '<div class="pia-count-totals">'+Object.entries(products).map(([p,label])=>'<div><span>'+label+'</span><strong data-count-product="'+p+'">'+t.products[p]+'</strong></div>').join('')+'<div class="pia-count-grand"><span>Total de prendas</span><strong id="pia-design-batch-total">'+t.total+'</strong></div></div><small>Una playera y un short cuentan como 2 piezas. Se suma Cantidad, no personas ni etiquetas.</small><div class="pia-field"><label for="pia-count-product">Producto a revisar y exportar</label><select id="pia-count-product">'+Object.entries(filters).map(([key,label])=>'<option value="'+key+'" '+(product===key?'selected':'')+'>'+label+'</option>').join('')+'</select></div><div class="pia-field"><label for="pia-count-breakdown">Desglosar conteo</label><select id="pia-count-breakdown">'+Object.entries(modes).map(([key,label])=>'<option value="'+key+'" '+(mode===key?'selected':'')+'>'+label+'</option>').join('')+'</select></div><p class="pia-count-scope" id="pia-count-export-total">'+count+' piezas para exportar · '+filters[product]+'</p>'+
      (mode.includes('design')?'<small>Cada diseño conserva su pedido de origen para evitar mezclar imágenes diferentes con el mismo nombre.</small>':'')+
      '<div class="pia-doc-actions"><button type="button" class="pia-secondary-button" data-design-batch-action="count-preview" '+countDisabled+'>Vista previa del conteo</button><button type="button" class="pia-primary" data-design-batch-action="count-pdf" '+countDisabled+'>Imprimir solo el conteo · PDF Carta</button><button type="button" class="pia-secondary-button" data-design-batch-action="count-excel" '+countDisabled+'>Excel del conteo</button></div><small>Solo conteo: sin precios, nombres impresos ni imágenes. Excel incluye una hoja por producto y se puede importar en Google Sheets.</small></section>'+
      (list.length?'<section class="pia-panel pia-count-table"><h3>Solo conteo por producto</h3><small>De menor a mayor dentro de cada producto; Hombre y Mujer separados.</small>'+countPreview(data,renderTable)+(count?'':'<p class="pia-notice">Los pedidos seleccionados no tienen '+esc(filters[product].toLowerCase())+'. Elige otro producto.</p>')+'</section>':'<p class="pia-notice">Selecciona al menos un pedido para ver su conteo.</p>')+
      '<details class="pia-panel" id="pia-design-batch-full" '+(fullOpen?'open':'')+'><summary>Listados e imágenes para Diseño</summary><p>Consulta nombres, indicaciones e imágenes de los mismos pedidos seleccionados.</p><button type="button" class="pia-secondary-button" data-design-batch-action="pending">Seleccionar solo diseño pendiente</button><button type="button" class="pia-primary" data-design-batch-action="preview" '+disabled+'>Revisar listado conjunto</button><div class="pia-doc-actions"><button type="button" class="pia-secondary-button" data-design-batch-action="pdf" '+disabled+'>PDF Carta para Diseño</button><button type="button" class="pia-secondary-button" data-design-batch-action="excel" '+disabled+'>Excel con nombres y diseños</button></div><small>La impresión se libera por pedido tras sus validaciones. Excel conserva la hoja de nombres para copiar y las imágenes por cliente.</small>'+preview(snapshot(state),renderTable,renderArt,true)+'</details>';
  }
  function bind(bridge){
    app=bridge;const root=document.getElementById('proway-pedidos-preview');
    root.addEventListener('toggle',e=>{if(e.target.id==='pia-design-batch-full'&&e.target.isConnected)fullOpen=e.target.open;},true);
    root.addEventListener('change',e=>{const x=e.target;if(x.id==='pia-count-product'){if(Object.hasOwn(filters,x.value))product=x.value;app.repaint();return;}if(x.id==='pia-count-breakdown'){if(Object.hasOwn(modes,x.value))mode=x.value;app.repaint();return;}if(!x.dataset.designBatchOrder)return;selection(app.getState());if(x.checked)selected.add(x.dataset.designBatchOrder);else selected.delete(x.dataset.designBatchOrder);app.repaint();});
    root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled||!b.dataset.designBatchAction)return;const action=b.dataset.designBatchAction;
      try{if(['all','approved','pending','none'].includes(action)){const state=app.getState();selection(state);selected.clear();if(action!=='none')for(const o of state.orders)if(available(o)&&(action==='all'||action==='approved'&&o.confirmed||action==='pending'&&!o.released))selected.add(o.id);app.repaint();}else if(action==='count-preview')app.openDocument('conteo_taller');else if(action.startsWith('count-'))await app.exportDocument('conteo_taller',action.slice(6));else if(action==='preview')app.openDocument('diseno_lote');else await app.exportDocument('diseno_lote',action);}catch(err){app.announce(err.message);}
    });
  }
  window.ProwayDesignBatch={selection,snapshot,document:documentData,countDocument,countPreview,aggregate,totals,batchName,preview,screen,bind,reset};
})();
