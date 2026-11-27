import { testId } from "@/testIds";
import { computeAgeIndicatorColor } from "@/lib/computeAgeIndicatorColor";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { FormModal, type FormModalConfig } from "@/components/FormModal";
import type { Bookmark } from "@taim/server/rpc";
import {
    trackBookmarkClick,
    updateBookmark,
    deleteBookmark,
} from "@/api/bookmarks";

export function BookmarkItem({
    bookmark,
    refresh,
}: {
    bookmark: Bookmark;
    refresh: () => Promise<unknown>;
}) {
    const [editing, setEditing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const update = useMutation({
        mutationKey: updateBookmark.queryKey,
        mutationFn: updateBookmark.queryFn,
        onSuccess: refresh,
    });
    const remove = useMutation({
        mutationKey: deleteBookmark.queryKey,
        mutationFn: deleteBookmark.queryFn,
        onSuccess: refresh,
    });
    const busy = update.isPending || remove.isPending;

    const editConfig: FormModalConfig<"title"> = {
        title: "Edit bookmark",
        autofocus: "title",
        fields: [
            {
                name: "title",
                testId: "home.bookmarks.titleInput",
                label: "Title",
                type: "text",
                initialValue: bookmark.title ?? "",
                maxLength: 1000,
            },
        ],
        actionLabel: "Save",
        onActionSelect: async ({ title }) => {
            await update.mutateAsync({
                id: bookmark.id,
                title: title.trim() || null,
            });
            setEditing(false);
        },
        onCancel: () => setEditing(false),
    };

    const deleteConfig: FormModalConfig<never> = {
        title: "Delete bookmark",
        autofocus: "action",
        description: `Delete this bookmark? ${bookmark.title || bookmark.url}`,
        fields: [],
        actionLabel: "Delete",
        onActionSelect: async () => {
            await remove.mutateAsync({ id: bookmark.id });
            setDeleting(false);
        },
        onCancel: () => setDeleting(false),
    };

    return (
        <>
            {editing && <FormModal config={editConfig} />}
            {deleting && <FormModal config={deleteConfig} />}
            <div className="flex min-w-0 items-center gap-2 [@media(max-width:640px)]:text-[0.65rem]">
                <span
                    title={`Saved: ${new Date(bookmark.createdAt).toLocaleDateString()} · Last clicked: ${new Date(bookmark.lastClickedAt).toLocaleDateString()}`}
                    className="size-[1.2em] shrink-0 rounded-full"
                    style={{
                        backgroundColor: computeAgeIndicatorColor(bookmark),
                    }}
                />
                <a
                    data-test-id={testId("home.bookmarks.link")}
                    href={bookmark.url}
                    className="min-w-0 truncate [@media(max-width:640px)]:mr-auto"
                    onPointerUp={() => {
                        trackBookmarkClick({
                            id: bookmark.id,
                        });
                    }}
                    title={bookmark.url}
                >
                    {bookmark.title || bookmark.url}
                </a>
                <div className="flex shrink-0 items-center gap-2">
                    <button
                        type="button"
                        disabled={busy}
                        className="cursor-pointer rounded-sm bg-primary-300 px-2 py-1 text-base leading-[1em] text-background-950 disabled:opacity-50"
                        data-test-id={testId("home.bookmarks.editButton")}
                        onClick={() => {
                            update.reset();
                            setEditing(true);
                        }}
                    >
                        Edit
                    </button>
                    <button
                        type="button"
                        disabled={busy}
                        className="cursor-pointer rounded-sm bg-accent-800 px-2 py-1 text-base leading-[1em] text-text-100 disabled:opacity-50"
                        data-test-id={testId("home.bookmarks.deleteButton")}
                        onClick={() => {
                            remove.reset();
                            setDeleting(true);
                        }}
                    >
                        Delete
                    </button>
                </div>
            </div>
        </>
    );
}
