-- Add optional user profile columns that may not exist in older deployments
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "displayName"  TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "bio"          TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "avatarId"     TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "patreonUrl"   TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "donationUrl"  TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "lastLoginAt"  TIMESTAMP(3);

-- Add OAuth provider ID columns
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "googleId"  TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "githubId"  TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "appleId"   TEXT;

-- Add link limit columns
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "dailyLinkLimit"   INTEGER;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "monthlyLinkLimit" INTEGER;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "yearlyLinkLimit"  INTEGER;

-- Add unique constraints if they don't already exist
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_googleId_key') THEN
    ALTER TABLE "users" ADD CONSTRAINT "users_googleId_key" UNIQUE ("googleId");
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_githubId_key') THEN
    ALTER TABLE "users" ADD CONSTRAINT "users_githubId_key" UNIQUE ("githubId");
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_appleId_key') THEN
    ALTER TABLE "users" ADD CONSTRAINT "users_appleId_key" UNIQUE ("appleId");
  END IF;
END $$;
