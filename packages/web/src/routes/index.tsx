import { Show, SignInButton, UserButton } from "@clerk/react";
import { createFileRoute } from "@tanstack/react-router";
import { testId } from "@web/testIds";
import { Bookmarks } from "@web/components/bookmarks/Bookmarks";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
    return (
        <main data-test-id={testId("home.page")}>
            <h1 data-test-id={testId("home.title")}>Taim</h1>
            <Show when="signed-out">
                <div data-test-id={testId("home.authActions")}>
                    <SignInButton mode="modal">
                        <button
                            type="button"
                            data-test-id={testId("home.loginButton")}
                        >
                            Login
                        </button>
                    </SignInButton>
                </div>
            </Show>
            <Show when="signed-in">
                <div data-test-id={testId("home.userMenu")}>
                    <UserButton />
                </div>
                <Bookmarks />
            </Show>
        </main>
    );
}
