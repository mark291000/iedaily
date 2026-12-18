-- Run once in Supabase SQL Editor before deploying the updated app.
-- This is additive and does not change existing task values or existing Hank account.
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS note text;
