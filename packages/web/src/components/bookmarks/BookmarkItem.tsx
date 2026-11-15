import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { FormModal, type FormModalConfig } from "@web/components/FormModal";
import type { Bookmark } from "@taim/server/rpc";
import {
    trackBookmarkClick,
    updateBookmark,
    deleteBookmark,
} from "@web/api/bookmarks";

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
        fields: [
            {
                name: "title",
                label: "Title",
                type: "text",
                initialValue: bookmark.title ?? "",
                maxLength: 1000,
            },
        ],
        actionLabel: "Save,",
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
            <div>
                <a
                    href={bookmark.url}
                    onPointerUp={() => {
                        trackBookmarkClick({
                            id: bookmark.id,
                        });
                    }}
                    title={bookmark.url}
                >
                    {bookmark.title || bookmark.url}
                </a>
                <div>
                    <button
                        type="button"
                        disabled={busy}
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
