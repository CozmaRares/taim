import { describe, unauthenticatedIt } from "@/serenity/playwright-test";
import { Ensure, equals, not } from "@/serenity/assertions";
import { Click, Navigate, Page, isVisible } from "@/serenity/web";
import { PrepareClerk, SignIn, SignOut } from "@/screenplay/browser-controls";
import { Home } from "@/screenplay/elements/home";

describe("Login path restoration", () => {
    unauthenticatedIt(
        "shows login and restores the original local path, query and fragment after sign-in",
        async ({ actor, baseURL }) => {
            const destination = "/missing-page?view=saved#section";
            await actor.attemptsTo(
                PrepareClerk(),
                Navigate.to(destination),
                Ensure.eventually(Home.login(), isVisible()),
                Ensure.that(Home.bookmarks(), not(isVisible())),
                Ensure.eventually(
                    Page.current().url().href,
                    equals(
                        new URL(
                            `/?restore=${encodeURIComponent(destination)}`,
                            baseURL,
                        ).href,
                    ),
                ),
                SignIn(),
            );
            try {
                await actor.attemptsTo(
                    Ensure.eventually(
                        Page.current().url().href,
                        equals(new URL(destination, baseURL).href),
                    ),
                    Ensure.eventually(Home.notFound(), isVisible()),
                    Click.on(Home.returnHome()),
                    Ensure.eventually(Home.bookmarks(), isVisible()),
                );
            } finally {
                await actor.attemptsTo(SignOut());
            }
        },
    );

    [
        {
            name: "rejects an external restore URL",
            restore: "https://example.com",
            destination: "/",
        },
        {
            name: "rejects a protocol-relative restore URL",
            restore: "//example.com",
            destination: "/",
        },
        {
            name: "rejects a restore URL containing a backslash",
            restore: "/\\example.com",
            destination: "/",
        },
        {
            name: "rejects a restore URL containing a space",
            restore: "/path with space",
            destination: "/",
        },
        {
            name: "rejects a restore URL containing a newline",
            restore: "/path\nnext",
            destination: "/",
        },
        {
            name: "removes recursive home restores",
            restore: "/?restore=%2Fmissing-page&keep=1#section",
            destination: "/?keep=1#section",
        },
    ].forEach(({ name, restore, destination }) => {
        unauthenticatedIt(
            `${name} after sign-in`,
            async ({ actor, baseURL }) => {
                await actor.attemptsTo(
                    PrepareClerk(),
                    Navigate.to(`/?restore=${encodeURIComponent(restore)}`),
                    Ensure.eventually(Home.login(), isVisible()),
                    Ensure.that(Home.bookmarks(), not(isVisible())),
                );
                try {
                    await actor.attemptsTo(
                        SignIn(),
                        Ensure.eventually(
                            Page.current().url().href,
                            equals(new URL(destination, baseURL).href),
                        ),
                        Ensure.eventually(Home.bookmarks(), isVisible()),
                    );
                } finally {
                    await actor.attemptsTo(SignOut());
                }
            },
        );
    });
});
