import { sql, type InferSelectModel } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

const helpers = {
    id: () => integer({ mode: "number" }).primaryKey({ autoIncrement: true }),
    timestamp: () =>
        integer({ mode: "timestamp" })
            .default(sql`(unixepoch())`)
            .notNull(),
};

export const bookmarks = sqliteTable("bookmarks", {
    id: helpers.id(),
    url: text().notNull().unique(),
    title: text(),
    lastClickedAt: helpers.timestamp(),
    createdAt: helpers.timestamp(),
});

export type Bookmark = InferSelectModel<typeof bookmarks>;
