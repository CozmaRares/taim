import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getBookmarks } from "@web/api/bookmarks";
import { BookmarkItem } from "./BookmarkItem";

export function Bookmarks() {
    const queryClient = useQueryClient();
    const bookmarks = useQuery({
        queryKey: getBookmarks.queryKey,
        queryFn: getBookmarks.queryFn,
    });
    const refresh = () =>
        queryClient.invalidateQueries({
            queryKey: getBookmarks.queryKey,
        });

    return (
        <section className="flex flex-col gap-1">
            <h2
                id="bookmarks-heading"
                className="text-[2rem] leading-[1em]"
            >
                Bookmarks
            </h2>
            {bookmarks.isPending && <p>Loading bookmarks…</p>}
            {bookmarks.isError && <p>{bookmarks.error.message}</p>}
            {bookmarks.data?.length === 0 && <p>No bookmarks yet.</p>}
            <ul className="contents">
                {bookmarks.data?.map(bookmark => (
                    <li key={bookmark.id}>
                        <BookmarkItem
                            bookmark={bookmark}
                            refresh={refresh}
                        />
                    </li>
                ))}
            </ul>
        </section>
    );
}
