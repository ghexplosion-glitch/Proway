-- Private original production files, isolated from other apps sharing the project.
insert into storage.buckets(id,name,public,file_size_limit)
values ('proway-print-parts','proway-print-parts',false,52428800)
on conflict(id) do nothing;

create or replace function proway_private.can_access_print_file(object_name text, writing boolean)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from proway_private.members m
    join auth.users u on u.id=m.user_id
    join proway_private.orders o on o.workspace_id=m.workspace_id
    where m.user_id=auth.uid() and m.active and u.email_confirmed_at is not null and not u.is_anonymous
    and object_name ~ '^[a-f0-9-]{36}/[A-Za-z0-9_-]{1,64}/[a-f0-9-]{36}\.(png|jpg|jpeg|webp|tif|tiff|pdf|svg|ai|eps|psd|cdr|zip)$'
    and split_part(object_name,'/',1)=m.workspace_id::text and split_part(object_name,'/',2)=o.order_id
    and (case when writing then m.role in ('admin','diseno') and coalesce(o.data->>'quoteStatus','active')='active'
                and o.data->>'dataOk'='true' and o.data->>'confirmed'='true' and o.data->>'designOk'='true'
                and o.data->>'released'='false' and o.data->>'delivered'='false'
              else m.role in ('admin','diseno') or (m.role in ('costura','consulta') and o.data->>'released'='true'
                and exists(select 1 from jsonb_array_elements(coalesce(o.data->'printParts','[]'::jsonb)) x where x->'file'->>'key'=split_part(object_name,'/',3))) end)
  );
$$;
revoke all on function proway_private.can_access_print_file(text,boolean) from public,anon;
grant execute on function proway_private.can_access_print_file(text,boolean) to authenticated;
create policy proway_print_original_insert on storage.objects for insert to authenticated
with check(bucket_id='proway-print-parts' and proway_private.can_access_print_file(name,true));
create policy proway_print_original_read on storage.objects for select to authenticated
using(bucket_id='proway-print-parts' and proway_private.can_access_print_file(name,false));
-- No update/delete policy: replacement produces a new immutable object.

create or replace function proway_private.validate_print_parts(d jsonb)
returns void language plpgsql immutable set search_path='' as $$
declare parts jsonb=coalesce(d->'printParts','[]'::jsonb); p jsonb; f jsonb;
begin
  if jsonb_typeof(parts)<>'array' then raise exception 'Despiece inválido.';end if;
  if jsonb_array_length(parts)>20000 then raise exception 'Demasiadas piezas en el pedido.';end if;
  for p in select value from jsonb_array_elements(parts) loop
    if jsonb_typeof(p)<>'object' then raise exception 'Pieza inválida.';end if;
    if (select count(*) from jsonb_object_keys(p))<>5 or coalesce(p->>'id','')!~'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
      or jsonb_typeof(p->'rowId') is distinct from 'number' or not exists(select 1 from jsonb_array_elements(d->'rows') r where r->'id'=p->'rowId')
      or jsonb_typeof(p->'name') is distinct from 'string' or length(btrim(p->>'name'))=0 or length(p->>'name')>80
      or jsonb_typeof(p->'units') is distinct from 'number' or coalesce(p->>'units','')!~'^[0-9]{1,3}$' or (p->>'units')::int not between 1 and 100 or not (p?'file') then raise exception 'Pieza o cantidad inválida.';end if;
    f=p->'file';
    if f<>'null'::jsonb then
      if jsonb_typeof(f)<>'object' then raise exception 'Archivo inválido.';end if;
      if (select count(*) from jsonb_object_keys(f))<>3 or coalesce(f->>'key','')!~'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(png|jpg|jpeg|webp|tif|tiff|pdf|svg|ai|eps|psd|cdr|zip)$'
        or jsonb_typeof(f->'name') is distinct from 'string' or length(f->>'name')>250 or f->>'name'!~*'\.(png|jpg|jpeg|webp|tif|tiff|pdf|svg|ai|eps|psd|cdr|zip)$'
        or jsonb_typeof(f->'size') is distinct from 'number' or coalesce(f->>'size','')!~'^[0-9]{1,8}$' or (f->>'size')::int not between 1 and 52428800 then raise exception 'Original de impresión inválido.';end if;
    end if;
  end loop;
  if exists(select 1 from jsonb_array_elements(parts) x group by x->>'id' having count(*)>1)
     or exists(select 1 from jsonb_array_elements(parts) x group by x->'rowId',lower(btrim(x->>'name')) having count(*)>1) then raise exception 'Piezas duplicadas.';end if;
  if d?'printReadyAt' and jsonb_typeof(d->'printReadyAt') is distinct from 'string' then raise exception 'Fecha de armado inválida.';end if;
  if coalesce(d->>'printReadyAt','')<>'' then
    if d->>'printReadyAt'!~'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$' then raise exception 'Fecha de armado inválida.';end if;
    perform (d->>'printReadyAt')::timestamptz;
    if coalesce(d->>'quoteStatus','active')<>'active' or d->>'dataOk'<>'true' or d->>'confirmed'<>'true' or d->>'designOk'<>'true'
      or jsonb_array_length(d->'rows')=0 or exists(select 1 from jsonb_array_elements(parts) z where z->'file'='null'::jsonb)
      or exists(select 1 from jsonb_array_elements(d->'rows') r where not exists(select 1 from jsonb_array_elements(parts) z where z->'rowId'=r->'id')) then raise exception 'Aprueba cotización y diseño y completa los archivos de todas las prendas.';end if;
  end if;
end $$;
revoke all on function proway_private.validate_print_parts(jsonb) from public,anon,authenticated;
-- Require uploaded bytes to exist before a shared file reference can be saved.
create or replace function proway_private.check_print_objects(w uuid, d jsonb)
returns void language plpgsql stable set search_path='' as $$
begin
  if exists(select 1 from jsonb_array_elements(coalesce(d->'printParts','[]'::jsonb)) p where p->'file'<>'null'::jsonb
    and not exists(select 1 from storage.objects s where s.bucket_id='proway-print-parts'
      and s.name=w::text||'/'||(d->>'id')||'/'||(p->'file'->>'key') and s.metadata->>'size'=p->'file'->>'size')) then
    raise exception 'Falta un archivo original en el almacenamiento del equipo. Vuelve a cargarlo.';
  end if;
end $$;
revoke all on function proway_private.check_print_objects(uuid,jsonb) from public,anon,authenticated;

CREATE OR REPLACE FUNCTION proway_private.project_order(d jsonb, r text)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare outdata jsonb; rowsdata jsonb;
begin
  if r='admin' then return d; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',x->'id','product',x->'product','size',x->'size','cut',x->'cut',
    'qty',x->'qty','printed',coalesce(x->'printed','""'::jsonb),'color',coalesce(x->'color','""'::jsonb),
    'design',coalesce(x->'design','""'::jsonb),'placement',coalesce(x->'placement','""'::jsonb),'special','') || case when x ? 'person' then jsonb_build_object('person',x->'person') else '{}'::jsonb end), '[]'::jsonb)
    into rowsdata from jsonb_array_elements(d->'rows') x;
  outdata=jsonb_build_object('id',d->'id','name',d->'name','contact','','phone','','address','',
    'orderDate',d->'orderDate','rows',rowsdata,'images',d->'images','quoteStatus',coalesce(d->'quoteStatus','"active"'::jsonb),'additionalDesigns',coalesce(d->'additionalDesigns','[]'::jsonb),'dataOk',d->'dataOk','confirmed',d->'confirmed',
    'designOk',d->'designOk','paymentOk',d->'paymentOk','startDate',d->'startDate','released',d->'released',
    'sewn',d->'sewn','packed',d->'packed','shipped',d->'shipped','delivered',d->'delivered',
    'advance',0,'advanceDate','','advanceIsr',0,'advanceCfdi',false,'advanceSimulated',false,'advanceRecord',null,
    'payments','[]'::jsonb,'payerType','pending','vatMode','none','source','Pedido compartido','sourceNote','',
    'fiscal',jsonb_build_object('rfc','','name','','cp','','regime','','use','','form','','method',''),
    'shippingQuote',jsonb_build_object('amount',0,'description',''),'plannedCosts',jsonb_build_object('fabric',0,'sewing',0,'shipping',0,'other',0),'quality',coalesce(d->'quality','{"counts":{},"names":false,"design":false,"notes":"","checkedAt":""}'::jsonb),'milestones',coalesce(d->'milestones','{"design":"","sewing":"","packing":"","shipping":""}'::jsonb),'cancellation',case when d->>'quoteStatus'='cancelled' then jsonb_build_object('date',d->'cancellation'->>'date','reason','Administración canceló este pedido') else '{"date":"","reason":""}'::jsonb end,'refunds','[]'::jsonb,'shipment',d->'shipment','showVat',false,'supplier',jsonb_build_object('mode','none','extras','[]'::jsonb));
  if r='envio' then outdata=outdata||jsonb_build_object('address',d->'address','contact',d->'contact','phone',d->'phone'); end if;
  if d ? 'createdAt' then outdata=outdata||jsonb_build_object('createdAt',d->'createdAt');end if;
  if d ? 'designSentAt' then outdata=outdata||jsonb_build_object('designSentAt',d->'designSentAt'); end if;
  if d ? 'printParts' then outdata=outdata||jsonb_build_object('printParts',d->'printParts');end if;
  if d ? 'printReadyAt' then outdata=outdata||jsonb_build_object('printReadyAt',d->'printReadyAt');end if;
  return outdata;
end $function$;

CREATE OR REPLACE FUNCTION proway_private.validate_order(d jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare x jsonb; k text; n numeric; totalrows integer;
begin
  if jsonb_typeof(d)<>'object' or octet_length(d::text)>7000000 then raise exception 'Pedido demasiado grande o inválido.'; end if;
  if coalesce(d->>'id','') !~ '^[A-Za-z0-9_-]{1,64}$' or jsonb_typeof(d->'name') is distinct from 'string' or length(d->>'name') not between 1 and 200 then raise exception 'Identificación inválida.'; end if;
  for k in select jsonb_object_keys(d) loop
    if k<>all(array['id','createdAt','printParts','printReadyAt','designSentAt','name','contact','phone','address','orderDate','rows','images','additionalDesigns','dataOk','confirmed','designOk','advance','advanceDate','advanceIsr','advanceCfdi','advanceSimulated','advanceRecord','payments','payerType','paymentOk','startDate','released','sewn','packed','shipped','delivered','source','sourceNote','vatMode','fiscal','shipment','showVat','supplier','quoteStatus','shippingQuote','plannedCosts','quality','refunds','cancellation','milestones']) then raise exception 'Campo de pedido no permitido: %',k; end if;
  end loop;
  if d ? 'quoteStatus' and (jsonb_typeof(d->'quoteStatus') is distinct from 'string' or coalesce(d->>'quoteStatus','')<>all(array['active','discarded','cancelled'])) then raise exception 'Estado de cotización inválido.'; end if;
  if d ? 'shippingQuote' then
    if jsonb_typeof(d->'shippingQuote') is distinct from 'object' or jsonb_typeof(d->'shippingQuote'->'amount') is distinct from 'number' or (d->'shippingQuote'->>'amount')::numeric not between 0 and 1000000000 or jsonb_typeof(d->'shippingQuote'->'description') is distinct from 'string' or length(d->'shippingQuote'->>'description')>200 then raise exception 'Envío de cotización inválido.'; end if;
    for k in select jsonb_object_keys(d->'shippingQuote') loop if k<>all(array['amount','description']) then raise exception 'Campo de envío cotizado no permitido.'; end if; end loop;
  end if;
  if d ? 'plannedCosts' then
    if jsonb_typeof(d->'plannedCosts') is distinct from 'object' then raise exception 'Costos previstos inválidos.'; end if;
    foreach k in array array['fabric','sewing','shipping','other'] loop
      if jsonb_typeof(d->'plannedCosts'->k) is distinct from 'number' or (d->'plannedCosts'->>k)::numeric not between 0 and 1000000000 then raise exception 'Costo previsto inválido.'; end if;
    end loop;
    for k in select jsonb_object_keys(d->'plannedCosts') loop if k<>all(array['fabric','sewing','shipping','other']) then raise exception 'Campo de costo no permitido.'; end if; end loop;
  end if;
  if d ? 'createdAt' then
    if jsonb_typeof(d->'createdAt') is distinct from 'string' or coalesce(d->>'createdAt','') !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$' then raise exception 'Fecha de alta inválida.';end if;
    perform (d->>'createdAt')::timestamptz;
  end if;
  if d->'shipment' ? 'delivery' then
    if jsonb_typeof(d->'shipment'->'delivery') is distinct from 'object' or coalesce(d->'shipment'->'delivery'->>'method','')<>all(array['personal','paqueteria']) or jsonb_typeof(d->'shipment'->'delivery'->'date') is distinct from 'string' or coalesce(d->'shipment'->'delivery'->>'date','')!~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Comprobante de entrega inválido.';end if;
    perform (d->'shipment'->'delivery'->>'date')::date;
    for k in select jsonb_object_keys(d->'shipment'->'delivery') loop if k<>all(array['method','date']) then raise exception 'Campo de entrega no permitido.';end if;end loop;
    if (d->'shipment'->'delivery'->>'date')::date>(now() at time zone 'America/Mexico_City')::date or coalesce(d->>'orderDate','')<>'' and (d->'shipment'->'delivery'->>'date')::date<(d->>'orderDate')::date then raise exception 'Revisa la fecha de entrega.';end if;
    if d->'shipment'->'delivery'->>'method'='paqueteria' and (not (d->>'shipped')::boolean or coalesce(d->'shipment'->>'date','')='' or (d->'shipment'->'delivery'->>'date')::date<(d->'shipment'->>'date')::date) then raise exception 'Valida la salida antes de confirmar entrega de paquetería.';end if;
  end if;
  foreach k in array array['contact','phone','address','orderDate','advanceDate','startDate','source','sourceNote'] loop
    if jsonb_typeof(d->k) is distinct from 'string' or length(d->>k)>4000 then raise exception 'Dato de pedido inválido: %',k; end if;
  end loop;
  foreach k in array array['dataOk','confirmed','designOk','paymentOk','released','sewn','packed','shipped','delivered','advanceCfdi','advanceSimulated'] loop
    if jsonb_typeof(d->k) is distinct from 'boolean' then raise exception 'Validación inválida: %',k; end if;
  end loop;
  foreach k in array array['orderDate','advanceDate','startDate'] loop
    if d->>k<>'' then
      if (d->>k)!~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Fecha inválida.'; end if;
      perform (d->>k)::date;
    end if;
  end loop;
  foreach k in array array['advance','advanceIsr'] loop
    if jsonb_typeof(d->k) is distinct from 'number' or (d->>k)::numeric not between 0 and 1000000000 then raise exception 'Importe inválido.'; end if;
  end loop;
  if coalesce(d->>'payerType','')<>all(array['pending','PF','PM']) or coalesce(d->>'vatMode','')<>all(array['none','included','added']) then raise exception 'Tipo fiscal inválido.'; end if;
  if jsonb_typeof(d->'rows') is distinct from 'array' or jsonb_array_length(d->'rows')>10000 then raise exception 'Listado inválido.'; end if;
  for x in select value from jsonb_array_elements(d->'rows') loop
    if x ? 'priceMode' then
      if jsonb_typeof(x->'priceMode') is distinct from 'string' or x->>'priceMode'<>all(array['auto','manual','pending'])
        or jsonb_typeof(x->'special') is distinct from 'number'
        or (x->>'priceMode'='pending' and (x->>'special')::numeric<>0) then raise exception 'Precio automático inválido.';end if;
      if (d->>'confirmed')::boolean and x->>'priceMode'='pending' then raise exception 'Completa los precios de venta antes de aprobar la cotización.';end if;
    end if;
    if jsonb_typeof(x->'id') is distinct from 'number' or (x->>'id')::numeric not between 1 and 9007199254740991 or trunc((x->>'id')::numeric)<>(x->>'id')::numeric then raise exception 'Identificador de prenda inválido.'; end if;
    if coalesce(x->>'product','')<>all(array['Butarga','Playera','Short']) or coalesce(x->>'cut','')<>all(array['Hombre','Mujer']) or coalesce(x->>'size','')='' or length(x->>'size')>30 then raise exception 'Prenda, talla o corte inválido.'; end if;
    if jsonb_typeof(x->'qty') is distinct from 'number' or (x->>'qty')::numeric not between 1 and 10000 or trunc((x->>'qty')::numeric)<>(x->>'qty')::numeric then raise exception 'Cantidad inválida.'; end if;
    if x->>'special'<>'' and (jsonb_typeof(x->'special') is distinct from 'number' or (x->>'special')::numeric not between 0 and 1000000000) then raise exception 'Precio inválido.'; end if;
    foreach k in array array['printed','color','design','placement','person'] loop
      if jsonb_typeof(coalesce(x->k,'""'::jsonb))<>'string' or length(coalesce(x->>k,''))>500 then raise exception 'Datos de prenda inválidos.'; end if;
    end loop;
  end loop;
  if (select count(*) from jsonb_array_elements(d->'rows'))<>(select count(distinct row_data->>'id') from jsonb_array_elements(d->'rows') row_data) then raise exception 'Prendas con identificador repetido.'; end if;
  if jsonb_typeof(d->'images') is distinct from 'object' then raise exception 'Diseño inválido.'; end if;
  foreach k in array array['front','back'] loop
    if d->'images'->k is distinct from 'null'::jsonb then
      if length(d->'images'->>k)>3000000 or coalesce(d->'images'->>k,'')!~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$' then raise exception 'Imagen inválida.'; end if;
    end if;
  end loop;
  if d ? 'additionalDesigns' then
    if jsonb_typeof(d->'additionalDesigns') is distinct from 'array' or jsonb_array_length(d->'additionalDesigns')>8 then raise exception 'Puedes agregar hasta 8 diseños adicionales.'; end if;
    for x in select value from jsonb_array_elements(d->'additionalDesigns') loop
      if jsonb_typeof(x) is distinct from 'object' or coalesce(x->>'id','') !~ '^[A-Za-z0-9_-]{1,64}$' or jsonb_typeof(x->'name') is distinct from 'string' or length(trim(x->>'name')) not between 1 and 100 or jsonb_typeof(x->'images') is distinct from 'object' then raise exception 'Diseño adicional inválido.'; end if;
      for k in select jsonb_object_keys(x) loop
        if k<>all(array['id','name','images']) then raise exception 'Campo de diseño no permitido.'; end if;
      end loop;
      foreach k in array array['front','back'] loop
        if x->'images'->k is distinct from 'null'::jsonb then
          if jsonb_typeof(x->'images'->k) is distinct from 'string' or length(x->'images'->>k)>3000000 or coalesce(x->'images'->>k,'')!~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$' then raise exception 'Imagen adicional inválida.'; end if;
        end if;
      end loop;
      if (d->>'designOk')::boolean and x->'images'->>'front' is null and x->'images'->>'back' is null then raise exception 'Agrega las imágenes de todos los diseños antes de aprobar.'; end if;
    end loop;
    if (select count(*) from jsonb_array_elements(d->'additionalDesigns'))<>(select count(distinct item->>'id') from jsonb_array_elements(d->'additionalDesigns') item) then raise exception 'Identificador de diseño repetido.'; end if;
  end if;
  if jsonb_typeof(d->'fiscal') is distinct from 'object' or jsonb_typeof(d->'shipment') is distinct from 'object' or jsonb_typeof(d->'payments') is distinct from 'array' or jsonb_array_length(d->'payments')>1000 then raise exception 'Datos fiscales, pagos o envío inválidos.'; end if;
  foreach k in array array['rfc','name','cp','regime','use','form','method'] loop
    if jsonb_typeof(d->'fiscal'->k) is distinct from 'string' or length(d->'fiscal'->>k)>1000 then raise exception 'Datos fiscales inválidos.'; end if;
  end loop;
  foreach k in array array['carrier','guide','date','eta','status'] loop
    if jsonb_typeof(d->'shipment'->k) is distinct from 'string' or length(d->'shipment'->>k)>500 then raise exception 'Datos de envío inválidos.'; end if;
  end loop;
  if coalesce(d->'shipment'->>'status','')<>all(array['Preparación','Enviado','En tránsito','Incidencia','Entregado']) or jsonb_typeof(d->'shipment'->'events') is distinct from 'array' or jsonb_array_length(d->'shipment'->'events')>1000 then raise exception 'Seguimiento inválido.'; end if;
  foreach k in array array['date','eta'] loop
    if d->'shipment'->>k<>'' then
      if (d->'shipment'->>k)!~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Fecha de envío inválida.'; end if;
      perform (d->'shipment'->>k)::date;
    end if;
  end loop;
  for x in select value from jsonb_array_elements(d->'payments') loop
    if jsonb_typeof(x->'amount') is distinct from 'number' or (x->>'amount')::numeric not between 0 and 1000000000 or jsonb_typeof(x->'retention') is distinct from 'number' or (x->>'retention')::numeric not between 0 and 1000000000 or (x->>'date')!~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Registro de pago inválido.'; end if;
    perform (x->>'date')::date;
  end loop;
  if d ? 'showVat' and jsonb_typeof(d->'showVat')<>'boolean' then raise exception 'Desglose inválido.'; end if;
  if d ? 'supplier' then
    if jsonb_typeof(d->'supplier')<>'object' or coalesce(d->'supplier'->>'mode','')<>all(array['none','added','included']) or jsonb_typeof(d->'supplier'->'extras')<>'array' or jsonb_array_length(d->'supplier'->'extras')>500 then raise exception 'Costos extra inválidos.'; end if;
    for x in select value from jsonb_array_elements(d->'supplier'->'extras') loop
      if coalesce(x->>'type','')<>all(array['Error','Impresión extra']) or coalesce(x->>'product','')<>all(array['Butarga','Playera','Short']) or coalesce(x->>'cut','')<>all(array['Hombre','Mujer']) or coalesce(x->>'size','')='' or length(x->>'size')>30 or jsonb_typeof(x->'qty')<>'number' or (x->>'qty')::numeric not between 1 and 10000 or trunc((x->>'qty')::numeric)<>(x->>'qty')::numeric or jsonb_typeof(x->'cutting')<>'boolean' or length(coalesce(x->>'note',''))>500 then raise exception 'Error o impresión extra inválidos.'; end if;
    end loop;
  end if;
  -- Optional fields preserve the compatibility of saved 1.4 orders.
  if d ? 'cancellation' then
    if jsonb_typeof(d->'cancellation') is distinct from 'object' or jsonb_typeof(d->'cancellation'->'date') is distinct from 'string' or jsonb_typeof(d->'cancellation'->'reason') is distinct from 'string' or length(d->'cancellation'->>'reason')>500 then raise exception 'Cancelación inválida.'; end if;
    if d->'cancellation'->>'date'<>'' then if d->'cancellation'->>'date'!~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Fecha inválida.'; end if;perform (d->'cancellation'->>'date')::date;end if;
    for k in select jsonb_object_keys(d->'cancellation') loop if k<>all(array['date','reason']) then raise exception 'Campo de cancelación inválido.';end if;end loop;
  end if;
  if d->>'quoteStatus'='cancelled' and (not(d ? 'cancellation') or coalesce(d->'cancellation'->>'date','')='' or trim(coalesce(d->'cancellation'->>'reason',''))='') then raise exception 'Indica fecha y motivo de cancelación.';end if;
  if d ? 'refunds' then
    if jsonb_typeof(d->'refunds') is distinct from 'array' or jsonb_array_length(d->'refunds')>1000 then raise exception 'Devoluciones inválidas.';end if;
    for x in select value from jsonb_array_elements(d->'refunds') loop
      if coalesce(x->>'id','')!~ '^[A-Za-z0-9_-]{1,64}$' or jsonb_typeof(x->'amount') is distinct from 'number' or (x->>'amount')::numeric not between 0.01 and 1000000000 or coalesce(x->>'date','')!~ '^\d{4}-\d{2}-\d{2}$' or jsonb_typeof(x->'note') is distinct from 'string' or length(x->>'note')>500 then raise exception 'Devolución inválida.';end if;
      perform (x->>'date')::date;
      for k in select jsonb_object_keys(x) loop if k<>all(array['id','date','amount','note']) then raise exception 'Campo de devolución inválido.';end if;end loop;
    end loop;
    if exists(select 1 from jsonb_array_elements(d->'refunds') refund_item group by refund_item->>'id' having count(*)>1) then raise exception 'Devolución duplicada.';end if;
    select coalesce(sum((refund_item->>'amount')::numeric),0) into n from jsonb_array_elements(d->'refunds') refund_item;
    if n>(case when d->'advanceRecord' is not null and d->'advanceRecord'<>'null'::jsonb and not coalesce((d->'advanceRecord'->>'simulated')::boolean,false) then coalesce((d->'advanceRecord'->>'amount')::numeric,0) else 0 end)+(select coalesce(sum((p->>'amount')::numeric),0) from jsonb_array_elements(d->'payments') p where not coalesce((p->>'simulated')::boolean,false)) then raise exception 'No puedes devolver más dinero del recibido.';end if;
  end if;
  if d ? 'quality' then
    if jsonb_typeof(d->'quality') is distinct from 'object' or jsonb_typeof(d->'quality'->'counts') is distinct from 'object' or jsonb_typeof(d->'quality'->'names') is distinct from 'boolean' or jsonb_typeof(d->'quality'->'design') is distinct from 'boolean' or jsonb_typeof(d->'quality'->'notes') is distinct from 'string' or length(d->'quality'->>'notes')>1000 or jsonb_typeof(d->'quality'->'checkedAt') is distinct from 'string' then raise exception 'Calidad inválida.';end if;
    for k in select jsonb_object_keys(d->'quality') loop if k<>all(array['counts','names','design','notes','checkedAt']) then raise exception 'Campo de calidad inválido.';end if;end loop;
    for k in select jsonb_object_keys(d->'quality'->'counts') loop
      if jsonb_typeof(d->'quality'->'counts'->k) is distinct from 'number' or (d->'quality'->'counts'->>k)::numeric not between 0 and 10000 or trunc((d->'quality'->'counts'->>k)::numeric)<>(d->'quality'->'counts'->>k)::numeric or not exists(select 1 from jsonb_array_elements(d->'rows') quality_row where quality_row->>'id'=k) then raise exception 'Conteo de calidad inválido.';end if;
    end loop;
    if d->'quality'->>'checkedAt'<>'' then
      if d->'quality'->>'checkedAt'!~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Fecha de calidad inválida.';end if;perform (d->'quality'->>'checkedAt')::date;
      if not coalesce((d->>'sewn')::boolean,false) or not coalesce((d->'quality'->>'names')::boolean,false) or not coalesce((d->'quality'->>'design')::boolean,false) or jsonb_array_length(d->'rows')=0 or exists(select 1 from jsonb_array_elements(d->'rows') quality_row where (d->'quality'->'counts'->>(quality_row->>'id'))::numeric is distinct from (quality_row->>'qty')::numeric) then raise exception 'Revisa conteo, nombres y diseño antes de validar calidad.';end if;
    end if;
  end if;
  if d ? 'milestones' then
    if jsonb_typeof(d->'milestones') is distinct from 'object' then raise exception 'Fechas de departamento inválidas.';end if;
    foreach k in array array['design','sewing','packing','shipping'] loop
      if jsonb_typeof(d->'milestones'->k) is distinct from 'string' then raise exception 'Fecha de departamento inválida.';end if;
      if d->'milestones'->>k<>'' then if d->'milestones'->>k!~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Fecha inválida.';end if;perform (d->'milestones'->>k)::date;end if;
    end loop;
    for k in select jsonb_object_keys(d->'milestones') loop if k<>all(array['design','sewing','packing','shipping']) then raise exception 'Campo de fecha inválido.';end if;end loop;
  end if;
  if d->'advanceRecord' ? 'vatMode' and coalesce(d->'advanceRecord'->>'vatMode','')<>all(array['none','added','included']) then raise exception 'IVA del anticipo inválido.';end if;
  for x in select value from jsonb_array_elements(d->'payments') loop if x ? 'vatMode' and coalesce(x->>'vatMode','')<>all(array['none','added','included']) then raise exception 'IVA histórico de pago inválido.';end if;end loop;
  if d->>'quoteStatus'='discarded' and (d->>'startDate'<>'' or (d->>'confirmed')::boolean or (d->>'designOk')::boolean or (d->>'paymentOk')::boolean or (d->>'released')::boolean or (d->>'sewn')::boolean or (d->>'packed')::boolean or (d->>'shipped')::boolean or (d->>'delivered')::boolean or (d->'advanceRecord' is not null and d->'advanceRecord'<>'null'::jsonb and not coalesce((d->'advanceRecord'->>'simulated')::boolean,false) and (coalesce((d->'advanceRecord'->>'amount')::numeric,0)>0 or coalesce((d->'advanceRecord'->>'retention')::numeric,0)>0)) or exists(select 1 from jsonb_array_elements(d->'payments') p where not coalesce((p->>'simulated')::boolean,false) and ((p->>'amount')::numeric>0 or (p->>'retention')::numeric>0))) then raise exception 'Recupera la cotización antes de validarla; los pedidos con cobros o producción iniciada deben conservarse.'; end if;
  if (d->>'dataOk')::boolean and jsonb_array_length(d->'rows')=0 then raise exception 'El pedido debe tener prendas.'; end if;
  if (d->>'confirmed')::boolean and (not (d->>'dataOk')::boolean or d->>'payerType'='pending') then raise exception 'Revisa el pedido y confirma el tipo de cliente antes de confirmar la cotización.'; end if;
  if (d->>'designOk')::boolean and (jsonb_array_length(d->'rows')=0 or
    (d->'images'->>'front' is null and d->'images'->>'back' is null and
      exists(select 1 from jsonb_array_elements(d->'rows') garment where not exists(
        select 1 from jsonb_array_elements(coalesce(d->'additionalDesigns','[]'::jsonb)) artwork
        where lower(trim(artwork->>'name'))=lower(trim(garment->>'design'))
          and (artwork->'images'->>'front' is not null or artwork->'images'->>'back' is not null)))))
    then raise exception 'Agrega las imágenes del diseño asignado a cada prenda antes de aprobar.'; end if;
  -- The dispatch timestamp is optional for older backups and already started orders.
  if d ? 'designSentAt' then
    if jsonb_typeof(d->'designSentAt') is distinct from 'string' then raise exception 'Fecha de envío a diseño inválida.'; end if;
    if d->>'designSentAt'<>'' then
      if d->>'designSentAt'!~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$' then raise exception 'Fecha de envío a diseño inválida.'; end if;
      perform (d->>'designSentAt')::timestamptz;
      if not coalesce((d->>'designOk')::boolean,false) or jsonb_array_length(d->'rows')=0 or exists(select 1 from jsonb_array_elements(d->'rows') garment where lower(trim(garment->>'design'))='sin diseño') then raise exception 'Aprueba y asigna el diseño de cada prenda antes de enviar la tarea.'; end if;
    end if;
  end if;
  if (d->>'paymentOk')::boolean and ((d->>'advance')::numeric<=0 or d->>'advanceDate'='' or (d->>'advanceSimulated')::boolean) then raise exception 'Valida un anticipo real antes de iniciar.'; end if;
  if d->>'startDate'<>'' and not ((d->>'dataOk')::boolean and (d->>'confirmed')::boolean and (d->>'designOk')::boolean and (d->>'paymentOk')::boolean) then raise exception 'Faltan las validaciones de pedido, cotización, diseño o anticipo.'; end if;
  if (d->>'released')::boolean and d->>'startDate'='' then raise exception 'Valida el inicio antes de pasar a costura.'; end if;
  if (d->>'sewn')::boolean and not (d->>'released')::boolean then raise exception 'Diseño debe liberar el pedido a costura.'; end if;
  if (d->>'packed')::boolean and not (d->>'sewn')::boolean then raise exception 'Costura debe validar antes de empacar.'; end if;
  if (d->>'shipped')::boolean and (not (d->>'packed')::boolean or trim(d->>'address')='' or trim(d->'shipment'->>'carrier')='' or trim(d->'shipment'->>'guide')='' or d->'shipment'->>'date'='') then raise exception 'Completa empaque, dirección, paquetería, guía y fecha antes del envío.'; end if;
  if (d->>'delivered')::boolean then
    if d->'shipment'->>'status'<>'Entregado' then raise exception 'Confirma el estado Entregado.';end if;
    if coalesce(d->'shipment'->'delivery'->>'method','')='personal' then
      if not (d->>'dataOk')::boolean or not (d->>'confirmed')::boolean or jsonb_array_length(d->'rows')=0 then raise exception 'Revisa y aprueba el pedido antes de confirmar entrega personal.';end if;
    elsif not (d->>'shipped')::boolean then raise exception 'Registra primero el envío o confirma una entrega personal.';end if;
  end if;
  perform proway_private.validate_print_parts(d);
end $function$;

CREATE OR REPLACE FUNCTION proway_private.save_order_body(w uuid, r text, p jsonb, uid uuid, actor text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare stored proway_private.orders%rowtype; sett proway_private.settings%rowtype; patch jsonb=p->'patch'; expected jsonb=p->'expected'; guards jsonb=coalesce(p->'guards','{}'::jsonb); result jsonb; candidate jsonb; projected jsonb; k text; oid text; conflict boolean=false; resetting boolean=false;
begin
    oid=p->>'orderId'; if coalesce(oid,'')!~ '^[A-Za-z0-9_-]{1,64}$' or patch ? 'id' and patch->>'id'<>oid then raise exception 'Pedido inválido.'; end if;
    select * into stored from proway_private.orders where workspace_id=w and order_id=oid for update;
    if not found then
      if r<>'admin' then raise exception 'Solo administración puede crear pedidos.' using errcode='42501'; end if;
      if coalesce(p->>'baseVersion','0')::bigint<>0 then return jsonb_build_object('conflict',true,'id',oid,'version',0,'data',null); end if;
      if (select count(*) from proway_private.orders where workspace_id=w)>=1000 then raise exception 'Límite de pedidos alcanzado. Archiva y descarga un respaldo.'; end if;
      candidate=patch||jsonb_build_object('id',oid);
      if not (candidate ? 'createdAt') then candidate=candidate||jsonb_build_object('createdAt',to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));end if;
      perform proway_private.validate_order(candidate);
      perform proway_private.check_print_objects(w,candidate);
      insert into proway_private.orders(workspace_id,order_id,data,updated_by) values(w,oid,candidate,uid) returning * into stored;
    else
      if stored.data ? 'createdAt' and patch ? 'createdAt' and patch->'createdAt' is distinct from stored.data->'createdAt' then raise exception 'La fecha de alta no se puede cambiar.';end if;
      projected=proway_private.project_order(stored.data,r);
      resetting=r='diseno' and (patch ? 'images' or patch ? 'additionalDesigns' or patch->'designOk'='false'::jsonb);
      for k in select jsonb_object_keys(patch) loop
        -- Only administration can dispatch. Diseño may clear an assignment when correcting its artwork.
        if k='designSentAt' and r='diseno' and patch->>k='' then
          null;
        elsif r='consulta' or r='diseno' and k<>all(array['images','additionalDesigns','designOk','released','milestones','printParts','printReadyAt']) and not (resetting and k=any(array['startDate','sewn','packed','shipped','delivered','quality']) and (patch->>k=any(array['','false']) or k='quality' and patch->k='{"counts":{},"names":false,"design":false,"notes":"","checkedAt":""}'::jsonb)) or r='costura' and k<>all(array['sewn','milestones']) or r='empaque' and k<>all(array['packed','quality','milestones']) or r='envio' and k<>all(array['shipment','shipped','delivered','milestones']) then raise exception 'Tu departamento no puede modificar este campo: %',k using errcode='42501'; end if;
        if coalesce(projected->k,'null'::jsonb) is distinct from coalesce(expected->k,'null'::jsonb) and projected->k is distinct from patch->k then conflict=true; end if;
      end loop;
      for k in select jsonb_object_keys(guards) loop
        if coalesce(projected->k,'null'::jsonb) is distinct from coalesce(guards->k,'null'::jsonb) then conflict=true; end if;
      end loop;
      if patch ? 'milestones' and r<>'admin' then
        for k in select jsonb_object_keys(patch->'milestones') loop
          if k<>(case r when 'diseno' then 'design' when 'costura' then 'sewing' when 'empaque' then 'packing' when 'envio' then 'shipping' else '' end) and patch->'milestones'->k is distinct from coalesce(stored.data->'milestones'->k,'""'::jsonb) then raise exception 'Tu departamento no puede cambiar esta fecha.' using errcode='42501';end if;
        end loop;
      end if;
      if stored.data->>'quoteStatus'='cancelled' and r<>'admin' then raise exception 'El pedido está cancelado. Consulta a administración.' using errcode='42501';end if;
      if conflict then return jsonb_build_object('conflict',true,'id',oid,'version',stored.version,'data',projected); end if;
      if stored.data->>'quoteStatus'='discarded' and r<>'admin' then raise exception 'La cotización está descartada; administración debe recuperarla.' using errcode='42501'; end if;
      if patch->>'quoteStatus'='discarded' and coalesce(stored.data->>'quoteStatus','active')<>'discarded' then
        if stored.data->>'startDate'<>'' or (stored.data->>'paymentOk')::boolean or (stored.data->>'released')::boolean or (stored.data->>'sewn')::boolean or (stored.data->>'packed')::boolean or (stored.data->>'shipped')::boolean or (stored.data->>'delivered')::boolean or (stored.data->'advanceRecord' is not null and stored.data->'advanceRecord'<>'null'::jsonb and not coalesce((stored.data->'advanceRecord'->>'simulated')::boolean,false) and (coalesce((stored.data->'advanceRecord'->>'amount')::numeric,0)>0 or coalesce((stored.data->'advanceRecord'->>'retention')::numeric,0)>0)) or exists(select 1 from jsonb_array_elements(stored.data->'payments') q where not coalesce((q->>'simulated')::boolean,false) and ((q->>'amount')::numeric>0 or (q->>'retention')::numeric>0)) then raise exception 'Conserva los pedidos con cobros validados o producción iniciada para conciliarlos.'; end if;
      end if;
      candidate=stored.data||patch;
      if patch ? 'designSentAt' and coalesce(patch->>'designSentAt','')<>'' and patch->'designSentAt' is distinct from stored.data->'designSentAt' then
        if r<>'admin' then raise exception 'Solo administración puede enviar la tarea a diseño.' using errcode='42501'; end if;
        if not coalesce((candidate->>'designOk')::boolean,false) or coalesce(candidate->>'quoteStatus','active')<>'active' or coalesce((candidate->>'released')::boolean,false) or coalesce((candidate->>'delivered')::boolean,false) then raise exception 'Aprueba un diseño activo antes de enviar la tarea.';end if;
      end if;
      if r<>'admin' and (candidate->>'delivered')::boolean and candidate->'shipment'->'delivery'->>'method'='personal' and not (candidate->>'packed')::boolean then raise exception 'Envío necesita el empaque validado para confirmar entrega personal.' using errcode='42501';end if;
      if patch ? 'shippingQuote' and patch->'shippingQuote' is distinct from coalesce(stored.data->'shippingQuote','{"amount":0,"description":""}'::jsonb) then
        candidate=candidate||jsonb_build_object('confirmed',false,'paymentOk',false,'startDate','','released',false,'sewn',false,'packed',false,'shipped',false,'delivered',false);
        candidate=jsonb_set(candidate,'{shipment,status}','"Preparación"'::jsonb);
        candidate=candidate||jsonb_build_object('quality','{"counts":{},"names":false,"design":false,"notes":"","checkedAt":""}'::jsonb);
      end if;
      if candidate->>'quoteStatus'='discarded' then candidate=candidate||jsonb_build_object('confirmed',false,'designOk',false,'paymentOk',false); end if;
      if (patch ? 'images' and patch->'images' is distinct from stored.data->'images') or (patch ? 'additionalDesigns' and patch->'additionalDesigns' is distinct from coalesce(stored.data->'additionalDesigns','[]'::jsonb)) then
        candidate=candidate||jsonb_build_object('designOk',false,'startDate','','released',false,'sewn',false,'packed',false,'shipped',false,'delivered',false);
      end if;
      if resetting or (patch ? 'images' and patch->'images' is distinct from stored.data->'images') or (patch ? 'additionalDesigns' and patch->'additionalDesigns' is distinct from coalesce(stored.data->'additionalDesigns','[]'::jsonb)) then candidate=jsonb_set(candidate,'{shipment,status}','"Preparación"'::jsonb); end if;
      if r='diseno' and resetting then candidate=candidate||jsonb_build_object('startDate','','released',false,'sewn',false,'packed',false,'shipped',false,'delivered',false); end if;
      if candidate->'shipment'->>'status'<>'Entregado' then candidate=jsonb_set(candidate,'{shipment}',(candidate->'shipment')-'delivery');end if;
      -- Only the server appends shipment events; client event arrays cannot rewrite history.
      if patch ? 'shipment' then
        candidate=jsonb_set(candidate,'{shipment,events}',stored.data->'shipment'->'events');
        if candidate->'shipment'->>'status' is distinct from stored.data->'shipment'->>'status' then
          candidate=jsonb_set(candidate,'{shipment,events}',(stored.data->'shipment'->'events')||jsonb_build_array(jsonb_build_object('status',candidate->'shipment'->>'status','date',case when candidate->'shipment'->>'status'='Entregado' then coalesce(candidate->'shipment'->'delivery'->>'date',(now() at time zone 'America/Mexico_City')::date::text) when coalesce((stored.data->>'delivered')::boolean,false) and not (candidate->>'delivered')::boolean then (now() at time zone 'America/Mexico_City')::date::text else coalesce(nullif(candidate->'shipment'->>'date',''),(now() at time zone 'America/Mexico_City')::date::text) end)));
        end if;
      end if;
      if patch ? 'rows' and patch->'rows' is distinct from stored.data->'rows' or patch ? 'images' and patch->'images' is distinct from stored.data->'images' or patch ? 'additionalDesigns' and patch->'additionalDesigns' is distinct from coalesce(stored.data->'additionalDesigns','[]'::jsonb) then candidate=candidate||jsonb_build_object('quality','{"counts":{},"names":false,"design":false,"notes":"","checkedAt":""}'::jsonb);end if;
      -- A correction or withdrawal must not leave an old assignment in the design queue.
      if candidate ? 'designSentAt' and (not coalesce((candidate->>'designOk')::boolean,false) or coalesce(candidate->>'quoteStatus','active')<>'active') then
        candidate=jsonb_set(candidate,'{designSentAt}','""'::jsonb);
      end if;
      -- A change in garment content or approved artwork invalidates original files.
      -- Price fields alone do not change the cut files; they do invalidate the print approval.
      if (patch ? 'rows' and (select jsonb_agg(x-'special'-'priceMode' order by ord) from jsonb_array_elements(candidate->'rows') with ordinality t(x,ord))
                       is distinct from (select jsonb_agg(x-'special'-'priceMode' order by ord) from jsonb_array_elements(stored.data->'rows') with ordinality t(x,ord)))
          or (patch ? 'images' and patch->'images' is distinct from stored.data->'images')
          or (patch ? 'additionalDesigns' and patch->'additionalDesigns' is distinct from coalesce(stored.data->'additionalDesigns','[]'::jsonb))
          or (patch->'designOk'='false'::jsonb and stored.data->>'designOk'='true')
          or (patch->'dataOk'='false'::jsonb and stored.data->>'dataOk'='true') then
        candidate=candidate||jsonb_build_object('printParts','[]'::jsonb,'printReadyAt','');
      end if;
      if coalesce(candidate->>'quoteStatus','active')<>'active' or candidate->>'confirmed'<>'true' or candidate->>'dataOk'<>'true' or candidate->>'designOk'<>'true' then
        if candidate?'printReadyAt' then candidate=jsonb_set(candidate,'{printReadyAt}','""'::jsonb);end if;
      end if;
      if patch ? 'printParts' and coalesce(candidate->'printParts','[]'::jsonb) is distinct from coalesce(stored.data->'printParts','[]'::jsonb) then
        if candidate->>'released'='true' or candidate->>'delivered'='true' or (jsonb_array_length(coalesce(candidate->'printParts','[]'::jsonb))>0 and (candidate->>'confirmed'<>'true' or candidate->>'designOk'<>'true' or candidate->>'dataOk'<>'true' or candidate->>'quoteStatus'<>'active')) then raise exception 'Solo se arma un pedido aprobado pendiente de impresión.';end if;
        if coalesce(candidate->>'printReadyAt','')=coalesce(stored.data->>'printReadyAt','') then candidate=jsonb_set(candidate,'{printReadyAt}','""'::jsonb);end if;
      end if;
      if patch->'released'='true'::jsonb and coalesce(stored.data->>'released','false')='false' then
        if coalesce(candidate->>'printReadyAt','')='' then raise exception 'Valida primero el armado y los archivos de impresión.';end if;
      end if;
      if patch->'packed'='true'::jsonb and coalesce((stored.data->>'packed')::boolean,false)=false and coalesce(candidate->'quality'->>'checkedAt','')='' then raise exception 'Valida la revisión de calidad antes de liberar empaque.';end if;
      perform proway_private.validate_order(candidate);
      if patch?'printParts' or patch?'printReadyAt' or patch->'released'='true'::jsonb then perform proway_private.check_print_objects(w,candidate);end if;
      update proway_private.orders set data=candidate,version=version+1,updated_by=uid,updated_at=now() where workspace_id=w and order_id=oid returning * into stored;
    end if;
    insert into proway_private.events(workspace_id,order_id,actor_id,actor,role,action) values(w,oid,uid,actor,r,case when patch->>'quoteStatus'='cancelled' then 'Administración canceló un pedido y conservó los pagos' when patch ? 'refunds' then 'Administración registró o corrigió una devolución' when coalesce(patch->>'designSentAt','')<>'' and coalesce(stored.data->>'designSentAt','')<>'' then 'Administración envió la tarea al taller de diseño' when patch ? 'quality' then 'Se actualizó la revisión de calidad' when patch->>'quoteStatus'='discarded' then 'Administración descartó una cotización no aprobada' when patch->>'quoteStatus'='active' then 'Administración recuperó una cotización' else case r when 'diseno' then 'Diseño actualizó el pedido' when 'costura' then 'Costura validó el pedido' when 'empaque' then 'Empaque validó el pedido' when 'envio' then 'Envío actualizó el seguimiento' else 'Administración actualizó el pedido' end end);
    result=jsonb_build_object('ok',true,'id',oid,'version',stored.version,'data',proway_private.project_order(stored.data,r));
  return result;
end $function$;
