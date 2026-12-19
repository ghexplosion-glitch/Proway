/* Production-piece manifest. Original files are stored privately, never rasterized. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ProwayPrintParts=factory();})(globalThis,function(){
  'use strict';
  const MAX_FILE=50*1024*1024,MAX_PARTS=20000;
  const extension=/\.(png|jpe?g|webp|tiff?|pdf|svg|ai|eps|psd|cdr|zip)$/i;
  const idPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
  const validKey=k=>typeof k==='string'&&idPattern.test(k.slice(0,36))&&extension.test(k.slice(36))&&/^\.[a-z]+$/.test(k.slice(36));
  const names={Butarga:['Frente','Espalda','Puente'],Playera:['Frente','Espalda','Manga derecha','Manga izquierda','Cuello','Cubrecostura'],Short:['Frente','Espalda']};
  const approved=o=>(o.quoteStatus||'active')==='active'&&!!o.rows?.length&&!!o.dataOk&&!!o.confirmed&&!!o.designOk;
  const queue=o=>approved(o)&&!o.released&&!o.delivered;
  const parts=o=>o.printParts||[];
  function validFile(f){return f===null||!!f&&Object.keys(f).length===3&&validKey(f.key)&&typeof f.name==='string'&&f.name.length>0&&f.name.length<=250&&extension.test(f.name)&&Number.isSafeInteger(f.size)&&f.size>0&&f.size<=MAX_FILE;}
  function valid(o){
    if(!Array.isArray(parts(o))||parts(o).length>MAX_PARTS)return false;
    const rows=new Set((o.rows||[]).map(r=>r.id)),ids=new Set(),labels=new Set();
    for(const p of parts(o)){
      if(!p||Object.keys(p).length!==5||typeof p.id!=='string'||!idPattern.test(p.id)||ids.has(p.id)||!rows.has(p.rowId)||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||!Number.isInteger(p.units)||p.units<1||p.units>100||!validFile(p.file))return false;
      const label=p.rowId+'|'+p.name.trim().toLocaleLowerCase('es-MX');if(labels.has(label))return false;labels.add(label);ids.add(p.id);
    }
    return true;
  }
  const complete=o=>{
    if(!o.rows?.length||!valid(o))return false;
    const covered=new Set();for(const p of parts(o)){if(!p.file)return false;covered.add(p.rowId);}
    return o.rows.every(r=>covered.has(r.id));
  };
  const ready=o=>approved(o)&&!!o.printReadyAt&&complete(o);
  const canRelease=o=>queue(o)&&ready(o)&&!!o.startDate&&!!o.paymentOk;
  const status=o=>o.released?'Impresión validada':!approved(o)?'Pendiente de cotización o diseño':ready(o)?(o.startDate&&o.paymentOk?'Lista para impresión':'Archivos listos · falta inicio/anticipo'):'Pendiente de armado de piezas';
  function suggest(o,row,uuid){
    if(parts(o).some(p=>p.rowId===row.id))return [];
    return (names[row.product]||[]).map(name=>({id:uuid(),rowId:row.id,name,units:1,file:null}));
  }
  function fileMeta(file,uuid){if(!file||!file.size||file.size>MAX_FILE||!extension.test(file.name)||file.name.length>250)throw Error('Elige un archivo de producción permitido de hasta 50 MB (PNG, JPG, TIFF, PDF, SVG, AI, EPS, PSD, CDR o ZIP).');return {key:uuid()+file.name.match(extension)[0].toLowerCase(),name:file.name,size:file.size};}
  function manifest(o){
    const rowMap=new Map((o.rows||[]).map(r=>[r.id,r]));
    return parts(o).map(p=>{const r=rowMap.get(p.rowId);if(!r)throw Error('La prenda cambió. Revisa el armado.');return {rowId:r.id,product:r.product,size:r.size,cut:r.cut,person:r.person||'',printed:r.printed||'',color:r.color||'',design:r.design||'Diseño principal',qty:r.qty,part:p.name,units:p.units,total:r.qty*p.units,file:p.file?.name||'',key:p.file?.key||'',placement:r.placement||''};});
  }
  return {MAX_FILE,MAX_PARTS,names,approved,queue,parts,valid,complete,ready,canRelease,status,suggest,fileMeta,manifest,validKey};
});
