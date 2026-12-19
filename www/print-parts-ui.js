/* Worksheet and original-file handoff. No financial data in workshop exports. */
(function(root){
  'use strict';
  const P=root.ProwayPrintParts,esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const btn=(label,action,attrs='',disabled=false,primary=false)=>'<button type="button" class="'+(primary?'pia-primary':'pia-secondary-button')+'" data-part-action="'+action+'" '+attrs+(disabled?' disabled':'')+'>'+esc(label)+'</button>';
  const attrs=p=>'data-part-id="'+esc(p.id)+'"';
  const rowLabel=r=>r.product+' · '+r.size+' · '+r.cut+' · '+r.qty+' prendas';
  const info=r=>[r.person,r.printed,r.color,r.design||'Diseño principal'].filter(Boolean).join(' · ');
  function queue(orders,area){
    const list=orders.filter(o=>P.queue(o)&&(area!=='armado_diseno'||!P.ready(o)));
    return '<section class="pia-panel"><div class="pia-topline"><h3>'+ (area==='armado_diseno'?'Pendientes de armado':'Cola de impresión')+'</h3><span class="pia-pill">'+list.length+' pedidos</span></div>'+list.map(o=>'<button type="button" class="pia-pending-job" data-open-job="'+esc(o.id)+'" data-open-area="taller" data-open-dept="'+area+'"><strong>'+esc(o.name)+'</strong><small>'+esc(o.id)+' · '+esc(P.status(o))+'</small></button>').join('')+(list.length?'':'<p class="pia-help">No hay pedidos con cotización y diseño aprobados pendientes de impresión.</p>')+'</section>';
  }
  function assembly(o,editable,connected){
    if(!P.queue(o))return '<section class="pia-panel"><h3>Armado de diseño</h3><p>'+esc(o.released?'Este pedido ya pasó a costura.': 'Primero deben aprobarse los datos, la cotización y el diseño.')+'</p></section>';
    const rows=o.rows,parts=P.parts(o),total=P.manifest(o).reduce((s,p)=>s+p.total,0);
    return '<section class="pia-panel pia-part-panel"><div class="pia-topline"><h3>Armado de diseño · '+esc(o.name)+'</h3><span class="pia-pill">'+parts.filter(p=>p.file).length+'/'+parts.length+' archivos</span></div><p>Define las piezas de cada prenda. Las sugerencias son editables; cantidad por prenda multiplica el número de prendas de la fila.</p><p class="pia-help">'+(connected?'Archivos originales privados. Hasta 50 MB por archivo (sin conversión ni reducción).':'Para subir y compartir originales, entra al equipo Proway con internet. Puedes preparar los nombres de las piezas antes.')+'</p>'+
      (editable?btn('Sugerir piezas para todas las prendas','suggest-all','',rows.every(r=>parts.some(p=>p.rowId===r.id))):'')+
      rows.map(r=>{
        const list=parts.filter(p=>p.rowId===r.id),done=list.length&&list.every(p=>p.file);
        return '<details class="pia-part-group" '+(rows.length<=3?'open':'')+'><summary><strong>'+esc(rowLabel(r))+'</strong><small>'+esc(info(r))+' · '+(done?'Archivos completos':list.length+' piezas definidas')+'</small></summary>'+
          list.map(p=>'<div class="pia-part-entry"><div class="pia-part-fields"><label>Parte de la prenda<input type="text" maxlength="80" data-part-field="name" '+attrs(p)+' value="'+esc(p.name)+'" '+(!editable?'disabled':'')+'></label><label>Por prenda<input type="number" min="1" max="100" step="1" data-part-field="units" '+attrs(p)+' value="'+p.units+'" '+(!editable?'disabled':'')+'></label></div><div class="pia-part-file"><span><strong>'+esc(p.file?.name||'Sin archivo')+'</strong><small>'+r.qty*p.units+' piezas en total'+(p.file?' · '+(p.file.size/1048576).toFixed(2)+' MB':'')+'</small></span>'+ (p.file?btn('Descargar original','download',attrs(p)): '')+'</div>'+
            (editable?'<label class="pia-part-upload">'+(p.file?'Reemplazar archivo':'Subir archivo de esta pieza')+'<input type="file" data-part-field="file" '+attrs(p)+' accept=".png,.jpg,.jpeg,.webp,.tif,.tiff,.pdf,.svg,.ai,.eps,.psd,.cdr,.zip" '+(!connected?'disabled':'')+'></label>'+btn('Quitar pieza','remove',attrs(p)): '')+'</div>').join('')+
          (editable?'<div class="pia-part-actions">'+(!list.length?btn('Usar sugerencias','suggest','data-part-row="'+r.id+'"'): '')+btn('Agregar pieza','add','data-part-row="'+r.id+'"')+'</div>':'')+'</details>';
      }).join('')+'<div class="pia-account-line"><span>Piezas físicas totales</span><strong>'+total+'</strong></div>'+
      (editable?btn(o.printReadyAt?'Armado validado ✓':'Validar armado y enviar a impresión','ready','',!P.complete(o)||!!o.printReadyAt,true):'')+'</section>';
  }
  function manifest(o,{download=false,exportable=false}={}){
    const rows=P.manifest(o),total=rows.reduce((s,r)=>s+r.total,0);
    if(!rows.length)return '<p class="pia-help">Aún no se han registrado piezas de producción.</p>';
    return '<section class="pia-panel pia-part-panel"><div class="pia-topline"><h3>Despiece de producción</h3><span class="pia-pill">'+total+' piezas</span></div>'+ (exportable?btn('Exportar piezas a Excel (.xlsx)','excel','',false,true):'')+'<div class="pia-doc-table-wrap"><table class="pia-count-table pia-part-table"><thead><tr><th>Prenda · talla · corte</th><th>Diseño / nombre</th><th>Pieza</th><th>Prendas</th><th>Por prenda</th><th>Total</th><th>Archivo original</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+esc([r.product,r.size,r.cut,r.color].filter(Boolean).join(' · '))+'</td><td>'+esc([r.design,r.person,r.printed].filter(Boolean).join(' · '))+'</td><td>'+esc(r.part)+'</td><td>'+r.qty+'</td><td>'+r.units+'</td><td><strong>'+r.total+'</strong></td><td>'+esc(r.file||'Pendiente')+(download&&r.key?'<br>'+btn('Descargar','download',attrs(P.parts(o)[i])):'')+'</td></tr>').join('')+'</tbody></table></div></section>';
  }
  async function workbook(o){
    const wb=new ExcelJS.Workbook(),sheet=wb.addWorksheet('Piezas de impresión'),rows=P.manifest(o);
    sheet.addRow(['PROWAY · DESPIECE PARA PRODUCCIÓN',o.id]);sheet.addRow(['Cliente',o.name,'Estado',P.status(o)]);sheet.addRow(['Prendas del pedido',o.rows.reduce((s,r)=>s+r.qty,0),'Piezas físicas',rows.reduce((s,r)=>s+r.total,0)]);sheet.addRow([]);
    const heads=['Fila','Prenda','Talla','Corte','Persona','Nombre impreso','Color','Diseño','Cantidad prendas','Pieza','Piezas por prenda','Total piezas','Archivo original','Identificador de archivo','Indicaciones'];sheet.addRow(heads);
    for(const row of rows){const n=sheet.addRow([String(row.rowId),row.product,row.size,row.cut,row.person,row.printed,row.color,row.design,row.qty,row.part,row.units,row.total,row.file,row.key,row.placement]);n.getCell(12).value={formula:'I'+n.number+'*K'+n.number,result:row.total};}
    sheet.columns.forEach((c,i)=>c.width=[19,15,12,14,24,23,18,23,17,23,18,16,36,45,38][i]);sheet.getRow(5).eachCell(c=>{c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF175D45'}};c.font={bold:true,color:{argb:'FFFFFFFF'}};c.alignment={wrapText:true,vertical:'middle'};});sheet.getRow(5).height=32;sheet.views=[{state:'frozen',ySplit:5}];sheet.autoFilter={from:{row:5,column:1},to:{row:Math.max(5,sheet.rowCount),column:15}};
    const totals=wb.addWorksheet('Resumen por pieza'),map=new Map();totals.addRow(['Prenda','Pieza','Total piezas']);for(const r of rows){const k=r.product+'|'+r.part;const a=map.get(k)||[r.product,r.part,0];a[2]+=r.total;map.set(k,a);}for(const a of map.values())totals.addRow(a);totals.addRow(['TOTAL','',rows.reduce((s,r)=>s+r.total,0)]);totals.columns.forEach((c,i)=>c.width=[20,28,18][i]);totals.getRow(1).font={bold:true};totals.getRow(totals.rowCount).font={bold:true};
    return new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  root.ProwayPrintUI={queue,assembly,manifest,workbook};
})(globalThis);
