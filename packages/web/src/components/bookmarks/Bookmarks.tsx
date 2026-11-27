import { testId } from "@/testIds";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getBookmarks } from "@/api/bookmarks";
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
        <section
            data-test-id={testId("home.bookmarks.section")}
            className="flex flex-col gap-1"
        >
            <h2
                id="bookmarks-heading"
                className="text-[2rem] leading-[1em]"
            >
                Bookmarks
            </h2>
            {bookmarks.isPending && (
                <p data-test-id={testId("home.bookmarks.loading")}>
                    Loading bookmarks…
                </p>
            )}
            {bookmarks.isError && (
                <p data-test-id={testId("home.bookmarks.error")}>
                    {bookmarks.error.message}
                </p>
            )}
            {bookmarks.data?.length === 0 && (
                <p data-test-id={testId("home.bookmarks.empty")}>
                    No bookmarks yet.
                </p>
            )}
            <ul className="contents">
                {bookmarks.data?.map(bookmark => (
                    <li
                        key={bookmark.id}
                        data-test-id={testId("home.bookmarks.item")}
                    >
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
