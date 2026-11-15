import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/react";
import { createFileRoute } from "@tanstack/react-router";
import { testId } from "@web/testIds";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
    return (
        <main
            data-test-id={testId("home.page")}
            className="mx-auto my-[20vh] max-w-180 p-8"
        >
            <h1
                data-test-id={testId("home.title")}
                className="mb-6 text-5xl font-bold"
            >
                Taim
            </h1>
            <Show when="signed-out">
                <div
                    data-test-id={testId("home.authActions")}
                    className="flex gap-4"
                >
                    <SignInButton mode="modal">
                        <button
                            type="button"
                            data-test-id={testId("home.signInButton")}
                        >
                            Sign in
                        </button>
                    </SignInButton>
                    <SignUpButton mode="modal">
                        <button
                            type="button"
                            data-test-id={testId("home.signUpButton")}
                        >
                            Sign up
                        </button>
                    </SignUpButton>
                </div>
            </Show>
            <Show when="signed-in">
                <div data-test-id={testId("home.userMenu")}>
                    <UserButton />
                </div>
            </Show>
        </main>
    );
}
