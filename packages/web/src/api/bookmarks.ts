import { client } from "./client";
import type { Bookmark } from "@taim/server/rpc";

export const getBookmarks = {
    queryFn: async (): Promise<Bookmark[]> => {
        const response = await client.bookmark.$get();
        if (!response.ok) {
            throw new Error("Could not load bookmarks.");
        }
        return (await response.json()).bookmarks;
    },
    queryKey: ["getBookmarks"],
};

export const updateBookmark = {
    queryFn: async ({ id, title }: Pick<Bookmark, "id" | "title">) => {
        const response = await client.bookmark[":id"].$patch({
            param: { id: String(id) },
            json: { title },
        });
        if (!response.ok || !(await response.json())) {
            throw new Error("Could not update bookmark.");
        }
    },
    queryKey: ["updateBookmark"],
};

export const deleteBookmark = {
    queryFn: async ({ id }: Pick<Bookmark, "id">) => {
        const response = await client.bookmark[":id"].$delete({
            param: { id: String(id) },
        });
        if (!response.ok) {
            throw new Error("Could not delete bookmark.");
        }
    },
    queryKey: ["deleteBookmark"],
};

export function trackBookmarkClick({ id }: Pick<Bookmark, "id">) {
    void client.bookmark.click[":id"]
        .$post({ param: { id: String(id) } }, { init: { keepalive: true } })
        .catch(() => {});
}
