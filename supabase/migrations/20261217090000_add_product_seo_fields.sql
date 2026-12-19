begin;

alter table public.products
  add column if not exists seo_title text,
  add column if not exists seo_description text;

-- Replace in place to retain the function owner and existing grants.
create or replace function public.save_product_with_models(
  p_product jsonb, p_models jsonb, p_create boolean
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  incoming public.products%rowtype;
  saved public.products%rowtype;
  seo_whitespace constant text := U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF';
  printer_categories constant text[] := array['printers', 'workforce', 'ecotank', 'ecotank-6-color', 'lq'];
  order_categories text[];
begin
  if jsonb_typeof(p_product) is distinct from 'object'
    or jsonb_typeof(p_models) is distinct from 'array' or p_create is null then
    raise exception 'Invalid product save payload' using errcode = '22023';
  end if;
  incoming := jsonb_populate_record(null::public.products, p_product);
  if incoming.id is null or incoming.id <= 0 or nullif(btrim(incoming.name), '') is null
    or incoming.category is null or incoming.sort_order is null or incoming.sort_order < 0
    or jsonb_array_length(p_models) > 100 then
    raise exception 'Invalid product save payload' using errcode = '22023';
  end if;
  if exists (
    select from jsonb_array_elements(p_models) as m(value)
    where jsonb_typeof(m.value) <> 'object'
      or case jsonb_typeof(coalesce(m.value->'variants', '[]'::jsonb))
        when 'array' then jsonb_array_length(coalesce(m.value->'variants', '[]'::jsonb)) > 20
        else true end
  ) then
    raise exception 'Invalid product model list' using errcode = '22023';
  end if;

  incoming.seo_title := nullif(btrim(incoming.seo_title, seo_whitespace), '');
  incoming.seo_description := nullif(btrim(incoming.seo_description, seo_whitespace), '');

  if p_create then
    if incoming.home_display_order is null then
      order_categories := case
        when incoming.category = any(printer_categories) then printer_categories
        when incoming.category = 'laser_inks' then array['inks', 'laser_inks']
        when incoming.category in ('papers', 'inks') then array[incoming.category]
      end;
      if order_categories is not null then
        -- Serialize automatically ordered inserts. Ink and laser scopes overlap.
        perform pg_advisory_xact_lock(1267332321);
        select coalesce(max(coalesce(p.home_display_order, 0)), -1) + 1
          into incoming.home_display_order
          from public.products as p where p.category = any(order_categories);
      end if;
    end if;
    insert into public.products (
      id, name, family, image, category, type, size, badge, price, description, features,
      specifications, printer_page_content, specifications_source_url, specifications_verified_at,
      sort_order, home_display_order, seo_title, seo_description
    ) values (
      incoming.id, incoming.name, incoming.family, incoming.image, incoming.category,
      incoming.type, incoming.size, incoming.badge, incoming.price, incoming.description,
      incoming.features, incoming.specifications, incoming.printer_page_content,
      incoming.specifications_source_url, incoming.specifications_verified_at,
      incoming.sort_order, incoming.home_display_order, incoming.seo_title, incoming.seo_description
    ) returning * into saved;
  else
    -- The update locks this product until model synchronization and the response
    -- snapshot finish, so concurrent saves for the same ID cannot interleave.
    update public.products as p set
      name = incoming.name, family = incoming.family, image = incoming.image,
      category = incoming.category, type = incoming.type, size = incoming.size,
      badge = case when incoming.category = any(printer_categories) then p.badge else incoming.badge end,
      price = incoming.price, description = incoming.description, features = incoming.features,
      specifications = incoming.specifications, printer_page_content = incoming.printer_page_content,
      specifications_source_url = incoming.specifications_source_url,
      specifications_verified_at = incoming.specifications_verified_at,
      sort_order = incoming.sort_order, home_display_order = incoming.home_display_order,
      -- Test key presence independently to distinguish omission from explicit clearing.
      seo_title = case when p_product ? 'seo_title' then incoming.seo_title else p.seo_title end,
      seo_description = case when p_product ? 'seo_description' then incoming.seo_description else p.seo_description end,
      updated_at = clock_timestamp()
    where p.id = incoming.id
    returning p.* into saved;
    if not found then
      raise exception 'Product does not exist' using errcode = 'P0002';
    end if;
  end if;

  -- Let any failure escape so PostgreSQL rolls back the parent and all children.
  perform public.sync_product_models(saved.id, p_models);
  return to_jsonb(saved) || jsonb_build_object('product_models', coalesce((
    select jsonb_agg(to_jsonb(m) || jsonb_build_object('product_model_variants', coalesce((
      select jsonb_agg(to_jsonb(v) order by v.sort_order, v.id)
      from public.product_model_variants as v where v.product_model_id = m.id
    ), '[]'::jsonb)) order by m.sort_order, m.id)
    from public.product_models as m where m.product_id = saved.id
  ), '[]'::jsonb));
end;
$$;

commit;
