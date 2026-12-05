-- Applied to project bwtomlbbktelnaccgfug on 2026-12-05 as migration "harden_permissions".
-- Defense-in-depth on top of the existing owner-only RLS policies.

-- Signed-out visitors: no table access at all
revoke all on public.boards, public.cards from anon;

-- Signed-in users: drop permissions the app never uses (TRUNCATE ignores RLS)
revoke truncate, trigger, references on public.boards, public.cards from authenticated;

-- Only the columns the app writes
revoke insert, update on public.boards, public.cards from authenticated;
grant insert (name, owner_id) on public.boards to authenticated;
grant update (name) on public.boards to authenticated;
grant insert (id, board_id, title, description, assignee, priority, due_date, status, position)
  on public.cards to authenticated; -- id is needed for undo-delete
grant update (title, description, assignee, priority, due_date, status, position)
  on public.cards to authenticated;

-- Size limits on card text (mirrored by maxLength in src/components/CardModal.tsx)
alter table public.cards
  add constraint cards_title_len check (char_length(title) <= 200),
  add constraint cards_assignee_len check (char_length(assignee) <= 100),
  add constraint cards_description_len check (char_length(description) <= 5000);
