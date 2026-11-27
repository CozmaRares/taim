import type { Bookmark } from "@taim/server/rpc";
import type { Request } from "@playwright/test";
import { Interaction, Question } from "@/serenity/core";
import { ControlBrowserTest } from "@/screenplay/browser-controls";

export class ResponseDelay {
    private releaseResponse: () => void = () => {};
    private readonly pending = new Promise<void>(resolve => {
        this.releaseResponse = resolve;
    });

    wait() {
        return this.pending;
    }

    release() {
        return Interaction.where(
            "#actor releases this pending response",
            async () => {
                this.releaseResponse();
            },
        );
    }
}

type ResponseOptions = { delay?: ResponseDelay; status?: number };

export class BookmarkApiStub {
    private mutationRequests = 0;
    private clickRequests = 0;
    private readonly recordedMutations = new WeakSet<Request>();

    list(bookmarks: readonly Bookmark[], options: ResponseOptions = {}) {
        return Interaction.where(
            "#actor configures bookmark list responses",
            async actor => {
                await ControlBrowserTest.as(actor).page.route(
                    "**/api/bookmark",
                    async route => {
                        if (route.request().method() !== "GET") {
                            await route.fallback();
                            return;
                        }
                        await options.delay?.wait();
                        const status = options.status ?? 200;
                        await route.fulfill({
                            status,
                            json:
                                status >= 400
                                    ? { error: "Internal server error" }
                                    : { bookmarks },
                        });
                    },
                );
            },
        );
    }

    mutations(id: number, options: ResponseOptions = {}) {
        return Interaction.where(
            "#actor configures bookmark mutation responses",
            async actor => {
                await ControlBrowserTest.as(actor).page.route(
                    `**/api/bookmark/${id}`,
                    async route => {
                        const request = route.request();
                        const method = request.method();
                        if (method !== "PATCH" && method !== "DELETE") {
                            await route.fallback();
                            return;
                        }
                        this.recordMutation(request);
                        await options.delay?.wait();
                        const status =
                            options.status ?? (method === "DELETE" ? 204 : 200);
                        if (status === 204) {
                            await route.fulfill({ status });
                            return;
                        }
                        const json =
                            status === 404
                                ? { error: "Bookmark not found" }
                                : method === "DELETE" && status >= 500
                                  ? { error: "Internal server error" }
                                  : status < 400;
                        await route.fulfill({ status, json });
                    },
                );
            },
        );
    }

    observeMutations() {
        return Interaction.where("#actor records bookmark mutations", actor => {
            ControlBrowserTest.as(actor).page.on("request", request => {
                if (
                    /^\/api\/bookmark\/[^/]+$/.test(
                        new URL(request.url()).pathname,
                    ) &&
                    ["PATCH", "DELETE"].includes(request.method())
                ) {
                    this.recordMutation(request);
                }
            });
        });
    }

    failingClick(id: number, destination: string) {
        return Interaction.where(
            "#actor simulates unavailable click tracking",
            async actor => {
                const page = ControlBrowserTest.as(actor).page;
                await page.route(`**/api/bookmark/click/${id}`, async route => {
                    if (route.request().method() !== "POST") {
                        await route.fallback();
                        return;
                    }
                    this.clickRequests++;
                    await route.abort();
                });
                await page.route(destination, route =>
                    route.fulfill({ body: "Destination reached" }),
                );
            },
        );
    }

    mutationCount() {
        return Question.about(
            "the number of bookmark mutations",
            () => this.mutationRequests,
        );
    }

    clickCount() {
        return Question.about(
            "the number of tracked bookmark clicks",
            () => this.clickRequests,
        );
    }

    private recordMutation(request: Request) {
        if (!this.recordedMutations.has(request)) {
            this.recordedMutations.add(request);
            this.mutationRequests++;
        }
    }
}
