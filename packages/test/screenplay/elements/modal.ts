import { element } from "@/screenplay/elements/element";
import modalIds from "@taim/web/test-ids/formModal" with { type: "json" };

export const Modal = {
    dialog: () => element(modalIds.dialog, "modal dialog"),
    getInput: (testId: string) =>
        element(testId, "modal input").of(Modal.dialog()),
    form: () => element(modalIds.form, "modal form").of(Modal.dialog()),
    action: () =>
        element(modalIds.actionButton, "confirm modal action").of(
            Modal.dialog(),
        ),
    cancel: () =>
        element(modalIds.cancelButton, "cancel modal action").of(
            Modal.dialog(),
        ),
    error: () =>
        element(modalIds.error, "modal action error").of(Modal.dialog()),
};
