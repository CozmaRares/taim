import { CallAnApi } from "@/serenity/rest";
import { clerk, setupClerkTestingToken } from "@clerk/testing/playwright";
import type { Page } from "@playwright/test";
import { Ability, Interaction } from "@/serenity/core";
import { env } from "@/env";

export class ControlBrowserTest extends Ability {
    constructor(readonly page: Page) {
        super();
    }
}

export const PrepareClerk = () =>
    Interaction.where("#actor prepares the Clerk testing session", actor =>
        setupClerkTestingToken({ page: ControlBrowserTest.as(actor).page }),
    );

export const SignIn = () =>
    Interaction.where("#actor signs in with the test account", actor =>
        clerk.signIn({
            page: ControlBrowserTest.as(actor).page,
            emailAddress: env.CLERK_TEST_USER_EMAIL,
        }),
    );

export const SignOut = () =>
    Interaction.where("#actor signs out", actor =>
        clerk.signOut({ page: ControlBrowserTest.as(actor).page }),
    );

export const AuthenticateApi = () =>
    Interaction.where(
        "#actor authenticates API requests with the signed-in session",
        async actor => {
            const token = await ControlBrowserTest.as(actor).page.evaluate(
                async () => {
                    const clerk = (
                        window as unknown as {
                            Clerk: {
                                session: { getToken(): Promise<string | null> };
                            };
                        }
                    ).Clerk;
                    return clerk.session.getToken();
                },
            );
            if (!token) {
                throw new Error(
                    "The signed-in session did not provide an API token.",
                );
            }
            CallAnApi.as(actor).modifyConfig(config => {
                config.headers.common.Authorization = `Bearer ${token}`;
                config.maxRedirects = 0;
            });
        },
    );
