create extension if not exists vector;

create table if not exists documents (
  id         bigint generated always as identity primary key,
  name       text        not null unique,
  page_count integer     not null,
  created_at timestamptz not null default now()
);

create table if not exists chunks (
  id          bigint generated always as identity primary key,
  document_id bigint      not null references documents (id) on delete cascade,
  chunk_index integer     not null,
  page        integer     not null,
  content     text        not null,
  embedding   vector(384) not null,
  unique (document_id, chunk_index)
);
