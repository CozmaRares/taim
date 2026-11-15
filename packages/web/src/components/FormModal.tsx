import { useEffect, useRef, useState, type SubmitEvent } from "react";

export type ModalField<Name extends string = string> = {
    name: Name;
    label: string;
    type:
        | "text"
        | "url"
        | "email"
        | "number"
        | "password"
        | "tel"
        | "search"
        | "date"
        | "time"
        | "datetime-local";
    initialValue?: string;
    required?: boolean;
    maxLength?: number;
    min?: string | number;
    max?: string | number;
    step?: string | number;
};

export type FormModalConfig<Name extends string> = {
    title: string;
    description?: string;
    fields: readonly ModalField<Name>[];
    autofocus?: Name | "action" | "cancel";
    actionLabel: string;
    onActionSelect: (values: Record<Name, string>) => void | Promise<void>;
    onCancel: () => void;
};

export function FormModal<Name extends string>({
    config,
}: {
    config: FormModalConfig<Name>;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const submitting = useRef(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) {
            return;
        }
        const data = new FormData(event.currentTarget);
        const values = Object.fromEntries(
            config.fields.map(field => [
                field.name,
                String(data.get(field.name) ?? ""),
            ]),
        ) as Record<Name, string>;
        submitting.current = true;
        setSaving(true);
        setError(null);
        try {
            await config.onActionSelect(values);
        } catch (cause) {
            setError(
                cause instanceof Error
                    ? cause.message
                    : "Could not perform action.",
            );
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    }

    return (
        <dialog
            ref={dialog}
            className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,100vw-2rem)] overflow-y-auto rounded-lg border border-background-700 bg-background-900 p-4 text-text-100 backdrop:bg-background-950/75 backdrop:backdrop-blur-[14px] [&>*+*]:mt-4"
            onCancel={event => {
                event.preventDefault();
                if (!submitting.current) {
                    config.onCancel();
                }
            }}
        >
            <h2 className="text-[2rem] font-bold">{config.title}</h2>
            {config.description && (
                <p className="break-all">{config.description}</p>
            )}
            <form onSubmit={handleSubmit}>
                <fieldset
                    disabled={saving}
                    className="flex min-w-0 flex-col gap-4"
                >
                    {config.fields.map(field => (
                        <p key={field.name}>
                            <label className="flex flex-col gap-1">
                                {field.label}
                                <input
                                    className="w-full rounded-sm border border-background-950 bg-background-950 p-2 text-text-100 focus:border-text-50 focus:outline-none"
                                    name={field.name}
                                    autoFocus={config.autofocus === field.name}
                                    type={field.type}
                                    defaultValue={field.initialValue ?? ""}
                                    required={field.required}
                                    maxLength={field.maxLength}
                                    min={field.min}
                                    max={field.max}
                                    step={field.step}
                                />
                            </label>
                        </p>
                    ))}
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            type="button"
                            className="cursor-pointer rounded-sm bg-text-50 px-4 py-2 text-background-950 disabled:opacity-50"
                            onClick={config.onCancel}
                            autoFocus={config.autofocus === "cancel"}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            autoFocus={config.autofocus === "action"}
                            className="cursor-pointer rounded-sm bg-primary-300 px-4 py-2 text-background-950 disabled:opacity-50"
                        >
                            {config.actionLabel}
                        </button>
                    </div>
                </fieldset>
                {error && <p className="mt-4">{error}</p>}
            </form>
        </dialog>
    );
}
