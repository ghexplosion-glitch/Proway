/* Exercise the same product chooser and expandable options as the customer. */
async function openSection(page,id){
 const ids=await page.locator('#'+id).evaluate(e=>{const list=[];for(let p=e;p;p=p.parentElement)if(p.tagName==='DETAILS'&&p.id)list.unshift(p.id);return list;});
 for(const key of ids){const section=page.locator('#'+key);if(!await section.evaluate(e=>e.open))await section.locator(':scope>summary').click();}
}
async function enablePersonalization(page){const checkbox=page.locator('#pia-person-personalize');if(!await checkbox.isChecked())await checkbox.check();try{await page.locator('#pia-person-name').waitFor({state:'visible',timeout:5000});}catch(error){console.error('PERSONALIZATION STATE',await page.evaluate(()=>{const input=document.getElementById('pia-person-name'),parents=[];for(let p=input;p;p=p.parentElement)parents.push({tag:p.tagName,id:p.id,open:p.open,hidden:p.hidden,display:getComputedStyle(p).display});return {parents,checkbox:document.getElementById('pia-person-personalize')?.checked,editor:document.getElementById('pia-person-form')?.dataset,feedback:document.getElementById('pia-feedback')?.textContent,trace:window.identityEventTrace};}));await page.screenshot({path:require('node:path').resolve(__dirname,'../test-results/personalization-failure.png'),fullPage:true});throw error;}}
async function beginSingle(page){
 await openSection(page,'pia-person-order');await page.locator('[data-person-action="add"]').click();
}
async function addGarment(page,{product='Butarga',cut='Hombre',size='M',qty=1,name='PERSONA DE PRUEBA',color='',design='',notes=''}={}){
 await beginSingle(page);const first=page.locator('[data-person-item]').first();
 for(const [key,value] of Object.entries({product,cut,size}))await first.locator('[data-person-item-field="'+key+'"]').selectOption(value);
 await first.locator('[data-person-item-field="qty"]').fill(String(qty));await enablePersonalization(page);await openSection(page,'pia-person-common');
 for(const [key,value] of Object.entries({name,color,design,notes}))await page.locator('#pia-person-'+key).fill(value);
 await page.locator('#pia-person-form button[type="submit"]').click();
 await page.waitForFunction(()=>document.getElementById('pia-feedback').textContent.includes(' agregado: ')&&!document.getElementById('pia-person-name').value);
}
module.exports={beginSingle,addGarment,openSection,enablePersonalization};
