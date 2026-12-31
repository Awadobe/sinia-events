-- Allow event owners to appoint a Co-Host (Event Admin) who has full event
-- management access, including adding and removing other team members for that event.
DO $$
DECLARE
  constraint_name text;
BEGIN
  SELECT c.conname INTO constraint_name
  FROM pg_constraint c
  JOIN pg_class t ON c.conrelid = t.oid
  JOIN pg_namespace n ON t.relnamespace = n.oid
  WHERE n.nspname = 'public'
    AND t.relname = 'event_collaborators'
    AND c.contype = 'c'
    AND pg_get_constraintdef(c.oid) LIKE '%role%';

  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.event_collaborators DROP CONSTRAINT %I', constraint_name);
  END IF;
END $$;

ALTER TABLE public.event_collaborators
  ADD CONSTRAINT event_collaborators_role_check
  CHECK (role IN ('co_host', 'manager', 'check_in'));
