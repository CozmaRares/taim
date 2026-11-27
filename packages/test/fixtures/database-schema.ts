import { z } from "zod";
import type { Bookmark } from "@taim/server/rpc";

const bookmarkShape = {
    id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    url: z.url({ protocol: /^https?$/ }),
    title: z.string().nullable(),
    createdAt: z.iso.datetime(),
    lastClickedAt: z.iso.datetime(),
} satisfies { [Key in keyof Bookmark]-?: z.ZodType<Bookmark[Key]> };

export const databaseSeedSchema = z.strictObject({
    bookmarks: z.array(z.strictObject(bookmarkShape)),
});
