-- Optional recipient identity in Proway's private JSON rows. No stored orders are rewritten.
-- Inspected existing function definitions are checked before replacing either function.
do $migration$
declare definition text; old_projection text; new_projection text;
begin
  definition=pg_get_functiondef('proway_private.validate_order(jsonb)'::regprocedure);
  if position('array[''printed'',''color'',''design'',''placement'',''person'']' in definition)=0 then
    if md5(definition)<>'1af5c77a6d0d511b8e7c1c4aca4cdbf8' then raise exception 'Proway validation changed; inspect before updating.';end if;
    if position('array[''printed'',''color'',''design'',''placement'']' in definition)=0 then raise exception 'Proway row validation not found.';end if;
    execute replace(definition,'array[''printed'',''color'',''design'',''placement'']','array[''printed'',''color'',''design'',''placement'',''person'']');
  end if;
  definition=pg_get_functiondef('proway_private.project_order(jsonb,text)'::regprocedure);
  old_projection='''special'',''''))';
  new_projection='''special'','''') || case when x ? ''person'' then jsonb_build_object(''person'',x->''person'') else ''{}''::jsonb end)';
  if position(new_projection in definition)=0 then
    if md5(definition)<>'03d4f7213bf75ac798d3ce56108f685e' then raise exception 'Proway department projection changed; inspect before updating.';end if;
    if position(old_projection in definition)=0 then raise exception 'Proway department rows not found.';end if;
    execute replace(definition,old_projection,new_projection);
  end if;
end $migration$;
