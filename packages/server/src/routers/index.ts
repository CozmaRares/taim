// RPC consumers check server source, which requires Bun's ambient declarations.
/// <reference types="bun" />

import { Hono } from "hono";
import { bookmarksRouter } from "./bookmarks";
import type { Bookmark as BookmarkRecord } from "@server/db/schema";

export const apiRouter = new Hono().route("/bookmark", bookmarksRouter);

export type ApiType = typeof apiRouter;

type APIEncode<T> = {
    [K in keyof T]: T[K] extends Date ? string : T[K];
};

export type Bookmark = APIEncode<BookmarkRecord>;
