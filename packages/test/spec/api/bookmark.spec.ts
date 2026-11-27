import type { Bookmark } from "@taim/server/rpc";
import seed from "@/fixtures/database";
import { Ensure, equals, isGreaterThan } from "@/serenity/assertions";
import { Question, Wait } from "@/serenity/core";
import { describe, it } from "@/serenity/playwright-test";
import {
    DeleteRequest,
    GetRequest,
    LastResponse,
    PatchRequest,
    PostRequest,
    Send,
} from "@/serenity/rest";
import { AuthenticateApi } from "@/screenplay/browser-controls";
import {
    ApiBookmark,
    ApiBookmarks,
    CleanUpApiBookmarks,
    LoadBookmarks,
    RememberBookmarkIds,
    SaveBookmarkViaApi,
    bookmarkSavePath,
} from "@/screenplay/actions/bookmarks/api";

const uniqueUrl = () =>
    `https://example.com/api-${crypto.randomUUID()}?a=1&b=2#section`;
const storedIds = () =>
    Question.about("seeded bookmark IDs in API order", async actor =>
        (await actor.answer(ApiBookmarks()))
            .filter(row =>
                seed.bookmarks.some(bookmark => bookmark.id === row.id),
            )
            .map(row => row.id),
    );

describe("Bookmark API", () => {
    it.beforeEach(async ({ actor }) => {
        await actor.attemptsTo(AuthenticateApi());
    });

    it("lists seeded bookmarks newest first and resolves timestamp ties by ID", ({
        actor,
    }) =>
        actor.attemptsTo(
            LoadBookmarks(),
            Ensure.that(
                storedIds(),
                equals([
                    seed.bookmarks[2].id,
                    seed.bookmarks[0].id,
                    seed.bookmarks[1].id,
                ]),
            ),
        ));

    it("saves a decoded URL once and redirects home without caching", async ({
        actor,
    }) => {
        const url = uniqueUrl();
        const ids: number[] = [];
        try {
            await actor.attemptsTo(
                SaveBookmarkViaApi(url),
                Ensure.that(LastResponse.header("location"), equals("/")),
                Ensure.that(
                    LastResponse.header("cache-control"),
                    equals("no-store"),
                ),
                SaveBookmarkViaApi(url),
                LoadBookmarks(),
                RememberBookmarkIds(ids, url),
                Ensure.that(
                    Question.about(
                        "bookmarks with the saved URL",
                        async actor =>
                            (await actor.answer(ApiBookmarks())).filter(
                                row => row.url === url,
                            ).length,
                    ),
                    equals(1),
                ),
            );
            const row = await actor.answer(ApiBookmark(url));
            await actor.attemptsTo(
                Ensure.that(row.title, equals(null)),
                Ensure.that(
                    Number.isFinite(Date.parse(row.createdAt)),
                    equals(true),
                ),
                Ensure.that(
                    Number.isFinite(Date.parse(row.lastClickedAt)),
                    equals(true),
                ),
            );
        } finally {
            await actor.attemptsTo(CleanUpApiBookmarks(...ids));
        }
    });

    it("returns to saved HTTP and HTTPS URLs without following redirects", async ({
        actor,
    }) => {
        const urls = [uniqueUrl(), uniqueUrl().replace("https:", "http:")];
        const ids: number[] = [];
        try {
            for (const url of urls) {
                await actor.attemptsTo(
                    Send.a(GetRequest.to(`${bookmarkSavePath(url)}?return`)),
                    Ensure.that(LastResponse.status(), equals(303)),
                    Ensure.that(LastResponse.header("location"), equals(url)),
                    Ensure.that(
                        LastResponse.header("cache-control"),
                        equals("no-store"),
                    ),
                    LoadBookmarks(),
                    RememberBookmarkIds(ids, url),
                );
            }
        } finally {
            await actor.attemptsTo(CleanUpApiBookmarks(...ids));
        }
    });

    it("ignores forwarded origins in production", async ({ actor }) => {
        const url = uniqueUrl();
        const ids: number[] = [];
        try {
            await actor.attemptsTo(
                Send.a(
                    GetRequest.to(bookmarkSavePath(url)).using({
                        headers: {
                            "X-Forwarded-Host": "localhost:5173",
                            "X-Forwarded-Proto": "http",
                        },
                    }),
                ),
                Ensure.that(LastResponse.status(), equals(303)),
                Ensure.that(LastResponse.header("location"), equals("/")),
                LoadBookmarks(),
                RememberBookmarkIds(ids, url),
            );
        } finally {
            await actor.attemptsTo(CleanUpApiBookmarks(...ids));
        }
    });

    it("accepts a URL at the length limit", async ({ actor }) => {
        const prefix = uniqueUrl().split("?")[0];
        const url = prefix + "a".repeat(8192 - prefix.length);
        const ids: number[] = [];
        try {
            await actor.attemptsTo(
                SaveBookmarkViaApi(url),
                LoadBookmarks(),
                RememberBookmarkIds(ids, url),
            );
            await actor.attemptsTo(
                Ensure.that(ApiBookmark(url).url, equals(url)),
            );
        } finally {
            await actor.attemptsTo(CleanUpApiBookmarks(...ids));
        }
    });

    it("rejects a URL past the length limit", async ({ actor }) => {
        const prefix = uniqueUrl().split("?")[0];
        const url = prefix + "a".repeat(8192 - prefix.length + 1);
        await actor.attemptsTo(
            Send.a(GetRequest.to(bookmarkSavePath(url))),
            Ensure.that(LastResponse.status(), equals(400)),
        );
    });

    it("rejects invalid URLs", async ({ actor }) => {
        for (const url of [
            "ftp://example.com",
            "javascript:alert(1)",
            "data:text/plain,test",
            "not-a-url",
            `https://example.com/${"a".repeat(8192)}`,
        ]) {
            await actor.attemptsTo(
                Send.a(GetRequest.to(bookmarkSavePath(url))),
                Ensure.that(LastResponse.status(), equals(400)),
            );
        }
    });

    it("rejects invalid IDs on every mutation endpoint", async ({ actor }) => {
        for (const id of ["0", "-1", "01", "1.5", "abc", "9007199254740992"]) {
            for (const request of [
                PatchRequest.to(`/api/bookmark/${id}`).with({ title: "Title" }),
                DeleteRequest.to(`/api/bookmark/${id}`),
                PostRequest.to(`/api/bookmark/click/${id}`),
            ]) {
                await actor.attemptsTo(
                    Send.a(request),
                    Ensure.that(LastResponse.status(), equals(400)),
                );
            }
        }
    });

    it("trims titles, accepts the length limit, and clears titles with null", async ({
        actor,
    }) => {
        const url = uniqueUrl();
        const ids: number[] = [];
        try {
            await actor.attemptsTo(
                SaveBookmarkViaApi(url),
                LoadBookmarks(),
                RememberBookmarkIds(ids, url),
            );
            const { id } = await actor.answer(ApiBookmark(url));
            for (const [title, expected] of [
                ["  My bookmark  ", "My bookmark"],
                ["a".repeat(1000), "a".repeat(1000)],
                [null, null],
            ] as const) {
                await actor.attemptsTo(
                    Send.a(
                        PatchRequest.to(`/api/bookmark/${id}`).with({ title }),
                    ),
                    Ensure.that(LastResponse.status(), equals(200)),
                    Ensure.that(LastResponse.body<boolean>(), equals(true)),
                    LoadBookmarks(),
                    Ensure.that(ApiBookmark(url).title, equals(expected)),
                );
            }
        } finally {
            await actor.attemptsTo(CleanUpApiBookmarks(...ids));
        }
    });

    it("rejects invalid title payloads", async ({ actor }) => {
        const url = uniqueUrl();
        const ids: number[] = [];
        try {
            await actor.attemptsTo(
                SaveBookmarkViaApi(url),
                LoadBookmarks(),
                RememberBookmarkIds(ids, url),
            );
            const { id } = await actor.answer(ApiBookmark(url));
            for (const body of [
                {},
                { title: "" },
                { title: "   " },
                { title: "a".repeat(1001) },
                { title: 123 },
                { title: "Title", url: "https://other.example" },
            ]) {
                await actor.attemptsTo(
                    Send.a(PatchRequest.to(`/api/bookmark/${id}`).with(body)),
                    Ensure.that(LastResponse.status(), equals(400)),
                );
            }
        } finally {
            await actor.attemptsTo(CleanUpApiBookmarks(...ids));
        }
    });

    it("returns 404 for updates and deletes of missing bookmarks", async ({
        actor,
    }) => {
        for (const request of [
            PatchRequest.to(`/api/bookmark/${Number.MAX_SAFE_INTEGER}`).with({
                title: "Missing",
            }),
            DeleteRequest.to(`/api/bookmark/${Number.MAX_SAFE_INTEGER}`),
        ]) {
            await actor.attemptsTo(
                Send.a(request),
                Ensure.that(LastResponse.status(), equals(404)),
                Ensure.that(
                    LastResponse.body<{ error: string }>(),
                    equals({ error: "Bookmark not found" }),
                ),
            );
        }
    });

    it("deletes only the selected bookmark", async ({ actor }) => {
        const urls = [uniqueUrl(), uniqueUrl()];
        const ids: number[] = [];
        try {
            await actor.attemptsTo(
                SaveBookmarkViaApi(urls[0]),
                SaveBookmarkViaApi(urls[1]),
                LoadBookmarks(),
                RememberBookmarkIds(ids, ...urls),
            );
            const { id } = await actor.answer(ApiBookmark(urls[0]));
            await actor.attemptsTo(
                Send.a(DeleteRequest.to(`/api/bookmark/${id}`)),
                Ensure.that(LastResponse.status(), equals(204)),
                LoadBookmarks(),
            );
            await actor.attemptsTo(
                Ensure.that(
                    Question.about("remaining scenario URLs", async actor =>
                        (await actor.answer(ApiBookmarks()))
                            .filter(row => urls.includes(row.url))
                            .map(row => row.url),
                    ),
                    equals([urls[1]]),
                ),
            );
        } finally {
            await actor.attemptsTo(CleanUpApiBookmarks(...ids));
        }
    });

    it("persists click timestamps and tolerates clicks on missing bookmarks", async ({
        actor,
    }) => {
        const url = uniqueUrl();
        const ids: number[] = [];
        try {
            await actor.attemptsTo(
                SaveBookmarkViaApi(url),
                LoadBookmarks(),
                RememberBookmarkIds(ids, url),
            );
            const before: Bookmark = await actor.answer(ApiBookmark(url));
            await actor.attemptsTo(
                Wait.until(
                    Question.about("the current timestamp", () => Date.now()),
                    isGreaterThan(Date.parse(before.lastClickedAt) + 1000),
                ),
                Send.a(PostRequest.to(`/api/bookmark/click/${before.id}`)),
                Ensure.that(LastResponse.status(), equals(204)),
                LoadBookmarks(),
            );
            const after = await actor.answer(ApiBookmark(url));
            await actor.attemptsTo(
                Ensure.that(
                    Date.parse(after.lastClickedAt),
                    isGreaterThan(Date.parse(before.lastClickedAt)),
                ),
                Ensure.that(
                    { ...after, lastClickedAt: before.lastClickedAt },
                    equals(before),
                ),
                Send.a(
                    PostRequest.to(
                        `/api/bookmark/click/${Number.MAX_SAFE_INTEGER}`,
                    ),
                ),
                Ensure.that(LastResponse.status(), equals(204)),
            );
        } finally {
            await actor.attemptsTo(CleanUpApiBookmarks(...ids));
        }
    });
});
