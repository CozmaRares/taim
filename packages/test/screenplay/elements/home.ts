import { element } from "@/screenplay/elements/element";
import homeIds from "@taim/web/test-ids/home" with { type: "json" };
import notFoundIds from "@taim/web/test-ids/notFound" with { type: "json" };

export const Home = {
    login: () => element(homeIds.loginButton, "login button"),
    bookmarks: () => element(homeIds.bookmarks.section, "bookmarks section"),
    notFound: () => element(notFoundIds.title, "page not found heading"),
    returnHome: () => element(notFoundIds.returnHomeLink, "return home link"),
};
