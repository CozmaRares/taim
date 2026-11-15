import { useAuth } from "@clerk/react";
import { useEffect } from "react";
import {
    createRootRoute,
    Link,
    Navigate,
    Outlet,
    useLocation,
} from "@tanstack/react-router";
import { testId } from "@web/testIds";

export const Route = createRootRoute({
    validateSearch: (
        search: Record<string, unknown>,
    ): { restore?: string } => ({
        restore: localRestoreUrl(search.restore),
    }),
    component: Root,
    notFoundComponent: () => (
        <main data-test-id={testId("notFound.page")}>
            <h1 data-test-id={testId("notFound.title")}>Page not found</h1>
            <Link
                data-test-id={testId("notFound.returnHomeLink")}
                to="/"
            >
                Return home
            </Link>
        </main>
    ),
});

function localRestoreUrl(value: unknown): string | undefined {
    if (
        typeof value !== "string" ||
        !value.startsWith("/") ||
        value.startsWith("//") ||
        /[\\\u0000-\u0020\u007f]/.test(value)
    ) {
        return undefined;
    }
    const origin = window.location.origin;
    const url = new URL(value, origin);
    if (url.origin !== origin) {
        return undefined;
    }
    // A restore URL must not start another restore cycle on the home page.
    if (url.pathname === "/") {
        url.searchParams.delete("restore");
    }
    return `${url.pathname}${url.search}${url.hash}`;
}

function Root() {
    const { isLoaded, isSignedIn } = useAuth();
    const location = useLocation();
    const { restore } = Route.useSearch();

    if (!isLoaded) {
        return null;
    }
    if (!isSignedIn && location.pathname !== "/") {
        return (
            <Navigate
                to="/"
                search={{ restore: location.href }}
                replace
            />
        );
    }
    if (isSignedIn && location.pathname === "/" && restore) {
        return <RestoreLocation href={restore} />;
    }
    return <Outlet />;
}

function RestoreLocation({ href }: { href: string }) {
    useEffect(() => {
        window.location.replace(href);
    }, [href]);
    return null;
}
