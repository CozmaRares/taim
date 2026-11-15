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
        <section>
            <h2 id="bookmarks-heading">Bookmarks</h2>
            {bookmarks.isPending && <p>Loading bookmarks…</p>}
            {bookmarks.isError && (
                <div>
                    <p>{bookmarks.error.message}</p>
                    <button
                        type="button"
                        onClick={() => void bookmarks.refetch()}
                    >
                        Try again
                    </button>
                </div>
            )}
            {bookmarks.data?.length === 0 && <p>No bookmarks yet.</p>}
            <ul>
                {bookmarks.data?.map(bookmark => (
                    <li>
                        <BookmarkItem
                            key={bookmark.id}
                            bookmark={bookmark}
                            refresh={refresh}
                        />
                    </li>
                ))}
            </ul>
        </section>
    );
}
