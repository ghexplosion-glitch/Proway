/* Visual design selection edits the existing draft; order renaming keeps the same folio. */
(() => {
  'use strict';
  let app,active=null;
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalized=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('es-MX');
  const order=s=>s.orders.find(r=>r.id===s.activeOrderId);
  function models(r){
    const list=[{value:'primary',name:'Diseño principal',text:'Diseño principal',images:r.images},...r.additionalDesigns.map(d=>({value:'id:'+d.id,name:d.name,text:d.name,images:d.images}))];
    for(const row of r.rows){const name=row.design.trim();if(ProwayOrderDesigns.primary(name)||ProwayDesignEditor.unassigned(name)||list.some(d=>ProwayOrderDesigns.code(d.name)===ProwayOrderDesigns.code(name)))continue;list.push({value:'code:'+name,name,text:name,images:{front:null,back:null}});}
    list.push({value:'clear',name:'Sin diseño',text:'Sin diseño',images:{front:null,back:null}});
    return list.map(d=>({...d,quantity:r.rows.filter(row=>d.value==='primary'?ProwayOrderDesigns.primary(row.design):ProwayOrderDesigns.code(row.design)===ProwayOrderDesigns.code(d.text)).reduce((n,row)=>n+row.qty,0)}));
  }
  function close(){if(active?.open)active.close();}
  function dialog(title,subtitle,opener){
    close();const el=document.createElement('dialog');el.className='pia-order-tools-dialog';el.innerHTML='<header class="pia-order-tools-header"><div><h2>'+esc(title)+'</h2><p>'+esc(subtitle)+'</p></div><button type="button" data-order-tools-close aria-label="Cerrar">×</button></header><p class="pia-order-tools-error" role="status" aria-live="polite" hidden></p><div class="pia-order-tools-body"></div>';
    document.body.append(el);active=el;el.querySelector('[data-order-tools-close]').onclick=()=>el.close();
    el.addEventListener('close',()=>{if(active===el)active=null;el.remove();if(opener?.id)document.getElementById(opener.id)?.focus({preventScroll:true});});
    el.addEventListener('click',e=>{if(e.target===el){const b=el.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)el.close();}});
    return el;
  }
  function error(el,message){const box=el.querySelector('.pia-order-tools-error');box.hidden=!message;box.textContent=message||'';}
  function ensureEditable(){if(!app.canEditOrder()||app.isBusy())throw Error('Abre un pedido activo con permiso de administración y espera a que termine la tarea actual.');}
  function openName(opener){
    ensureEditable();const s=app.getState(),r=order(s),request={profileId:s.profile.id,orderId:r.id,sourceName:r.name};
    const el=dialog('Editar nombre del pedido',r.id+' · Se conserva el mismo folio.',opener),body=el.querySelector('.pia-order-tools-body');
    body.innerHTML='<form id="pia-order-name-form"><label for="pia-order-name-draft">Nombre del pedido / equipo</label><input id="pia-order-name-draft" name="name" type="text" required maxlength="200" autocomplete="off" value="'+esc(r.name)+'"><p class="pia-order-tools-help">El nuevo nombre aparecerá en los listados y en las próximas exportaciones. Los documentos ya emitidos conservan su versión.</p><div class="pia-order-tools-actions"><button type="submit" class="pia-order-tools-primary">Guardar nombre</button><button type="button" data-name-cancel>Cancelar</button></div></form>';
    body.querySelector('[data-name-cancel]').onclick=()=>el.close();
    body.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const button=body.querySelector('[type=submit]');if(button.disabled)return;button.disabled=true;error(el,'');try{const result=await app.renameOrder({...request,name:body.querySelector('input').value});el.close();app.announce(result.changed?'Nombre del pedido actualizado: '+result.name+'.':'El nombre ya estaba guardado.');}catch(err){if(el.isConnected)error(el,err.message);}finally{if(button.isConnected)button.disabled=false;}});
    el.showModal();const input=body.querySelector('input');input.focus();input.select();
  }
  function openDesign(opener){
    ensureEditable();const s=app.getState(),r=order(s),inputId=opener.dataset.designInputId,input=document.getElementById(inputId);if(!input)throw Error('Abre de nuevo el formulario para elegir su diseño.');
    const batch=inputId==='pia-design-target',form=input.closest('#pia-person-form'),session=form?.dataset.personSession||'',originalValue=input.value;
    const request={profileId:s.profile.id,orderId:r.id},el=dialog('Elegir diseño',batch?'Escribe un nombre, sube una imagen o elige una tarjeta; después aplica a las prendas.':opener.dataset.designScope==='article'?'Este diseño es para este artículo. Guarda la persona al terminar.':'Se usará para esta persona. Guarda la persona al terminar.',opener),body=el.querySelector('.pia-order-tools-body');
    let choices=models(r),uploading=false;const fingerprint=live=>JSON.stringify({images:live.images,additionalDesigns:live.additionalDesigns,codes:models(live).map(d=>d.value)});let source=fingerprint(r);
    const selected=d=>batch?(d.value===originalValue||originalValue.startsWith('code:')&&ProwayOrderDesigns.code(d.text)===ProwayOrderDesigns.code(originalValue.slice(5))):ProwayOrderDesigns.primary(originalValue)?d.value==='primary':ProwayDesignEditor.unassigned(originalValue)?d.value==='clear':ProwayOrderDesigns.code(d.text)===ProwayOrderDesigns.code(originalValue);
    const byName=name=>choices.find(d=>ProwayOrderDesigns.code(d.text)===ProwayOrderDesigns.code(name))||{value:'code:'+name,name,text:name,images:{front:null,back:null}};
    const uploadInputs=(value,name)=>'<div class="pia-picker-uploads">'+['front','back'].map(side=>'<label class="pia-picker-upload"><span>Subir '+(side==='front'?'frente':'espalda')+'</span><input type="file" accept="image/*" data-picker-design="'+esc(value)+'" data-picker-side="'+side+'" aria-label="Subir '+(side==='front'?'frente':'espalda')+' de '+esc(name)+'"></label>').join('')+'</div>';
    body.innerHTML='<label class="pia-order-tools-search" for="pia-visual-design-search">Nombre del diseño · solo referencia<input id="pia-visual-design-search" type="search" autocomplete="off" maxlength="100" placeholder="Ej.: Panteras rojo"></label><button type="button" id="pia-design-use-text" class="pia-order-tools-primary" disabled>Usar este nombre</button><p class="pia-order-tools-help">El nombre del diseño es una referencia. Sube frente y espalda desde tu celular o computadora. Las imágenes se guardan en este pedido; después elige la tarjeta para asignarla.</p><section id="pia-picker-new-upload" hidden><strong></strong>'+uploadInputs('','Diseño nuevo')+'</section><p class="pia-picker-upload-status" role="status" aria-live="polite" hidden></p><div class="pia-visual-design-grid"></div><p data-design-empty hidden>No existe todavía. Puedes usar el nombre o subir su imagen aquí.</p><button type="button" class="pia-order-tools-manage">Ver biblioteca · nombres e imágenes</button>';
    const filter=()=>{
      const name=body.querySelector('#pia-visual-design-search').value.trim(),q=normalized(name);let n=0;
      body.querySelectorAll('.pia-visual-design-card').forEach(card=>{card.hidden=!card.dataset.designSearch.includes(q);if(!card.hidden)n++;});body.querySelector('[data-design-empty]').hidden=n>0;body.querySelector('#pia-design-use-text').disabled=uploading||!name;
      const fresh=body.querySelector('#pia-picker-new-upload'),choice=byName(name),known=choices.some(d=>d.value===choice.value);fresh.hidden=!name||known||choice.value==='clear';fresh.querySelector('strong').textContent='Imagen para '+name;
      fresh.querySelectorAll('input').forEach(x=>{x.dataset.pickerDesign=choice.value;x.setAttribute('aria-label','Subir '+(x.dataset.pickerSide==='front'?'frente':'espalda')+' de '+name);});
    };
    const paint=()=>{body.querySelector('.pia-visual-design-grid').innerHTML=choices.map(d=>'<section class="pia-visual-design-card" data-design-search="'+esc(normalized(d.name))+'" '+(d.value==='clear'?'data-picker-clear':'')+'><button type="button" class="pia-visual-design" data-visual-design="'+esc(d.value)+'" aria-pressed="'+selected(d)+'"><strong>'+esc(d.name)+'</strong>'+(d.value==='clear'?'<span class="pia-visual-design-clear">Quitar la asignación</span>':'<span class="pia-visual-design-images">'+['front','back'].map(side=>'<span>'+(d.images?.[side]?'<img src="'+esc(d.images[side])+'" alt="'+esc(d.name)+' · '+(side==='front'?'Frente':'Espalda')+'">':'<span class="pia-visual-design-placeholder">Imagen pendiente</span>')+'<small>'+(side==='front'?'Frente':'Espalda')+'</small></span>').join('')+'</span>')+'<small>'+d.quantity+' '+(d.quantity===1?'prenda asignada':'prendas asignadas')+'</small>'+(selected(d)?'<span class="pia-visual-design-selected">✓ Elegido</span>':'')+'</button>'+(d.value==='clear'?'':uploadInputs(d.value,d.name))+'</section>').join('');filter();};
    const currentFrame=(checkSource=true)=>{
      ensureEditable();const current=app.getState(),live=order(current),field=document.getElementById(inputId);
      if(!el.isConnected||!el.open||current.profile.id!==request.profileId||live.id!==request.orderId||!field||field.value!==originalValue||(field.closest('#pia-person-form')?.dataset.personSession||'')!==session)throw Error('El pedido o la persona cambió. Cierra y vuelve a elegir su diseño.');
      const latest=fingerprint(live);if(checkSource&&source!==latest){choices=models(live);source=latest;paint();throw Error('Los diseños cambiaron. Revisa las imágenes y elige de nuevo.');}return {current,live,field};
    };
    const apply=choice=>{if(uploading)return;try{
      const {field}=currentFrame();if(!choice)throw Error('Escribe o elige un diseño.');
      if(batch&&!Array.from(field.options).some(o=>o.value===choice.value)){const option=document.createElement('option');option.value=choice.value;option.textContent=choice.name;field.append(option);}
      field.value=batch?choice.value:choice.text;field.dispatchEvent(new Event('change',{bubbles:true}));el.close();app.announce('Diseño elegido: '+choice.name+'. '+(batch?'Revisa las prendas y toca Aplicar.':'Guarda la persona para aplicar el cambio.'));
    }catch(err){error(el,err.message);}};
    body.querySelector('#pia-visual-design-search').addEventListener('input',filter);
    body.querySelector('#pia-design-use-text').onclick=()=>{const name=body.querySelector('#pia-visual-design-search').value.trim();if(!name||name.length>100){error(el,'Escribe de 1 a 100 caracteres.');return;}apply(byName(name));};
    body.querySelector('#pia-visual-design-search').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();body.querySelector('#pia-design-use-text').click();}});
    body.querySelector('.pia-order-tools-manage').onclick=()=>{if(uploading)return;el.close();app.openDesignLibrary();};
    body.addEventListener('click',e=>{const button=e.target.closest('[data-visual-design]');if(button)apply(choices.find(d=>d.value===button.dataset.visualDesign));});
    body.addEventListener('change',async e=>{
      const x=e.target;if(!x.matches('input[data-picker-design]')||uploading)return;const file=x.files?.[0];if(!file)return;
      const status=body.querySelector('.pia-picker-upload-status');
      try{
        const {live}=currentFrame();if(!file.type.startsWith('image/')||file.size>12000000)throw Error('Elige una imagen JPG, PNG o WebP de hasta 12 MB.');
        const design=x.dataset.pickerDesign,side=x.dataset.pickerSide,stage=ProwayDesignEditor.source(live);uploading=true;error(el,'');status.hidden=false;status.textContent='Guardando imagen…';el.querySelector('[data-order-tools-close]').disabled=true;body.querySelectorAll('input,button').forEach(b=>b.disabled=true);
        const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('No se pudo leer la imagen.'));reader.readAsDataURL(file);});
        const image=await ProwayPlatform.optimizeImage(data);currentFrame();
        const result=await app.mutateOrderDesign({...request,source:stage,action:'set-image',designId:design.startsWith('id:')?design.slice(3):design,side,image});
        app.repaint();const current=currentFrame(false).live;choices=models(current);source=fingerprint(current);paint();status.textContent=(side==='front'?'Frente':'Espalda')+' de '+result.name+' guardado. Elige su tarjeta para asignarlo.';app.announce(status.textContent);
      }catch(err){error(el,err.message);status.hidden=true;}
      finally{uploading=false;if(el.isConnected){el.querySelector('[data-order-tools-close]').disabled=false;body.querySelectorAll('input,button').forEach(b=>b.disabled=false);filter();}}
    });
    el.addEventListener('cancel',e=>{if(uploading)e.preventDefault();});paint();el.showModal();
  }
  function bind(bridge){app=bridge;document.getElementById('proway-pedidos-preview').addEventListener('click',e=>{const b=e.target.closest('#pia-rename-order,[data-order-tools-pick]');if(!b||b.disabled)return;try{if(b.id==='pia-rename-order')openName(b);else openDesign(b);}catch(err){app.announce(err.message);}});}
  window.ProwayOrderTools={bind};
})();
