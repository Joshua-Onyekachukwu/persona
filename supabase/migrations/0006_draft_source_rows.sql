-- A draft can come from the model or from the saved rows when the model is
-- not available. Both are labelled in the draft view.

alter table public.content_items drop constraint if exists content_items_draft_source_check;
alter table public.content_items
  add constraint content_items_draft_source_check
  check (draft_source in ('model', 'rows', 'person'));
