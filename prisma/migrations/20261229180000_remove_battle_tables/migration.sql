-- The battle system was removed from the app, so drop its data: votes, pairing history, skips,
-- the battle preferences, and the per-song ELO score. This is irreversible; take a backup first
-- (see the "Removing the battle tables" notes in README.md).
DROP TABLE IF EXISTS "BattleVote";
DROP TABLE IF EXISTS "BattlePairingHistory";
DROP TABLE IF EXISTS "BattleSkip";
DROP TABLE IF EXISTS "UserPreference";

ALTER TABLE "Song" DROP COLUMN IF EXISTS "elo";
