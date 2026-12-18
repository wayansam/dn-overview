import { readFileSync, readdirSync } from "fs";
import { BACKUP_KEYS } from "./backup.util";

// The database refuses keys it doesn't know, so a new synced localStorage key
// needs a migration that adds it to private.sync_keys.
test("the database knows every synced key", () => {
  const dir = "supabase/migrations";
  const sql = readdirSync(dir)
    .map((file) => readFileSync(`${dir}/${file}`, "utf8"))
    .join("\n");
  const inserts =
    sql.match(/insert into private\.sync_keys[^;]*;/g)?.join("\n") ?? "";
  const keys = Array.from(inserts.matchAll(/'([A-Z0-9_]+)'/g), (m) => m[1]);

  expect(keys.sort()).toEqual([...BACKUP_KEYS].sort());
});
