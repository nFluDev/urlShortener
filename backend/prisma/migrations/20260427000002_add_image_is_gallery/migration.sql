-- Add isGallery column to images table
-- false = link preview image (no quota), true = user avatar gallery image (counts toward quota)
ALTER TABLE "images" ADD COLUMN IF NOT EXISTS "isGallery" BOOLEAN NOT NULL DEFAULT true;
