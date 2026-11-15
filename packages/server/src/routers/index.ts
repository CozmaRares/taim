// RPC consumers check server source, which requires Bun's ambient declarations.
/// <reference types="bun" />

import { Hono } from "hono";
import { bookmarksRouter } from "./bookmarks";

export const apiRouter = new Hono().route("/bookmark", bookmarksRouter);

export type ApiType = typeof apiRouter;
