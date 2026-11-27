import { Database } from "bun:sqlite";
import { readFile } from "node:fs/promises";

import { databaseSeedSchema } from "@/fixtures/database-schema";

const [databasePath, fixturePath] = process.argv.slice(2);
if (!databasePath || !fixturePath) {
    throw new Error("Usage: bun seed-db.ts <database-path> <fixture-path>");
}

const seed = databaseSeedSchema.parse(
    JSON.parse(await readFile(fixturePath, "utf8")),
);
const database = new Database(databasePath, { create: false, strict: true });
try {
    const insert = database.query(`
        INSERT INTO bookmarks (id, url, title, created_at, last_clicked_at)
        VALUES (?, ?, ?, ?, ?)
    `);
    database.transaction(() => {
        for (const bookmark of seed.bookmarks) {
            insert.run(
                bookmark.id,
                bookmark.url,
                bookmark.title,
                unixSeconds(bookmark.createdAt),
                unixSeconds(bookmark.lastClickedAt),
            );
        }
    })();
    console.info(`Seeded ${seed.bookmarks.length} bookmarks.`);
} finally {
    database.close();
}

function unixSeconds(value: string) {
    return Math.floor(Date.parse(value) / 1000);
}
