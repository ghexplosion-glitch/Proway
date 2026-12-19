-- Isolated synthetic workspace only; transaction is rolled back.
begin;
do $test$
declare w uuid:=gen_random_uuid(); d jsonb; response jsonb; patch jsonb; rejected boolean; sent text:='2026-12-18T15:30:00.000Z';
begin
  d='{"id":"TEST","name":"Synthetic design client","contact":"","phone":"","address":"","orderDate":"","rows":[{"id":1,"product":"Butarga","size":"M","cut":"Hombre","qty":2,"printed":"Test","color":"Azul","design":"Azul","placement":"","special":""}],"images":{"front":"data:image/png;base64,aGVsbG8=","back":null},"dataOk":false,"confirmed":false,"designOk":false,"advance":0,"advanceDate":"","advanceIsr":0,"advanceCfdi":false,"advanceSimulated":false,"advanceRecord":null,"payments":[],"payerType":"PF","paymentOk":false,"startDate":"","released":false,"sewn":false,"packed":false,"shipped":false,"delivered":false,"source":"Test","sourceNote":"","vatMode":"none","showVat":false,"supplier":{"mode":"none","extras":[]},"fiscal":{"rfc":"","name":"","cp":"","regime":"","use":"","form":"","method":""},"shipment":{"carrier":"","guide":"","date":"","eta":"","status":"Preparación","events":[]},"quoteStatus":"active"}'::jsonb;
  perform proway_private.validate_order(d);
  rejected=false;begin perform proway_private.validate_order(d||jsonb_build_object('designSentAt',sent));exception when others then rejected=true;end;
  if not rejected then raise exception 'Unapproved order accepted a task';end if;
  d=d||'{"designOk":true}'::jsonb;perform proway_private.validate_order(d);
  perform proway_private.validate_order(d||jsonb_build_object('designSentAt',sent));
  rejected=false;begin perform proway_private.validate_order(d||'{"designSentAt":"bad"}'::jsonb);exception when others then rejected=true;end;
  if not rejected then raise exception 'Invalid dispatch timestamp accepted';end if;
  if proway_private.project_order(d||jsonb_build_object('designSentAt',sent),'diseno')->>'designSentAt' is distinct from sent then raise exception 'Design department did not see task';end if;
  if proway_private.project_order(d,'diseno') ? 'designSentAt' then raise exception 'Legacy projection changed unexpectedly';end if;
  insert into proway_private.workspaces(id,name) values(w,'Synthetic dispatch test');
  insert into proway_private.orders(workspace_id,order_id,data) values(w,'TEST',d);
  patch=jsonb_build_object('orderId','TEST','baseVersion',1,'expected',jsonb_build_object('designSentAt',null),'patch',jsonb_build_object('designSentAt',sent));
  rejected=false;begin perform proway_private.save_order_body(w,'diseno',patch,null,'Synthetic');exception when insufficient_privilege then rejected=true;end;
  if not rejected then raise exception 'Design role could send itself a task';end if;
  response=proway_private.save_order_body(w,'admin',patch,null,'Synthetic');
  if response->'data'->>'designSentAt' is distinct from sent or response->'data'->>'startDate' is distinct from '' then raise exception 'Dispatch did not save independently of production start';end if;
  response=proway_private.save_order_body(w,'diseno',jsonb_build_object('orderId','TEST','baseVersion',2,'expected',jsonb_build_object('designOk',true,'designSentAt',sent),'patch','{"designOk":false,"designSentAt":""}'::jsonb),null,'Synthetic');
  if response->'data'->>'designSentAt' is distinct from '' or response->'data'->'designOk' is distinct from 'false'::jsonb then raise exception 'Correction left an old task assigned';end if;
  if not exists(select 1 from proway_private.events where workspace_id=w and action='Administración envió la tarea al taller de diseño') then raise exception 'Dispatch event missing';end if;
end $test$;
select 'PASS: approved-only, permissions, role projection, independent start and task invalidation' as result;
rollback;
