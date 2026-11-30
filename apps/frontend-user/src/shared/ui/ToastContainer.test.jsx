import { act, cleanup, render, screen,fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ToastContainer from "./ToastContainer";

// Test notification expiry independently of Motion's exit frame scheduling.
// The production browser checks exercise the real animation.
vi.mock('framer-motion',async importOriginal => ({...await importOriginal(),AnimatePresence:({children}) => children}));

describe("FE-011 toast lifecycle", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

  it("removes both exact event listeners and pending timers on unmount", () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = render(<ToastContainer />);
    act(() => window.dispatchEvent(new CustomEvent("toast", { detail: "Legacy message" })));
    expect(screen.getByText("Legacy message")).toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    for (const type of ["toast", "koupreng:toast"]) {
      expect(remove).toHaveBeenCalledWith(type, add.mock.calls.find(([event]) => event === type)[1]);
    }
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not schedule duplicate legacy notifications after remount", async () => {
    const first = render(<ToastContainer />); first.unmount();
    render(<ToastContainer />);
    act(() => window.dispatchEvent(new CustomEvent("toast", { detail: "One message" })));
    expect(screen.getAllByText("One message")).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(1);
    await act(async () => {await vi.advanceTimersByTimeAsync(3300);});
    expect(screen.queryByText("One message")).not.toBeInTheDocument();
  });

  it('pauses expiry while a notification is being read and keeps errors persistent', async () => {
    render(<ToastContainer />);
    act(() => window.dispatchEvent(new CustomEvent('koupreng:toast',{detail:{message:'Saved',duration:3000}})));
    fireEvent.pointerEnter(screen.getByRole('status'));
    await act(async () => {await vi.advanceTimersByTimeAsync(4000);});
    expect(screen.getByText('Saved')).toBeInTheDocument();
    fireEvent.pointerLeave(screen.getByRole('status'));
    await act(async () => {await vi.advanceTimersByTimeAsync(3300);});
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    act(() => window.dispatchEvent(new CustomEvent('koupreng:toast',{detail:{message:'Retry the save',type:'error'}})));
    await act(async () => {await vi.advanceTimersByTimeAsync(10000);});
    expect(screen.getByRole('alert')).toHaveTextContent('Retry the save');
  });
});
