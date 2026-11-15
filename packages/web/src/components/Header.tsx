import { Show, UserButton } from "@clerk/react";
import { Link } from "@tanstack/react-router";
import { testId } from "@web/testIds";

export function Header() {
    return (
        <header className="sticky inset-x-0 top-0 z-10 flex items-center justify-between gap-4 border-b border-primary-300/50 px-(--gutter) py-2 backdrop-blur-[14px]">
            <div className="flex items-center gap-3">
                <Show when="signed-in">
                    <div
                        data-test-id={testId("home.userMenu")}
                        className="flex items-center"
                    >
                        <UserButton />
                    </div>
                </Show>
                <h1
                    data-test-id={testId("home.title")}
                    className="text-2xl leading-normal font-bold"
                >
                    <Link to="/">Taim</Link>
                </h1>
            </div>
            <nav className="flex items-center gap-3 text-base leading-normal">
                <Link
                    to="/"
                    activeOptions={{ exact: true }}
                    activeProps={{
                        className: "underline",
                    }}
                    className="underline-offset-[0.25em] hover:underline"
                >
                    Home
                </Link>
            </nav>
        </header>
    );
}
