import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { env } from "@/env";
import {
    deleteBookmark,
    getBookmarks,
    clickBookmark,
    saveBookmark,
    updateBookmark,
} from "@/db/dal";

const urlSchema = z
    .string()
    .max(1024 * 8)
    .refine(value => {
        try {
            const url = new URL(value);
            return ["http:", "https:"].includes(url.protocol);
        } catch {
            return false;
        }
    }, "Expected HTTP or HTTPS");
const titleSchema = z.string().trim().min(1).max(1000);

const idSchema = z.object({
    id: z
        .string()
        .regex(/^[1-9]\d*$/)
        .transform(Number)
        .pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER)),
});

export const bookmarksRouter = new Hono()
    .get("/", async c => {
        const result = await getBookmarks();
        if (result.isErr()) {
            throw new Error("Request failed", { cause: result.error });
        }
        return c.json({ bookmarks: result.value });
    })
    .get(
        "/save/:url",
        zValidator("param", z.object({ url: urlSchema })),
        zValidator("query", z.object({ return: z.string().optional() })),
        async c => {
            const { url } = c.req.valid("param");
            const result = await saveBookmark(url);
            if (result.isErr()) {
                return c.json(false, 500);
            }

            c.header("Cache-Control", "no-store");

            if (c.req.valid("query").return !== undefined) {
                return c.redirect(url, 303);
            }

            if (env.NODE_ENV === "development") {
                const frontend = new URL("/", c.req.url);
                const host = c.req
                    .header("X-Forwarded-Host")
                    ?.split(",")[0]
                    ?.trim();
                const protocol = c.req
                    .header("X-Forwarded-Proto")
                    ?.split(",")[0]
                    ?.trim();

                if (host) {
                    const forwarded = `${protocol}://${host}/`;
                    if (URL.canParse(forwarded)) {
                        const origin = new URL(forwarded);
                        if (
                            origin.hostname === frontend.hostname &&
                            origin.host === host
                        ) {
                            return c.redirect(origin.origin + "/", 303);
                        }
                    }
                }
            }

            return c.redirect("/", 303);
        },
    )
    .post("/click/:id", zValidator("param", idSchema), async c => {
        await clickBookmark(c.req.valid("param").id);
        return c.body(null, 204);
    })
    .patch(
        "/:id",
        zValidator("param", idSchema),
        zValidator(
            "json",
            z
                .object({
                    title: titleSchema.nullable(),
                })
                .strict(),
        ),
        async c => {
            const result = await updateBookmark(
                c.req.valid("param").id,
                c.req.valid("json"),
            );
            if (result.isErr()) {
                return c.json(false, 500);
            }
            if (!result.value) {
                return c.json({ error: "Bookmark not found" }, 404);
            }
            return c.json(true, 200);
        },
    )
    .delete("/:id", zValidator("param", idSchema), async c => {
        const result = await deleteBookmark(c.req.valid("param").id);
        if (result.isErr()) {
            throw new Error("Request failed", { cause: result.error });
        }
        if (!result.value) {
            return c.json({ error: "Bookmark not found" }, 404);
        }
        return c.body(null, 204);
    });
