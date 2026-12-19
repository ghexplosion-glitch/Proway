-- Synthetic isolated workflow tests (transaction rolled back).
begin;
do $test$
declare w uuid:=gen_random_uuid();d jsonb;parts jsonb;f jsonb;res jsonb;stamp text:='2026-12-19T15:30:00.000Z';rejected boolean;
begin
  d='{"id":"TEST","name":"Synthetic design client","contact":"","phone":"","address":"","orderDate":"","rows":[{"id":1,"product":"Butarga","size":"M","cut":"Hombre","qty":2,"printed":"Test","color":"Azul","design":"Azul","placement":"","special":""}],"images":{"front":"data:image/png;base64,aGVsbG8=","back":null},"dataOk":false,"confirmed":false,"designOk":false,"advance":0,"advanceDate":"","advanceIsr":0,"advanceCfdi":false,"advanceSimulated":false,"advanceRecord":null,"payments":[],"payerType":"PF","paymentOk":false,"startDate":"","released":false,"sewn":false,"packed":false,"shipped":false,"delivered":false,"source":"Test","sourceNote":"","vatMode":"none","showVat":false,"supplier":{"mode":"none","extras":[]},"fiscal":{"rfc":"","name":"","cp":"","regime":"","use":"","form":"","method":""},"shipment":{"carrier":"","guide":"","date":"","eta":"","status":"Preparación","events":[]},"quoteStatus":"active"}'::jsonb||'{"dataOk":true,"confirmed":true,"designOk":true}'::jsonb;
  parts='[{"id":"11111111-1111-4111-8111-111111111111","rowId":1,"name":"Frente","units":2,"file":null}]'::jsonb;
  perform proway_private.validate_order(d||jsonb_build_object('printParts',parts));
  rejected=false; begin perform proway_private.validate_order(d||jsonb_build_object('printParts',parts,'printReadyAt',stamp));exception when others then rejected=true;end;
  if not rejected then raise exception 'Ready accepted without file';end if;
  f='{"key":"22222222-2222-4222-8222-222222222222.png","name":"Frente.png","size":123}'::jsonb;
  perform proway_private.validate_order(d||jsonb_build_object('printParts',jsonb_set(parts,'{0,file}',f),'printReadyAt',stamp));
  rejected=false;begin perform proway_private.validate_order(d||'{"confirmed":false}'::jsonb||jsonb_build_object('printParts',jsonb_set(parts,'{0,file}',f),'printReadyAt',stamp));exception when others then rejected=true;end;
  if not rejected then raise exception 'Ready accepted without both approvals';end if;
  insert into proway_private.workspaces(id,name) values(w,'Synthetic print test');
  insert into proway_private.orders(workspace_id,order_id,data) values(w,'TEST',d);
  rejected=false;begin perform proway_private.save_order_body(w,'costura',jsonb_build_object('orderId','TEST','baseVersion',1,'expected',jsonb_build_object('printParts',null),'patch',jsonb_build_object('printParts',parts)),null,'Synthetic');exception when insufficient_privilege then rejected=true;end;
  if not rejected then raise exception 'Sewing edited pieces';end if;
  res=proway_private.save_order_body(w,'diseno',jsonb_build_object('orderId','TEST','baseVersion',1,'expected',jsonb_build_object('printParts',null),'patch',jsonb_build_object('printParts',parts)),null,'Synthetic');
  if res->'data'->'printParts' is distinct from parts then raise exception 'Design could not save parts';end if;
  rejected=false;begin perform proway_private.save_order_body(w,'diseno',jsonb_build_object('orderId','TEST','baseVersion',2,'expected',jsonb_build_object('printParts',parts),'patch',jsonb_build_object('printParts',jsonb_set(parts,'{0,file}',f))),null,'Synthetic');exception when others then rejected=true;end;
  if not rejected then raise exception 'Nonexistent original accepted';end if;
  rejected=false;begin perform proway_private.save_order_body(w,'admin',jsonb_build_object('orderId','TEST','baseVersion',2,'expected',jsonb_build_object('released',false),'patch','{"released":true}'::jsonb),null,'Synthetic');exception when others then rejected=true;end;
  if not rejected then raise exception 'Printing bypassed assembly';end if;
  res=proway_private.save_order_body(w,'diseno',jsonb_build_object('orderId','TEST','baseVersion',2,'expected',jsonb_build_object('designOk',true),'patch','{"designOk":false}'::jsonb),null,'Synthetic');
  if res->'data'->'printParts' is distinct from '[]'::jsonb then raise exception 'Artwork change left stale files';end if;
  if proway_private.can_access_print_file(w::text||'/TEST/'||(f->>'key'),true) then raise exception 'Unauthenticated upload access';end if;
  if (select public from storage.buckets where id='proway-print-parts') is distinct from false then raise exception 'Bucket not private';end if;
end $test$;
select 'PASS: approval gates, designer permissions, file existence, no release bypass, invalidation, private bucket' as result;
rollback;
