-- Run once in Supabase SQL Editor before deploying.
-- 1) Add the per-task note field.
ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS note text;

-- 2) Set Hank's requested password in the legacy users table.
UPDATE public.users SET password = '8762' WHERE lower(trim(name)) = lower('Hank');

-- 3) Add Hank (existing account, primary team PE) as a secondary Member of Cover Drawing.
-- The user remains one login account; no duplicate username is created.
INSERT INTO public.user_team_roles (user_id, team, role, is_primary)
SELECT u.id, 'Cover Drawing', 'Member', false
FROM public.users AS u
WHERE lower(trim(u.name)) = lower('Hank')
  AND NOT EXISTS (
    SELECT 1
    FROM public.user_team_roles AS utr
    WHERE utr.user_id = u.id
      AND lower(trim(utr.team)) = lower('Cover Drawing')
  );
