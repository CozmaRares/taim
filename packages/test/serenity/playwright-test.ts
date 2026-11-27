import { it as base } from "@serenity-js/playwright-test";
import {
    ControlBrowserTest,
    PrepareClerk,
    SignIn,
    SignOut,
} from "@/screenplay/browser-controls";
import { Navigate } from "@/serenity/web";

export * from "@serenity-js/playwright-test";
export const unauthenticatedIt = base.extend({
    actor: async ({ actor, page }, use) => {
        actor.whoCan(new ControlBrowserTest(page));
        await use(actor);
    },
});

export const it = unauthenticatedIt.extend({
    actor: async ({ actor, baseURL }, use) => {
        if (!baseURL) {
            throw new Error("Configure Playwright baseURL before using actor.");
        }

        await actor.attemptsTo(PrepareClerk(), Navigate.to("/"), SignIn());

        try {
            await use(actor);
        } finally {
            await actor.attemptsTo(SignOut());
        }
    },
});
