import { env } from "@web/env";

type TestIds = {
    home: typeof import("./home.json");
    notFound: typeof import("./notFound.json");
};

type TestIDKey = StringPaths<TestIds>;
type TestIDTree = { [key: string]: string | TestIDTree };

const testIds: Partial<Record<TestIDKey, string>> = {};
let loading: Promise<void> | undefined;

export function testId(key: TestIDKey): string | undefined {
    return testIds[key];
}

export function loadTestIds(): Promise<void> {
    if (!env.VITE_KEEP_TEST_IDS) {
        return Promise.resolve();
    }
    return (loading ??= Promise.all([
        import("./home.json"),
        import("./notFound.json"),
    ]).then(([home, notFound]) => {
        function flatten(tree: TestIDTree, prefix = "") {
            for (const [key, value] of Object.entries(tree)) {
                const path = prefix ? `${prefix}.${key}` : key;
                if (typeof value === "string") {
                    testIds[path as TestIDKey] = value;
                } else {
                    flatten(value, path);
                }
            }
        }
        flatten({ home: home.default, notFound: notFound.default });
    }));
}

// keep last cause syntax highlighting is broken
type StringPaths<T> = {
    [Key in keyof T & string]: T[Key] extends string
        ? Key
        : T[Key] extends Record<string, unknown>
          ? `${Key}.${StringPaths<T[Key]>}`
          : never;
}[keyof T & string];
