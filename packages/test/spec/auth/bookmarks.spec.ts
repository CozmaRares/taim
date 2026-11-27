import { describe, unauthenticatedIt } from "@/serenity/playwright-test";
import {
    GetRequest,
    PatchRequest,
    DeleteRequest,
    PostRequest,
    LastResponse,
    Send,
} from "@/serenity/rest";
import { Ensure, equals } from "@/serenity/assertions";

describe("Bookmark authentication", () => {
    unauthenticatedIt("rejects unauthenticated RPC requests", ({ actor }) =>
        actor.attemptsTo(
            Send.a(GetRequest.to("/api/bookmark")),
            Ensure.that(LastResponse.status(), equals(401)),
            Ensure.that(
                LastResponse.body<{ error: string }>(),
                equals({ error: "Unauthorized" }),
            ),
        ),
    );

    [
        GetRequest.to(
            `/api/bookmark/save/${encodeURIComponent("https://example.com")}`,
        ),
        PatchRequest.to("/api/bookmark/1").with({ title: "Unauthorized" }),
        DeleteRequest.to("/api/bookmark/1"),
        PostRequest.to("/api/bookmark/click/1"),
    ].forEach(request => {
        unauthenticatedIt(`rejects unauthenticated ${request}`, ({ actor }) =>
            actor.attemptsTo(
                Send.a(request),
                Ensure.that(LastResponse.status(), equals(401)),
                Ensure.that(
                    LastResponse.body<{ error: string }>(),
                    equals({ error: "Unauthorized" }),
                ),
            ),
        );
    });
});
