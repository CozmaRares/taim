import { env } from "@/env";

const loaders = {
    formModal: () => import("./formModal.json"),
    home: () => import("./home.json"),
    notFound: () => import("./notFound.json"),
};

type TestIds = {
    [Namespace in keyof typeof loaders]: Awaited<
        ReturnType<(typeof loaders)[Namespace]>
    >["default"];
};

export type TestIDKey = StringPaths<TestIds>;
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
    return (loading ??= Promise.all(
        Object.entries(loaders).map(async ([namespace, load]) => {
            const { default: tree } = await load();
            flatten(tree, namespace);
        }),
    ).then(() => {}));
}

function flatten(tree: TestIDTree, prefix: string) {
    for (const [key, value] of Object.entries(tree)) {
        const path = `${prefix}.${key}`;
        if (typeof value === "string") {
            testIds[path as TestIDKey] = value;
        } else {
            flatten(value, path);
        }
    }
}

// keep last, syntax highlighting is broken
type StringPaths<T> = {
    [Key in keyof T & string]: T[Key] extends string
        ? Key
        : T[Key] extends Record<string, unknown>
          ? `${Key}.${StringPaths<T[Key]>}`
          : never;
}[keyof T & string];
