-- Privatni bucketi: bez policyja, pristup samo service roleom (potpisani URL-ovi iz API-ja).
insert into storage.buckets (id, name, public) values
  ('previews', 'previews', false),
  ('thumbs', 'thumbs', false)
on conflict (id) do nothing;
