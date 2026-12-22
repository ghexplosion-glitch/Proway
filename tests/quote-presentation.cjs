const assert=require('node:assert/strict'),P=require('../www/quote-presentation.js'),C=require('../www/collaboration-core.js');
let passed=0;const ok=(label,value)=>{assert(value,label);passed++;};
const b=P.normalizeBrand({name:' Proway ',rfc:'test010101xxx',address:'Dirección de prueba',phone:'3312345678',website:'proway.com.mx'});
ok('RFC and website normalize without adding tax regime',b.rfc==='TEST010101XXX'&&b.website==='https://proway.com.mx'&&!Object.hasOwn(b,'regime'));
ok('Customer brand profile validates',P.validBrand(b));
ok('Unsafe website cannot become a customer link',!P.validBrand({...b,website:'javascript:alert(1)'}));
ok('Credential-bearing web links are refused',!P.validBrand({...b,website:'https://user:secret@example.test'}));
ok('Invalid RFC is not silently accepted',!P.validBrand({...b,rfc:'BAD'}));
ok('Customer details exclude internal tax regime',!JSON.stringify(P.brandRows(b)).includes('626')&&!JSON.stringify(P.brandRows(b)).includes('regime'));
ok('Quote date keeps the exact local calendar day',P.dateText('2026-11-10')==='10/11/2026');
ok('Invalid calendar dates are refused',!P.dayValid('2026-02-30')&&!P.dayValid('2026-13-01'));
const rev={name:'Equipo',data:{summary:[['Fecha de cotización','2026-11-09'],['RFC',b.rfc]]},issuedAt:'2026-11-11T01:00:00.000Z'};
ok('Chosen quote date takes precedence over export time',P.revisionDay(rev,'2026-11-10')==='2026-11-09');
ok('Legacy document dates use Mexico calendar time',P.revisionDay({data:{},issuedAt:'2026-11-11T01:00:00.000Z'},'2026-11-11')==='2026-11-10');
ok('Legacy issuer regime does not leak into new presentation',P.brandFromRevision({data:{summary:[['Emisor','Persona física en RESICO (626)']]}},b).name==='Proway');
ok('Design changes create a different document fingerprint',P.fingerprint({...rev,images:{front:'a',back:null}})!==P.fingerprint({...rev,images:{front:'b',back:null}}));
ok('Business profile participates in admin settings synchronization',C.settings({quoteBrand:b}).quoteBrand.rfc===b.rfc);
ok('Legacy states omit a new private profile until configured',!Object.hasOwn(C.settings({}),'quoteBrand'));
const restricted=C.stateFrom({orders:[{id:'C1',rows:[]}],quoteBrand:b},{role:'costura',bases:{C1:{data:{id:'C1',rows:[]}}},pending:{},settingsBase:{data:{quoteBrand:b}},userId:'STAFF'});
ok('Department state does not contain private business contact details',!Object.hasOwn(restricted,'quoteBrand'));
const quote=advance=>({source:'cotizacion',quote:{advance,balance:1000-advance}});
ok('An unpaid quote remains Cotización',P.documentTitle(quote(0))==='Cotización'&&!P.isCollectionNote(quote(0)));
ok('Any real partial payment changes the title',P.documentTitle(quote(0.01))==='Nota de cobro'&&P.isCollectionNote(quote(500)));
ok('Fully paid order keeps Nota de cobro',P.documentTitle(quote(1000))==='Nota de cobro'&&P.isCollectionNote(quote(1000)));
ok('Zero balance alone cannot turn a free or unapproved quote into a collection note',P.documentTitle({source:'cotizacion',quote:{advance:0,balance:0}})==='Cotización');
ok('Quick quote and unrelated reports keep their labels',P.documentTitle({source:'cotizacion_rapida',quote:{advance:100}})==='Cotización'&&P.documentTitle({source:'pedido',quote:{advance:100}},'Pedido del cliente')==='Pedido del cliente');
ok('Historical snapshots use their own payment amounts',P.documentTitle(quote(0))==='Cotización'&&P.documentTitle(quote(500))==='Nota de cobro');
ok('Paid note total label changes only on display',P.summaryLabel(quote(1000),'Total de la cotización')==='Total del pedido'&&P.summaryLabel(quote(0),'Total de la cotización')==='Total de la cotización'&&P.summaryLabel(quote(1000),'Anticipo y pagos recibidos')==='Anticipo y pagos recibidos');
// Generate actual PDF and XLSX files using the same offline vendors as the app.
async function checkExports(){
 const fs=require('node:fs'),path=require('node:path');
 const logo='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'../www/logo.png')).toString('base64');
 global.jspdf=require('../www/vendor/jspdf.umd.min.js');
 require('../www/vendor/jspdf.plugin.autotable.min.js').applyPlugin(global.jspdf.jsPDF);
 global.ExcelJS=require('../www/vendor/exceljs.min.js');
 global.window={};global.ProwayQuotePresentation=P;
 global.document={getElementById:()=>({naturalWidth:450,naturalHeight:143}),createElement:()=>({getContext:()=>({drawImage(){}}),toDataURL:()=>logo})};
 require('../www/platform.js');
 for(const amount of [0,500,1000]){
  const title=amount>0?'Nota de cobro':'Cotización',totalLabel=amount>0?'Total del pedido':'Total de la cotización';
  const q={...quote(amount).quote,id:'C1',name:'Cliente de prueba',contact:'',payerType:'PF',showVat:false,images:{front:null,back:null},rows:[{product:'Butarga',size:'M',cut:'Hombre',qty:2,price:500,amount:1000}],tax:{subtotal:1000,total:1000,retention:0,net:1000,iva:0,payerType:'PF',mode:'none'}};
  const revision={source:'cotizacion',client:'C1',name:q.name,version:1,issuedAt:'2026-12-22T12:00:00Z',quote:q,data:{heads:['Producto','Talla','Corte','Cantidad','Precio final','Importe'],rows:[['Butarga','M','Hombre',2,500,1000]],money:[4,5],summary:[['Total de la cotización',1000],['Anticipo y pagos recibidos',amount],['Saldo a pagar',1000-amount]]}};
  const before=JSON.stringify(revision),pdf=await window.ProwayPlatform.pdf(revision,null,'Cotización'),pdfText=Buffer.from(await pdf.arrayBuffer()).toString('latin1');
  ok('PDF title matches payments '+amount,pdfText.includes('('+title+')'));
  ok('PDF total label matches payments '+amount,pdfText.includes('('+totalLabel+')'));
  const xlsx=await window.ProwayPlatform.excel(revision,'Cotización'),wb=new ExcelJS.Workbook();await wb.xlsx.load(await xlsx.arrayBuffer());
  const sheet=wb.getWorksheet('Documento'),rows=sheet.getSheetValues(),total=rows.find(r=>r?.[1]===totalLabel),paid=rows.find(r=>r?.[1]==='Anticipo y pagos recibidos'),saldo=rows.find(r=>r?.[1]==='Saldo a pagar');
  ok('Excel title matches payments '+amount,sheet.getCell('C1').value===title);
  ok('Excel amounts and recalculating formulas preserved '+amount,total?.[2].result===1000&&total[2].formula.includes('SUM(F')&&paid?.[2]===amount&&(saldo?.[2].result??0)===1000-amount&&saldo[2].formula===('MAX(0,B'+rows.indexOf(total)+'-B'+rows.indexOf(paid)+')'));
  ok('Document generation never edits the snapshot '+amount,JSON.stringify(revision)===before);
 }
}
checkExports().then(()=>console.log(JSON.stringify({area:'quote-presentation',passed}))).catch(err=>{console.error(err);process.exitCode=1;});
