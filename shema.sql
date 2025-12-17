-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.Services (
  id bigint NOT NULL,
  name text NOT NULL UNIQUE,
  description text,
  icon_url text,
  actions_list ARRAY,
  reactions_list ARRAY,
  need_auth boolean DEFAULT true,
  CONSTRAINT Services_pkey PRIMARY KEY (id)
);
CREATE TABLE public.Users_credentials (
  uuid uuid NOT NULL,
  spotify jsonb,
  github jsonb,
  google jsonb,
  discord jsonb,
  created_at date,
  updated_at date,
  email text,
  telegram jsonb,
  youtube jsonb,
  CONSTRAINT Users_credentials_pkey PRIMARY KEY (uuid),
  CONSTRAINT Users_credentials_uuid_fkey FOREIGN KEY (uuid) REFERENCES auth.users(id)
);
CREATE TABLE public.Workflows (
  id bigint NOT NULL,
  user_id uuid NOT NULL,
  name text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  description text,
  actions jsonb,
  reactions jsonb,
  CONSTRAINT Workflows_pkey PRIMARY KEY (id),
  CONSTRAINT workflows_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);