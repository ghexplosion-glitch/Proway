do $test$
declare d jsonb := '{"id":"TEST","name":"Synthetic design client","contact":"","phone":"","address":"","orderDate":"","rows":[{"id":1,"product":"Butarga","size":"M","cut":"Hombre","qty":2,"printed":"Test","color":"Azul","design":"Azul","placement":"","special":""}],"images":{"front":null,"back":null},"dataOk":false,"confirmed":false,"designOk":false,"advance":0,"advanceDate":"","advanceIsr":0,"advanceCfdi":false,"advanceSimulated":false,"advanceRecord":null,"payments":[],"payerType":"PF","paymentOk":false,"startDate":"","released":false,"sewn":false,"packed":false,"shipped":false,"delivered":false,"source":"Test","sourceNote":"","vatMode":"included","showVat":false,"supplier":{"mode":"none","extras":[]},"fiscal":{"rfc":"","name":"","cp":"","regime":"","use":"","form":"","method":""},"shipment":{"carrier":"","guide":"","date":"","eta":"","status":"Preparación","events":[]}}'::jsonb; candidate jsonb; projected jsonb; role_name text; rejected boolean;
begin
  perform proway_private.validate_order(d);
  candidate=jsonb_set(jsonb_set(d,'{rows,0,person}','"Ana identificada"'::jsonb,true),'{rows,0,printed}','""'::jsonb);
  perform proway_private.validate_order(candidate);
  if proway_private.project_order(candidate,'admin')<>candidate then raise exception 'Administrator data changed.';end if;
  foreach role_name in array array['diseno','costura','empaque','envio','consulta'] loop
    projected=proway_private.project_order(candidate,role_name);
    if projected->'rows'->0->>'person'<>'Ana identificada' or projected->'rows'->0->>'printed'<>'' then raise exception 'Recipient identity or empty print lost for %',role_name;end if;
    if projected->'rows'->0->>'special'<>'' or projected->'rows'->0 ? 'priceMode' then raise exception 'Department received financial fields.';end if;
  end loop;
  if (proway_private.project_order(d,'diseno')->'rows'->0) ? 'person' then raise exception 'Legacy rows gained invented identity.';end if;
  rejected=false;begin perform proway_private.validate_order(jsonb_set(candidate,'{rows,0,person}','123'::jsonb));exception when others then rejected=true;end;
  if not rejected then raise exception 'Numeric recipient accepted.';end if;
  rejected=false;begin perform proway_private.validate_order(jsonb_set(candidate,'{rows,0,person}',to_jsonb(repeat('a',501))));exception when others then rejected=true;end;
  if not rejected then raise exception 'Long recipient accepted.';end if;
end $test$;
select 'Proway recipient identity, legacy compatibility, five department projections and financial isolation passed' as verified;
