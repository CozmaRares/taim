import { Task } from "@/serenity/core";
import { Ensure, equals, not } from "@/serenity/assertions";
import {
    Click,
    Enter,
    ExecuteScript,
    Navigate,
    Text,
    isVisible,
} from "@/serenity/web";
import { Bookmarks } from "@/screenplay/elements/bookmarks";
import { Modal } from "@/screenplay/elements/modal";

export const SaveBookmark = (url: string) =>
    Task.where(
        `#actor saves ${url}`,
        Navigate.to(`/api/bookmark/save/${encodeURIComponent(url)}`),
        Ensure.eventually(Text.of(Bookmarks.link(url)), equals(url)),
    );

export const EditBookmark = (url: string, title: string) =>
    Task.where(
        `#actor changes the title of ${url}`,
        Click.on(Bookmarks.edit(url)),
        Enter.theValue(title).into(Bookmarks.titleInput()),
        Click.on(Modal.action()),
        Ensure.eventually(Modal.dialog(), not(isVisible())),
    );

export const DeleteBookmark = (url: string) =>
    Task.where(
        `#actor deletes ${url}`,
        Click.on(Bookmarks.remove(url)),
        Click.on(Modal.action()),
        Ensure.eventually(Modal.dialog(), not(isVisible())),
        Ensure.eventually(Bookmarks.link(url), not(isVisible())),
    );

export const SubmitAgain = () =>
    Task.where(
        "#actor attempts a duplicate form submission",
        ExecuteScript.sync((form: HTMLFormElement) => {
            form.dispatchEvent(
                new Event("submit", { bubbles: true, cancelable: true }),
            );
        }).withArguments(Modal.form()),
    );
