import { CleanUpApiResource } from "@/screenplay/cleanup";
import type { Bookmark } from "@taim/server/rpc";
import { Ensure, equals } from "@/serenity/assertions";
import { Interaction, List, Question, Task } from "@/serenity/core";
import { GetRequest, LastResponse, Send } from "@/serenity/rest";

export const bookmarkSavePath = (url: string) =>
    `/api/bookmark/save/${encodeURIComponent(url)}`;

export const LoadBookmarks = () =>
    Task.where(
        "#actor loads bookmarks through the API",
        Send.a(GetRequest.to("/api/bookmark")),
        Ensure.that(LastResponse.status(), equals(200)),
    );

export const ApiBookmarks = () =>
    LastResponse.body<{ bookmarks: Bookmark[] }>().bookmarks;

export const ApiBookmark = (url: string) =>
    Question.about(`the stored bookmark for ${url}`, async actor => {
        const rows = await actor.answer(ApiBookmarks());
        const row = rows.find(bookmark => bookmark.url === url);
        if (!row) {
            throw new Error(`Bookmark not found: ${url}`);
        }
        return row;
    });

export const SaveBookmarkViaApi = (url: string) =>
    Task.where(
        `#actor saves ${url} through the API`,
        Send.a(GetRequest.to(bookmarkSavePath(url))),
        Ensure.that(LastResponse.status(), equals(303)),
    );

export const RememberBookmarkIds = (ids: number[], ...urls: string[]) =>
    Interaction.where(
        "#actor retains the created bookmark IDs",
        async actor => {
            for (const url of urls) {
                const { id } = await actor.answer(ApiBookmark(url));
                if (!ids.includes(id)) {
                    ids.push(id);
                }
            }
        },
    );

export const CleanUpApiBookmarks = (...ids: number[]) =>
    Task.where(
        "#actor removes bookmarks created by this API scenario",
        List.of(ids).forEach(({ actor, item: id }) =>
            actor.attemptsTo(CleanUpApiResource(`/api/bookmark/${id}`)),
        ),
    );
