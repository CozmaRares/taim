import seed from "@/fixtures/database";
import { Ensure, equals, includes, not } from "@/serenity/assertions";
import { Duration, Task } from "@/serenity/core";
import { describe, it } from "@/serenity/playwright-test";
import {
    Attribute,
    By,
    Click,
    Enter,
    Key,
    Navigate,
    Page,
    PageElement,
    Press,
    Text,
    Value,
    isActive,
    isEnabled,
    isVisible,
} from "@/serenity/web";
import { AuthenticateApi } from "@/screenplay/browser-controls";
import {
    BookmarkApiStub,
    ResponseDelay,
} from "@/screenplay/actions/bookmarks/stub";
import {
    CleanUpApiBookmarks,
    LoadBookmarks,
    RememberBookmarkIds,
} from "@/screenplay/actions/bookmarks/api";
import { Bookmarks } from "@/screenplay/elements/bookmarks";
import { Modal } from "@/screenplay/elements/modal";
import {
    DeleteBookmark,
    EditBookmark,
    SaveBookmark,
    SubmitAgain,
} from "@/screenplay/actions/bookmarks";

const [bookmark] = seed.bookmarks;

const ShowBookmark = (api: BookmarkApiStub) =>
    Task.where(
        "#actor views a saved bookmark",
        api.list([bookmark]),
        Navigate.reloadPage(),
        Ensure.eventually(
            Text.of(Bookmarks.link(bookmark.url)),
            equals(bookmark.url),
        ),
    );

describe("Bookmarks", () => {
    it("renders the seeded bookmarks from the database", async ({ actor }) => {
        for (const bookmark of seed.bookmarks) {
            await actor.attemptsTo(
                Ensure.eventually(
                    Text.of(Bookmarks.link(bookmark.url)),
                    equals(bookmark.title ?? bookmark.url),
                ),
                Ensure.that(
                    Attribute.called("href").of(Bookmarks.link(bookmark.url)),
                    equals(bookmark.url),
                ),
            );
        }
    });

    it("saves, edits, clears and deletes a persistent bookmark", async ({
        actor,
    }) => {
        const url = `https://example.com/${crypto.randomUUID()}?a=1&b=2#read`;
        const ids: number[] = [];
        try {
            await actor.attemptsTo(
                AuthenticateApi(),
                SaveBookmark(url),
                LoadBookmarks(),
                RememberBookmarkIds(ids, url),
                Ensure.that(
                    Attribute.called("href").of(Bookmarks.link(url)),
                    equals(url),
                ),
                SaveBookmark(url),
                Ensure.that(
                    Bookmarks.links()
                        .where(Attribute.called("href"), equals(url))
                        .count(),
                    equals(1),
                ),
                Click.on(Bookmarks.edit(url)),
                Ensure.eventually(Bookmarks.titleInput(), isActive()),
                Enter.theValue("  Reading list  ").into(Bookmarks.titleInput()),
                Click.on(Modal.action()),
                Ensure.eventually(Modal.dialog(), not(isVisible())),
                Navigate.reloadPage(),
                Ensure.eventually(
                    Text.of(Bookmarks.link(url)),
                    equals("Reading list"),
                ),
                Ensure.that(
                    Attribute.called("href").of(Bookmarks.link(url)),
                    equals(url),
                ),
                Click.on(Bookmarks.edit(url)),
                Ensure.eventually(
                    Value.of(Bookmarks.titleInput()),
                    equals("Reading list"),
                ),
                Click.on(Modal.cancel()),
                EditBookmark(url, "   "),
                Ensure.eventually(Text.of(Bookmarks.link(url)), equals(url)),
                Navigate.reloadPage(),
                Ensure.eventually(Text.of(Bookmarks.link(url)), equals(url)),
                Click.on(Bookmarks.remove(url)),
                Ensure.eventually(Text.of(Modal.dialog()), includes(url)),
                Ensure.eventually(Modal.action(), isActive()),
                Click.on(Modal.cancel()),
                DeleteBookmark(url),
                Navigate.reloadPage(),
                Ensure.eventually(Bookmarks.link(url), not(isVisible())),
            );
        } finally {
            await actor.attemptsTo(CleanUpApiBookmarks(...ids));
        }
    });

    it("shows loading and empty states", async ({ actor }) => {
        const api = new BookmarkApiStub();
        const response = new ResponseDelay();
        try {
            await actor.attemptsTo(
                api.list([], { delay: response }),
                Navigate.reloadPage(),
                Ensure.eventually(Bookmarks.loading(), isVisible()),
            );
        } finally {
            await actor.attemptsTo(response.release());
        }
        await actor.attemptsTo(
            Ensure.eventually(Bookmarks.empty(), isVisible()),
        );
    });

    it("shows a load failure", ({ actor }) =>
        actor.attemptsTo(
            new BookmarkApiStub().list([], { status: 500 }),
            Navigate.reloadPage(),
            Ensure.eventually(
                Text.of(Bookmarks.error()),
                equals("Could not load bookmarks."),
            ).timeoutAfter(Duration.ofSeconds(15)),
        ));

    it("cancels edits and deletions with Cancel or Escape without sending a mutation", async ({
        actor,
    }) => {
        const api = new BookmarkApiStub();
        await actor.attemptsTo(ShowBookmark(api), api.observeMutations());
        for (const action of ["Edit", "Delete"]) {
            for (const cancellation of ["button", "escape"]) {
                await actor.attemptsTo(
                    Click.on(
                        action === "Edit"
                            ? Bookmarks.edit(bookmark.url)
                            : Bookmarks.remove(bookmark.url),
                    ),
                );
                if (action === "Edit") {
                    await actor.attemptsTo(
                        Enter.theValue("Unsaved").into(Bookmarks.titleInput()),
                    );
                }
                await actor.attemptsTo(
                    cancellation === "button"
                        ? Click.on(Modal.cancel())
                        : Press.the(Key.Escape),
                    Ensure.eventually(Modal.dialog(), not(isVisible())),
                    Ensure.that(Bookmarks.link(bookmark.url), isVisible()),
                );
            }
        }
        await actor.attemptsTo(Ensure.that(api.mutationCount(), equals(0)));
    });

    for (const action of ["Edit", "Delete"] as const) {
        it(`keeps ${action.toLowerCase()} open on failure and allows retry`, async ({
            actor,
        }) => {
            const api = new BookmarkApiStub();
            await actor.attemptsTo(
                ShowBookmark(api),
                api.mutations(bookmark.id, { status: 500 }),
                Click.on(
                    action === "Edit"
                        ? Bookmarks.edit(bookmark.url)
                        : Bookmarks.remove(bookmark.url),
                ),
            );
            if (action === "Edit") {
                await actor.attemptsTo(
                    Enter.theValue("New title").into(Bookmarks.titleInput()),
                );
            }
            await actor.attemptsTo(
                Click.on(Modal.action()),
                Ensure.eventually(
                    Text.of(Modal.error()),
                    equals(
                        `Could not ${action === "Edit" ? "update" : "delete"} bookmark.`,
                    ),
                ),
                Ensure.that(Modal.action(), isEnabled()),
                Click.on(Modal.action()),
                Ensure.eventually(api.mutationCount(), equals(2)),
                Ensure.that(Modal.dialog(), isVisible()),
            );
        });
    }

    it("blocks duplicate submissions and dismissal while saving", async ({
        actor,
    }) => {
        const api = new BookmarkApiStub();
        const listResponse = new ResponseDelay();
        const mutationResponse = new ResponseDelay();
        try {
            await actor.attemptsTo(
                api.list([bookmark], { delay: listResponse }),
                api.mutations(bookmark.id, { delay: mutationResponse }),
                api.observeMutations(),
                Navigate.reloadPage(),
                Ensure.eventually(Bookmarks.loading(), isVisible()),
                listResponse.release(),
                Ensure.eventually(Bookmarks.link(bookmark.url), isVisible()),
                Click.on(Bookmarks.edit(bookmark.url)),
                Enter.theValue("New title").into(Bookmarks.titleInput()),
                Click.on(Modal.action()),
                Ensure.eventually(api.mutationCount(), equals(1)),
                Ensure.eventually(Bookmarks.titleInput(), not(isEnabled())),
                Ensure.that(Modal.cancel(), not(isEnabled())),
                Ensure.that(Modal.action(), not(isEnabled())),
                Press.the(Key.Escape),
                SubmitAgain(),
                Ensure.that(Modal.dialog(), isVisible()),
                Ensure.that(api.mutationCount(), equals(1)),
            );
        } finally {
            await actor.attemptsTo(
                listResponse.release(),
                mutationResponse.release(),
            );
        }
        await actor.attemptsTo(
            Ensure.eventually(Modal.dialog(), not(isVisible())),
        );
    });

    it("closes deletion and refreshes the list after a successful response", async ({
        actor,
    }) => {
        const api = new BookmarkApiStub();
        await actor.attemptsTo(
            ShowBookmark(api),
            api.mutations(bookmark.id),
            Click.on(Bookmarks.remove(bookmark.url)),
            api.list([]),
            Click.on(Modal.action()),
            Ensure.eventually(Modal.dialog(), not(isVisible())),
            Ensure.eventually(Bookmarks.empty(), isVisible()),
            Ensure.that(api.mutationCount(), equals(1)),
        );
    });

    it("tracks pointer activation without preventing navigation when tracking fails", async ({
        actor,
    }) => {
        const api = new BookmarkApiStub();
        try {
            await actor.attemptsTo(
                ShowBookmark(api),
                api.failingClick(bookmark.id, bookmark.url),
                Click.on(Bookmarks.link(bookmark.url)),
                Ensure.eventually(api.clickCount(), equals(1)),
                Ensure.eventually(
                    Page.current().url().href,
                    equals(bookmark.url),
                ),
                Ensure.eventually(
                    Text.of(PageElement.located(By.tagName("body"))),
                    equals("Destination reached"),
                ),
            );
        } finally {
            await actor.attemptsTo(Navigate.to("/"));
        }
    });
});
