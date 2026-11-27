import { Ensure, equals, includes } from "@/serenity/assertions";
import { describe, it } from "@/serenity/playwright-test";
import { GetRequest, LastResponse, Send } from "@/serenity/rest";
import { By, PageElement, isVisible } from "@/serenity/web";
import homeTestIds from "@taim/web/test-ids/home" with { type: "json" };

describe("Compiled application", () => {
    it("renders the signed-in Clerk user", ({ actor }) =>
        actor.attemptsTo(
            Ensure.that(
                PageElement.located(By.testId(homeTestIds.userMenu)),
                isVisible(),
            ),
        ));

    it("serves the frontend", ({ actor }) =>
        actor.attemptsTo(
            Send.a(
                GetRequest.to("/").using({
                    headers: { Accept: "text/html" },
                }),
            ),
            Ensure.that(LastResponse.status(), equals(200)),
            Ensure.that(
                LastResponse.body<string>(),
                includes('<div id="root">'),
            ),
        ));
});
