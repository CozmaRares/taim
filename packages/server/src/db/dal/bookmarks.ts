import { desc, eq } from "drizzle-orm";
import { dbQuery } from "@/db/connection";
import { bookmarks } from "@/db/schema";

export function getBookmarks() {
    return dbQuery("get bookmarks", db =>
        db
            .select()
            .from(bookmarks)
            .orderBy(desc(bookmarks.createdAt), bookmarks.id),
    );
}

export function saveBookmark(url: string) {
    return dbQuery("save bookmark", db =>
        db
            .insert(bookmarks)
            .values({ url })
            .onConflictDoNothing({ target: bookmarks.url }),
    );
}

export function updateBookmark(id: number, changes: { title?: string | null }) {
    return dbQuery("update bookmark", db =>
        db
            .update(bookmarks)
            .set(changes)
            .where(eq(bookmarks.id, id))
            .returning({ id: bookmarks.id })
            .get(),
    );
}

export function deleteBookmark(id: number) {
    return dbQuery("delete bookmark", db =>
        db.delete(bookmarks).where(eq(bookmarks.id, id)).returning().get(),
    );
}

export function clickBookmark(id: number) {
    return dbQuery("click bookmark", db =>
        db
            .update(bookmarks)
            .set({ lastClickedAt: new Date() })
            .where(eq(bookmarks.id, id))
            .run(),
    );
}
