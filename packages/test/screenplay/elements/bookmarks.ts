import { equals } from "@/serenity/assertions";
import { Attribute, By, PageElements } from "@/serenity/web";
import { element } from "@/screenplay/elements/element";
import { Modal } from "@/screenplay/elements/modal";
import homeIds from "@taim/web/test-ids/home" with { type: "json" };

export const Bookmarks = {
    titleInput: () =>
        Modal.getInput(homeIds.bookmarks.titleInput).describedAs(
            "bookmark title input",
        ),
    links: () =>
        PageElements.located(By.testId(homeIds.bookmarks.link)).describedAs(
            "bookmark links",
        ),
    link: (url: string) =>
        Bookmarks.links()
            .where(Attribute.called("href"), equals(url))
            .first()
            .describedAs(`bookmark for ${url}`),
    row: (url: string) =>
        element(homeIds.bookmarks.item, "bookmark row")
            .closestTo(Bookmarks.link(url))
            .describedAs(`row for ${url}`),
    edit: (url: string) =>
        element(homeIds.bookmarks.editButton, "edit bookmark button").of(
            Bookmarks.row(url),
        ),
    remove: (url: string) =>
        element(homeIds.bookmarks.deleteButton, "delete bookmark button").of(
            Bookmarks.row(url),
        ),
    loading: () =>
        element(homeIds.bookmarks.loading, "bookmark loading message"),
    empty: () => element(homeIds.bookmarks.empty, "empty bookmarks message"),
    error: () => element(homeIds.bookmarks.error, "bookmark load error"),
};
