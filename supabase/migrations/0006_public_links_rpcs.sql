-- Secure public-link RPCs for DevisFlow client pages (/p/[token] and /i/[token]).
-- Tables stay locked down under strict owner-only RLS; anonymous clients can ONLY read/act
-- on the single proposal or invoice matching an unguessable token (>= 16 chars).
-- Zero internal costs, margins, notes, or owner_id values are ever exposed.

create or replace function public.get_public_proposal(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prop public.proposals%rowtype;
  v_client public.clients%rowtype;
  v_studio public.studio_settings%rowtype;
  v_tiers jsonb;
  v_split integer[];
begin
  if p_token is null or char_length(p_token) < 16 then
    return null;
  end if;

  select * into v_prop
  from public.proposals
  where token = p_token
  limit 1;

  if not found then
    return null;
  end if;

  select * into v_client
  from public.clients
  where id = v_prop.client_id
    and owner_id = v_prop.owner_id
  limit 1;

  select * into v_studio
  from public.studio_settings
  where owner_id = v_prop.owner_id
  limit 1;

  v_split := coalesce(v_studio.default_split, array[40, 30, 30]);

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', t.id,
        'name', t.name,
        'description', t.description,
        'priceHtCentimes', t.price_ht_centimes,
        'timeline', t.timeline,
        'deliverables', to_jsonb(t.deliverables),
        'recommended', t.recommended
      ) order by t.position asc, t.id asc
    ),
    '[]'::jsonb
  ) into v_tiers
  from public.proposal_tiers t
  where t.proposal_id = v_prop.id
    and t.owner_id = v_prop.owner_id;

  return jsonb_build_object(
    'studio', jsonb_build_object(
      'studioName', coalesce(v_studio.studio_name, 'My Studio'),
      'email', coalesce(v_studio.email, ''),
      'phone', coalesce(v_studio.phone, ''),
      'address', coalesce(v_studio.address, ''),
      'ice', coalesce(v_studio.ice, ''),
      'ifNumber', coalesce(v_studio.if_number, ''),
      'rc', coalesce(v_studio.rc, ''),
      'patente', coalesce(v_studio.patente, ''),
      'bankInstructions', coalesce(v_studio.bank_instructions, ''),
      'defaultSplit', to_jsonb(v_split)
    ),
    'client', case when v_client.id is not null then jsonb_build_object(
      'companyName', v_client.company_name,
      'contactName', v_client.contact_name,
      'address', v_client.address,
      'ice', v_client.ice,
      'ifNumber', v_client.if_number,
      'rc', v_client.rc
    ) else null end,
    'proposal', jsonb_build_object(
      'id', v_prop.id,
      'token', v_prop.token,
      'reference', v_prop.reference,
      'title', v_prop.title,
      'summary', v_prop.summary,
      'locale', v_prop.locale,
      'currency', v_prop.currency,
      'tvaRatePercent', v_prop.tva_rate_percent,
      'mode', v_prop.mode,
      'validUntil', v_prop.valid_until::text,
      'status', v_prop.status,
      'selectedTierId', v_prop.selected_tier_id,
      'approvedByName', v_prop.approved_by_name,
      'approvedAt', v_prop.approved_at,
      'revisionNote', v_prop.revision_note,
      'tiers', v_tiers
    )
  );
end;
$$;

create or replace function public.record_public_proposal_view(
  p_token text,
  p_device text default 'desktop',
  p_duration_seconds integer default 45
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prop public.proposals%rowtype;
  v_client_name text;
  v_device text;
  v_duration integer;
  v_notify boolean;
begin
  if p_token is null or char_length(p_token) < 16 then
    return jsonb_build_object('ok', false);
  end if;

  select * into v_prop
  from public.proposals
  where token = p_token
  limit 1;

  if not found then
    return jsonb_build_object('ok', false);
  end if;

  -- Skip logging once approved or declined
  if v_prop.status in ('approved', 'declined') then
    return jsonb_build_object('ok', true, 'skipped', true);
  end if;

  v_device := case when p_device = 'mobile' then 'mobile' else 'desktop' end;
  v_duration := greatest(0, least(86400, coalesce(p_duration_seconds, 45)));

  insert into public.proposal_views (owner_id, proposal_id, device, duration_seconds)
  values (v_prop.owner_id, v_prop.id, v_device, v_duration);

  if v_prop.status in ('draft', 'sent') then
    update public.proposals
    set status = 'viewed'
    where id = v_prop.id;
  end if;

  select company_name into v_client_name
  from public.clients
  where id = v_prop.client_id
    and owner_id = v_prop.owner_id
  limit 1;
  v_client_name := coalesce(v_client_name, 'Client');

  select notify_on_view into v_notify
  from public.alert_preferences
  where owner_id = v_prop.owner_id
  limit 1;

  if coalesce(v_notify, true) then
    insert into public.alerts (
      owner_id, kind, entity_type, entity_id,
      title_en, title_fr, detail_en, detail_fr
    ) values (
      v_prop.owner_id, 'view', 'proposal', v_prop.id,
      left('Proposal opened on ' || v_device, 140),
      left('Proposition ouverte sur ' || v_device, 140),
      left(v_client_name || ' viewed ' || v_prop.reference || '.', 300),
      left(v_client_name || ' a ouvert ' || v_prop.reference || '.', 300)
    );
  end if;

  insert into public.activity_logs (owner_id, entity_type, entity_id, text_en, text_fr)
  values (
    v_prop.owner_id, 'proposal', v_prop.id,
    left(v_client_name || ' opened ' || v_prop.reference || ' on ' || v_device, 240),
    left(v_client_name || ' a ouvert ' || v_prop.reference || ' sur ' || v_device, 240)
  );

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.submit_public_proposal_revision(
  p_token text,
  p_note text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prop public.proposals%rowtype;
  v_note text;
  v_notify boolean;
begin
  v_note := left(btrim(coalesce(p_note, '')), 1000);
  if p_token is null or char_length(p_token) < 16 or char_length(v_note) = 0 then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;

  select * into v_prop
  from public.proposals
  where token = p_token
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if v_prop.status = 'approved' then
    return jsonb_build_object('ok', false, 'error', 'already_approved');
  end if;

  update public.proposals
  set revision_note = v_note
  where id = v_prop.id;

  select notify_on_revision into v_notify
  from public.alert_preferences
  where owner_id = v_prop.owner_id
  limit 1;

  if coalesce(v_notify, true) then
    insert into public.alerts (
      owner_id, kind, entity_type, entity_id,
      title_en, title_fr, detail_en, detail_fr
    ) values (
      v_prop.owner_id, 'revision', 'proposal', v_prop.id,
      left('Client requested a tweak on ' || v_prop.reference, 140),
      left('Demande d''ajustement sur ' || v_prop.reference, 140),
      left(v_note, 300),
      left(v_note, 300)
    );
  end if;

  insert into public.activity_logs (owner_id, entity_type, entity_id, text_en, text_fr)
  values (
    v_prop.owner_id, 'proposal', v_prop.id,
    left('Revision requested on ' || v_prop.reference || ': "' || left(v_note, 80) || '"', 240),
    left('Demande d''ajustement sur ' || v_prop.reference || ' : « ' || left(v_note, 80) || ' »', 240)
  );

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.approve_public_proposal(
  p_token text,
  p_tier_id uuid,
  p_approver_name text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prop public.proposals%rowtype;
  v_tier public.proposal_tiers%rowtype;
  v_studio public.studio_settings%rowtype;
  v_existing_project_id uuid;
  v_project_id uuid;
  v_name text;
  v_split integer[];
  v_prefix text;
  v_base_count integer;
  v_idx integer;
  v_pct integer;
  v_ht bigint;
  v_tva bigint;
  v_remaining bigint;
  v_label text;
  v_due date;
  v_inv_num text;
  v_notify boolean;
begin
  v_name := left(btrim(coalesce(p_approver_name, '')), 120);
  if p_token is null or char_length(p_token) < 16 or char_length(v_name) = 0 then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;

  select * into v_prop
  from public.proposals
  where token = p_token
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if v_prop.status = 'approved' then
    select id into v_existing_project_id
    from public.projects
    where proposal_id = v_prop.id
      and owner_id = v_prop.owner_id
    limit 1;
    return jsonb_build_object(
      'ok', true,
      'alreadyApproved', true,
      'projectId', v_existing_project_id,
      'approvedByName', v_prop.approved_by_name,
      'approvedAt', v_prop.approved_at,
      'selectedTierId', v_prop.selected_tier_id
    );
  end if;

  select * into v_tier
  from public.proposal_tiers
  where id = p_tier_id
    and proposal_id = v_prop.id
    and owner_id = v_prop.owner_id
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'invalid_tier');
  end if;

  select * into v_studio
  from public.studio_settings
  where owner_id = v_prop.owner_id
  limit 1;

  v_split := coalesce(v_studio.default_split, array[40, 30, 30]);
  if array_length(v_split, 1) <> 3 or (v_split[1] + v_split[2] + v_split[3]) <> 100 then
    v_split := array[40, 30, 30];
  end if;
  v_prefix := coalesce(nullif(v_studio.invoice_prefix, ''), 'FAC');

  insert into public.projects (
    owner_id, proposal_id, client_id, title, currency,
    tva_rate_percent, base_revenue_ht_centimes, status, start_date
  ) values (
    v_prop.owner_id, v_prop.id, v_prop.client_id, v_prop.title, v_prop.currency,
    v_prop.tva_rate_percent, v_tier.price_ht_centimes, 'active', current_date
  )
  returning id into v_project_id;

  select count(*) into v_base_count
  from public.milestones
  where owner_id = v_prop.owner_id;

  v_remaining := v_tier.price_ht_centimes;
  for v_idx in 1..3 loop
    v_pct := v_split[v_idx];
    if v_idx < 3 then
      v_ht := round((v_tier.price_ht_centimes::numeric * v_pct::numeric) / 100.0)::bigint;
      v_remaining := v_remaining - v_ht;
    else
      v_ht := v_remaining;
    end if;
    v_tva := round((v_ht::numeric * v_prop.tva_rate_percent::numeric) / 100.0)::bigint;

    if v_idx = 1 then
      v_label := case when v_prop.locale = 'fr' then 'Acompte (' || v_pct || '%)' else 'Deposit (' || v_pct || '%)' end;
      v_due := current_date + 3;
    elsif v_idx = 2 then
      v_label := case when v_prop.locale = 'fr' then 'Intermédiaire (' || v_pct || '%)' else 'Midpoint (' || v_pct || '%)' end;
      v_due := current_date + 21;
    else
      v_label := case when v_prop.locale = 'fr' then 'Solde (' || v_pct || '%)' else 'Final (' || v_pct || '%)' end;
      v_due := current_date + 42;
    end if;

    v_inv_num := v_prefix || '-' || to_char(current_date, 'YYYY') || '-' || lpad((v_base_count + v_idx)::text, 3, '0');

    insert into public.milestones (
      owner_id, project_id, token, invoice_number, label, percentage,
      amount_ht_centimes, tva_centimes, amount_ttc_centimes, due_date, status
    ) values (
      v_prop.owner_id,
      v_project_id,
      'inv-' || encode(extensions.gen_random_bytes(16), 'hex'),
      v_inv_num,
      v_label,
      v_pct,
      v_ht,
      v_tva,
      v_ht + v_tva,
      v_due,
      case when v_idx = 1 then 'sent' else 'upcoming' end
    );
  end loop;

  update public.proposals
  set
    status = 'approved',
    selected_tier_id = v_tier.id,
    approved_by_name = v_name,
    approved_at = now()
  where id = v_prop.id;

  select notify_on_approval into v_notify
  from public.alert_preferences
  where owner_id = v_prop.owner_id
  limit 1;

  if coalesce(v_notify, true) then
    insert into public.alerts (
      owner_id, kind, entity_type, entity_id,
      title_en, title_fr, detail_en, detail_fr
    ) values (
      v_prop.owner_id, 'approval', 'proposal', v_prop.id,
      left('Proposal ' || v_prop.reference || ' approved!', 140),
      left('Proposition ' || v_prop.reference || ' approuvée !', 140),
      left(v_name || ' chose ' || v_tier.name || ' — project & invoices created.', 300),
      left(v_name || ' a choisi ' || v_tier.name || ' — projet & factures créés.', 300)
    );
  end if;

  insert into public.activity_logs (owner_id, entity_type, entity_id, text_en, text_fr)
  values (
    v_prop.owner_id, 'proposal', v_prop.id,
    left(v_name || ' approved ' || v_tier.name || ' on ' || v_prop.reference || ' — project & 3 invoices created', 240),
    left(v_name || ' a approuvé ' || v_tier.name || ' sur ' || v_prop.reference || ' — projet & 3 factures créés', 240)
  );

  return jsonb_build_object(
    'ok', true,
    'alreadyApproved', false,
    'projectId', v_project_id,
    'approvedByName', v_name,
    'approvedAt', now(),
    'selectedTierId', v_tier.id
  );
end;
$$;

create or replace function public.get_public_invoice(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ms public.milestones%rowtype;
  v_proj public.projects%rowtype;
  v_ri public.retainer_invoices%rowtype;
  v_ret public.retainers%rowtype;
  v_client public.clients%rowtype;
  v_studio public.studio_settings%rowtype;
begin
  if p_token is null or char_length(p_token) < 16 then
    return null;
  end if;

  -- Check project milestone invoices first
  select * into v_ms
  from public.milestones
  where token = p_token
  limit 1;

  if found then
    select * into v_proj from public.projects where id = v_ms.project_id and owner_id = v_ms.owner_id limit 1;
    select * into v_client from public.clients where id = v_proj.client_id and owner_id = v_ms.owner_id limit 1;
    select * into v_studio from public.studio_settings where owner_id = v_ms.owner_id limit 1;

    return jsonb_build_object(
      'studio', jsonb_build_object(
        'studioName', coalesce(v_studio.studio_name, 'My Studio'),
        'email', coalesce(v_studio.email, ''),
        'phone', coalesce(v_studio.phone, ''),
        'address', coalesce(v_studio.address, ''),
        'ice', coalesce(v_studio.ice, ''),
        'ifNumber', coalesce(v_studio.if_number, ''),
        'rc', coalesce(v_studio.rc, ''),
        'patente', coalesce(v_studio.patente, ''),
        'bankInstructions', coalesce(v_studio.bank_instructions, ''),
        'defaultLocale', coalesce(v_studio.default_locale, 'fr')
      ),
      'client', case when v_client.id is not null then jsonb_build_object(
        'companyName', v_client.company_name,
        'contactName', v_client.contact_name,
        'address', v_client.address,
        'ice', v_client.ice,
        'ifNumber', v_client.if_number,
        'rc', v_client.rc,
        'preferredLocale', v_client.preferred_locale
      ) else null end,
      'invoice', jsonb_build_object(
        'invoiceNumber', v_ms.invoice_number,
        'title', coalesce(v_proj.title, ''),
        'lineLabel', v_ms.label,
        'metaRight', v_ms.percentage::text || '%',
        'currency', coalesce(v_proj.currency, 'MAD'),
        'tvaRatePercent', coalesce(v_proj.tva_rate_percent, 20),
        'amountHtCentimes', v_ms.amount_ht_centimes,
        'tvaCentimes', v_ms.tva_centimes,
        'amountTtcCentimes', v_ms.amount_ttc_centimes,
        'dueDate', v_ms.due_date::text,
        'status', v_ms.status
      )
    );
  end if;

  -- Check monthly retainer invoices
  select * into v_ri
  from public.retainer_invoices
  where token = p_token
  limit 1;

  if found then
    select * into v_ret from public.retainers where id = v_ri.retainer_id and owner_id = v_ri.owner_id limit 1;
    select * into v_client from public.clients where id = v_ret.client_id and owner_id = v_ri.owner_id limit 1;
    select * into v_studio from public.studio_settings where owner_id = v_ri.owner_id limit 1;

    return jsonb_build_object(
      'studio', jsonb_build_object(
        'studioName', coalesce(v_studio.studio_name, 'My Studio'),
        'email', coalesce(v_studio.email, ''),
        'phone', coalesce(v_studio.phone, ''),
        'address', coalesce(v_studio.address, ''),
        'ice', coalesce(v_studio.ice, ''),
        'ifNumber', coalesce(v_studio.if_number, ''),
        'rc', coalesce(v_studio.rc, ''),
        'patente', coalesce(v_studio.patente, ''),
        'bankInstructions', coalesce(v_studio.bank_instructions, ''),
        'defaultLocale', coalesce(v_studio.default_locale, 'fr')
      ),
      'client', case when v_client.id is not null then jsonb_build_object(
        'companyName', v_client.company_name,
        'contactName', v_client.contact_name,
        'address', v_client.address,
        'ice', v_client.ice,
        'ifNumber', v_client.if_number,
        'rc', v_client.rc,
        'preferredLocale', v_client.preferred_locale
      ) else null end,
      'invoice', jsonb_build_object(
        'invoiceNumber', v_ri.invoice_number,
        'title', coalesce(v_ret.title, ''),
        'lineLabel', v_ri.month_label,
        'metaRight', v_ri.month_label,
        'currency', coalesce(v_ret.currency, 'MAD'),
        'tvaRatePercent', coalesce(v_ret.tva_rate_percent, 20),
        'amountHtCentimes', v_ri.amount_ht_centimes,
        'tvaCentimes', v_ri.tva_centimes,
        'amountTtcCentimes', v_ri.amount_ttc_centimes,
        'dueDate', v_ri.due_date::text,
        'status', v_ri.status
      )
    );
  end if;

  return null;
end;
$$;

revoke all on function public.get_public_proposal(text) from public;
grant execute on function public.get_public_proposal(text) to anon, authenticated;

revoke all on function public.record_public_proposal_view(text, text, integer) from public;
grant execute on function public.record_public_proposal_view(text, text, integer) to anon, authenticated;

revoke all on function public.submit_public_proposal_revision(text, text) from public;
grant execute on function public.submit_public_proposal_revision(text, text) to anon, authenticated;

revoke all on function public.approve_public_proposal(text, uuid, text) from public;
grant execute on function public.approve_public_proposal(text, uuid, text) to anon, authenticated;

revoke all on function public.get_public_invoice(text) from public;
grant execute on function public.get_public_invoice(text) to anon, authenticated;
