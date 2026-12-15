-- StudyHub database and security setup
-- Run this entire script in Supabase Dashboard > SQL Editor.
-- First create a PRIVATE Storage bucket named: study-files
-- Set its file size limit to 50 MB (or another limit you prefer).

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  chapter text,
  description text,
  file_path text not null unique,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists materials_created_at_idx on public.materials (created_at desc);
create index if not exists materials_subject_idx on public.materials (subject);
create index if not exists materials_uploaded_by_idx on public.materials (uploaded_by);

alter table public.materials enable row level security;

drop policy if exists "Members can view shared materials" on public.materials;
create policy "Members can view shared materials"
on public.materials for select to authenticated
using (true);

drop policy if exists "Members can upload their own material records" on public.materials;
create policy "Members can upload their own material records"
on public.materials for insert to authenticated
with check (uploaded_by = (select auth.uid()));

drop policy if exists "Members can delete their own material records" on public.materials;
create policy "Members can delete their own material records"
on public.materials for delete to authenticated
using (uploaded_by = (select auth.uid()));

-- Private bucket: all signed-in members can read/download shared files.
-- Each member can upload only into a folder named with their own auth user ID.
drop policy if exists "Members can read shared study files" on storage.objects;
create policy "Members can read shared study files"
on storage.objects for select to authenticated
using (bucket_id = 'study-files');

drop policy if exists "Members can upload to own folder" on storage.objects;
create policy "Members can upload to own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'study-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Members can delete files in own folder" on storage.objects;
create policy "Members can delete files in own folder"
on storage.objects for delete to authenticated
using (
  bucket_id = 'study-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
