import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
    clientPrefix: "VITE_",
    client: {
        VITE_CLERK_PUBLISHABLE_KEY: z
            .string()
            .regex(
                /^pk_(test|live)_[A-Za-z0-9+/]+=*$/,
                "Set a valid Clerk publishable key in packages/web/.env.local",
            ),
        VITE_KEEP_TEST_IDS: z
            .enum(["true", "false"])
            .default("false")
            .transform(value => value === "true"),
    },
    runtimeEnv: import.meta.env,
    emptyStringAsUndefined: true,
});
