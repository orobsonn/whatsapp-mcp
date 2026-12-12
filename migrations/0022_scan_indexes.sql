-- The every-minute cron filtered media_jobs, media and media_derivatives without
-- usable indexes, so each run re-read whole tables (billions of D1 rows/month).
-- These indexes make the cron cost proportional to active work, not history.
CREATE INDEX IF NOT EXISTS media_jobs_queue ON media_jobs(status,kind,epoch,generation);
CREATE INDEX IF NOT EXISTS media_derivatives_media ON media_derivatives(media_id,kind,state);
CREATE INDEX IF NOT EXISTS media_derivatives_object ON media_derivatives(object_key) WHERE object_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS media_object ON media(object_key) WHERE object_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS media_deleted ON media(deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS actions_expiry ON actions(expires_at);
CREATE INDEX IF NOT EXISTS owner_tool_receipts_expiry ON owner_tool_receipts(expires_at) WHERE result_json IS NOT NULL;
