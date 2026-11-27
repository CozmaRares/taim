import {
    Ensure,
    and,
    equals,
    isGreaterThan,
    isLessThan,
    or,
} from "@/serenity/assertions";
import { Task } from "@/serenity/core";
import { DeleteRequest, LastResponse, Send } from "@/serenity/rest";

export const CleanUpApiResource = (path: string) =>
    Task.where(
        `#actor cleans up ${path} through the API`,
        Send.a(DeleteRequest.to(path)),
        Ensure.that(
            LastResponse.status(),
            or(and(isGreaterThan(199), isLessThan(300)), equals(404)),
        ),
    );
