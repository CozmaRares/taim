import { Show, SignInButton } from "@clerk/react";
import { createFileRoute } from "@tanstack/react-router";
import { testId } from "@web/testIds";
import { Bookmarks } from "@web/components/bookmarks/Bookmarks";
import { Header } from "@web/components/Header";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
    return (
        <div className="relative flex min-h-dvh flex-col">
            <Header />
            <main
                data-test-id={testId("home.page")}
                className="flex-1 px-(--gutter) py-4 [font-family:initial] [&>*:not(:first-child)]:mt-6"
            >
                <Show when="signed-out">
                    <div data-test-id={testId("home.authActions")}>
                        <SignInButton mode="modal">
                            <button
                                type="button"
                                data-test-id={testId("home.loginButton")}
                                className="cursor-pointer underline-offset-4 hover:underline focus-visible:underline"
                            >
                                Login
                            </button>
                        </SignInButton>
                    </div>
                </Show>
                <Show when="signed-in">
                    <Bookmarks />
                </Show>
            </main>
        </div>
    );
}
