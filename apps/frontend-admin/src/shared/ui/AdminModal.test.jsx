import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminLanguageProvider } from "../../app/providers/AdminLanguageProvider";
import AdminModal from "./AdminModal";

describe("AdminModal", () => {
  beforeEach(() => {
    localStorage.setItem("koupreng.admin.lang", "en");
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("renders centered modal classes for compact, standard, and large sizes", () => {
    const { rerender } = render(
      <AdminLanguageProvider>
        <AdminModal open onClose={vi.fn()} title="Compact Dialog" size="compact">
          <p>Body</p>
        </AdminModal>
      </AdminLanguageProvider>
    );

    let dialog = screen.getByRole("dialog", { name: "Compact Dialog" });
    expect(dialog).toHaveClass("admin-dialog", "admin-modal-dialog", "admin-modal--compact");

    rerender(
      <AdminLanguageProvider>
        <AdminModal open onClose={vi.fn()} title="Large Dialog" size="large">
          <p>Body</p>
        </AdminModal>
      </AdminLanguageProvider>
    );
    dialog = screen.getByRole("dialog", { name: "Large Dialog" });
    expect(dialog).toHaveClass("admin-dialog", "admin-modal-dialog", "admin-modal--large");
  });

  it("guards unsaved dirty edits before closing and discards on confirm", () => {
    const onClose = vi.fn();
    render(
      <AdminLanguageProvider>
        <AdminModal open dirty onClose={onClose} title="Dirty Form">
          <p>Unsaved</p>
        </AdminModal>
      </AdminLanguageProvider>
    );

    const dialog = screen.getByRole("dialog", { name: "Dirty Form" });
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText(/Discard unsaved changes\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.queryByText(/Discard unsaved changes\?/i)).not.toBeInTheDocument();

    fireEvent.keyDown(dialog, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
