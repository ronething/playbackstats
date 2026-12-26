-- First-touch marketing & SEO landing page attribution columns for Recap Plus orders

ALTER TABLE plus_passes ADD COLUMN utm_source TEXT;
ALTER TABLE plus_passes ADD COLUMN utm_medium TEXT;
ALTER TABLE plus_passes ADD COLUMN utm_campaign TEXT;
ALTER TABLE plus_passes ADD COLUMN first_entry_path TEXT;
ALTER TABLE plus_passes ADD COLUMN initial_referrer TEXT;
