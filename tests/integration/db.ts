import { sql } from "drizzle-orm";
import { db } from "~/server/db";
import { users } from "~/server/db/schema";

export const hasDb = Boolean(process.env.TEST_DATABASE_URL);

export const owner = { id: "test-owner", name: "Owner", email: "owner@example.test" };
export const stranger = { id: "test-stranger", name: "Stranger", email: "stranger@example.test" };

/** Empties every app table and adds the two test users. */
export async function resetDb() {
  await db.execute(
    sql`truncate qrgen_qr_scans, qrgen_qr_codes, qrgen_multi_page_items, qrgen_multi_page_sets, qrgen_session, qrgen_account, qrgen_user restart identity cascade`,
  );
  await db.insert(users).values([owner, stranger]);
}

export const sessionFor = (user: { id: string }) => ({ user: { id: user.id }, expires: "2999-01-01T00:00:00.000Z" });
