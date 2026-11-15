import { hc, type InferResponseType } from "hono/client";
import type { ApiType } from "./routers";

// Compute the client type in the server's TypeScript environment.
const client = hc<ApiType>("");
export type Client = typeof client;
export type { ApiType } from "./routers";
export type Bookmark = InferResponseType<
    Client["bookmark"]["$get"]
>["bookmarks"][number];

export const createRpcClient = (...args: Parameters<typeof hc>): Client =>
    hc<ApiType>(...args);
