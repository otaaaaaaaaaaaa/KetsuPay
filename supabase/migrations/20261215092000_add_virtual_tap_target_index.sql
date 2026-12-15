-- Supports lookups and cleanup by QR presenter/target user.
create index if not exists virtual_tap_cooldowns_target_idx
  on public.virtual_tap_cooldowns (target_id);
