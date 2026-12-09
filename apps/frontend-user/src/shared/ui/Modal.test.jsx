import { useLanguageStore } from "@/stores/useLanguageStore";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

beforeEach(() => useLanguageStore.setState({ lang: "en" }));
import Modal from "./Modal";

afterEach(cleanup);
describe("A11Y-001 modal keyboard and background isolation", () => {
  it('recovers logical focus when asynchronous content replaces its focused control', async () => {
    const { rerender } = render(<Modal isOpen title="Preview" onClose={vi.fn()}><button key="first">Loading control</button></Modal>);
    screen.getByRole('button',{ name:'Loading control' }).focus();
    rerender(<Modal isOpen title="Preview" onClose={vi.fn()}><button key="replacement">Ready control</button></Modal>);
    await waitFor(() => expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true));
  });
  it("focuses the dialog, traps forward/reverse Tab, and restores the opener on close", () => {
    const opener = document.createElement("button"); opener.textContent = "Open"; document.body.appendChild(opener); opener.focus();
    const close = vi.fn();
    const { rerender } = render(<Modal isOpen title="Guest editor" onClose={close}><input aria-label="Guest name" /><button>Save</button></Modal>);
    const dialog = screen.getByRole("dialog");
    expect(dialog.contains(document.activeElement)).toBe(true);
    const last = screen.getByRole("button", { name: "Save" }); last.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close modal" }));
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
    fireEvent.keyDown(document, { key: "Escape" }); expect(close).toHaveBeenCalledOnce();
    rerender(<Modal isOpen={false} title="Guest editor" onClose={close} />);
    expect(document.activeElement).toBe(opener); opener.remove();
  });

  it("makes background content inert and restores its previous state", () => {
    const background = document.createElement("main"); document.body.appendChild(background);
    const { unmount } = render(<Modal isOpen title="Dialog"><button>Action</button></Modal>);
    expect(background).toHaveAttribute("inert");
    expect(screen.getByRole("dialog").closest("[inert]")).toBeNull();
    unmount(); expect(background).not.toHaveAttribute("inert"); background.remove();
  });

  it("skips controls inside hidden sections when wrapping Tab focus", () => {
    render(<Modal isOpen title="Print preview" showHeader={false}>
      <button>Zoom</button><button>Exit preview</button>
      <section style={{ display: "none" }}><button>Hidden export</button></section>
    </Modal>);
    const first = screen.getByRole("button", { name: "Zoom" });
    const last = screen.getByRole("button", { name: "Exit preview" });
    last.focus(); fireEvent.keyDown(document, { key: "Tab" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(last).toHaveFocus();
  });

  it("closes only the top nested dialog on Escape and keeps the background locked", () => {
    const parentClose = vi.fn(); const childClose = vi.fn();
    const { rerender } = render(<><Modal isOpen title="Parent" onClose={parentClose}><button>Parent action</button></Modal><Modal isOpen title="Child" onClose={childClose}><button>Child action</button></Modal></>);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(childClose).toHaveBeenCalledOnce(); expect(parentClose).not.toHaveBeenCalled();
    rerender(<><Modal isOpen title="Parent" onClose={parentClose}><button>Parent action</button></Modal><Modal isOpen={false} title="Child" /></>);
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.getByRole("dialog", { name: "Parent" }).closest("[inert]")).toBeNull();
  });

  it("wraps through a closed disclosure without focusing hidden controls", () => {
    render(<Modal isOpen title="Filters" showHeader={false}>
      <button>Search</button>
      <details><summary tabIndex={0}>More filters</summary><button>Hidden filter</button></details>
    </Modal>);
    const first = screen.getByRole("button", { name: "Search" });
    const summary = screen.getByText("More filters");
    summary.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(summary).toHaveFocus();
  });

  it("leaves Escape to an inner control that handled it and blocks dismissal during a pending operation", () => {
    const close = vi.fn();
    const content = <input aria-label="Search options" onKeyDown={event => { if (event.key === "Escape") event.preventDefault(); }} />;
    const { rerender } = render(<Modal isOpen title="Select" onClose={close}>{content}</Modal>);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
    expect(close).not.toHaveBeenCalled();
    rerender(<Modal isOpen title="Select" onClose={close} closeDisabled>{content}</Modal>);
    expect(screen.getByRole("button", { name: "Close modal" })).toBeDisabled();
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByRole("dialog").parentElement);
    expect(close).not.toHaveBeenCalled();
    rerender(<Modal isOpen title="Select" onClose={close}>{content}</Modal>);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(close).toHaveBeenCalledOnce();
  });
});
