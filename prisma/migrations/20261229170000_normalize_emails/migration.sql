-- Store emails trimmed and lower-cased so login, invites and password resets match however the
-- address was typed. A user row is skipped when another user already normalises to the same
-- address, so this can never violate the unique index; the app's case-insensitive lookup still
-- finds those rows.
UPDATE "User" u
SET "email" = lower(btrim(u."email"))
WHERE u."email" IS NOT NULL
  AND u."email" <> lower(btrim(u."email"))
  AND NOT EXISTS (
    SELECT 1 FROM "User" o
    WHERE o."id" <> u."id"
      AND o."email" IS NOT NULL
      AND lower(btrim(o."email")) = lower(btrim(u."email"))
  );

UPDATE "Invite" SET "email" = lower(btrim("email")) WHERE "email" <> lower(btrim("email"));

UPDATE "PasswordReset" SET "email" = lower(btrim("email")) WHERE "email" <> lower(btrim("email"));
