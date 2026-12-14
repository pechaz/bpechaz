-- Custom SQL migration file, put your code below! --

-- Two active (pending / confirmed) meetings may never overlap in time.
-- This is the source of truth against double booking: the application checks
-- availability first for a friendly error, but two concurrent requests for the
-- same slot are decided here, atomically, with no transaction needed.
-- Ranges are half-open ([start, end)), so back-to-back meetings are allowed.
ALTER TABLE "meetings"
  ADD CONSTRAINT "meetings_no_overlap"
  EXCLUDE USING gist (tstzrange("starts_at", "ends_at", '[)') WITH &&)
  WHERE ("status" IN ('pending', 'confirmed'));
