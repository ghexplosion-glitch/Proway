const assert=require('node:assert/strict');
async function preparePrint(page){
  // Browser integration test only: mock transfer to avoid real team storage.
  await page.evaluate(()=>{ProwayCollaboration.partsConnected=()=>true;ProwayCollaboration.uploadPart=async(_id,m,file)=>{if(m.size!==file.size)throw Error('Original size changed');};});
  await page.locator('[data-work="impresion_diseno"]').click();
  assert(await page.locator('[data-action="release"]').isDisabled());
  await page.locator('[data-work="armado_diseno"]').click();
  await page.locator('[data-part-action="suggest-all"]').click();
  await page.waitForSelector('[data-part-field="file"]');
  const inputs=await page.locator('[data-part-field="file"]').count();
  for(let i=0;i<inputs;i++){
    const input=page.locator('[data-part-field="file"]').nth(i),id=await input.getAttribute('data-part-id');
    await input.setInputFiles({name:'pieza-'+i+'.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')});
    await page.locator('[data-part-action="download"][data-part-id="'+id+'"]').waitFor({state:'attached'});
  }
  await page.locator('[data-part-action="ready"]').click();
  await page.locator('[data-work="impresion_diseno"][aria-pressed="true"]').waitFor();
  assert(await page.locator('[data-action="release"]').isEnabled());
  const downloadable=page.waitForEvent('download');
  await page.locator('[data-part-action="excel"]').click();const excel=await downloadable;
  assert(excel.suggestedFilename().endsWith('-piezas-impresion.xlsx'));
}
module.exports={preparePrint};
