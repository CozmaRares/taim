import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import {
    deleteBookmark,
    getBookmarks,
    clickBookmark,
    saveBookmark,
    updateBookmark,
} from "@server/db/dal";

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
        async c => {
            const { url } = c.req.valid("param");
            const result = await saveBookmark(url);
            return c.json(result.isOk(), result.isOk() ? 200 : 500);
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
                    url: urlSchema.optional(),
                    title: titleSchema.nullable().optional(),
                })
                .strict()
                .refine(
                    value =>
                        value.url !== undefined || value.title !== undefined,
                ),
        ),
        async c => {
            const result = await updateBookmark(
                c.req.valid("param").id,
                c.req.valid("json"),
            );
            return c.json(result.isOk(), result.isOk() ? 200 : 500);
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
