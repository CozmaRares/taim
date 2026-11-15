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
            onCancel={event => {
                event.preventDefault();
                if (!submitting.current) {
                    config.onCancel();
                }
            }}
        >
            <h2>{config.title}</h2>
            {config.description && <p>{config.description}</p>}
            <form onSubmit={handleSubmit}>
                <fieldset disabled={saving}>
                    {config.fields.map(field => (
                        <p key={field.name}>
                            <label>
                                {field.label}
                                <input
                                    name={field.name}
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
                    <button type="submit">{config.actionLabel}</button>
                    <button
                        type="button"
                        onClick={config.onCancel}
                        autoFocus={config.fields.length === 0}
                    >
                        Cancel
                    </button>
                </fieldset>
                {error && <p>{error}</p>}
            </form>
        </dialog>
    );
}
