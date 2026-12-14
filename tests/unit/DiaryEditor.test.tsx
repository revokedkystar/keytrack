import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DiaryEditor } from "@/components/diary/DiaryEditor";
import { draftKey, serialiseDraft } from "@/components/diary/diary-draft";
import type { DiaryEntryDto } from "@/lib/db/queries/diary";

const updateDiaryEntry = vi.fn();

vi.mock("@/actions/diary.actions", () => ({
  updateDiaryEntry: (input: unknown) => updateDiaryEntry(input),
  deleteDiaryEntry: vi.fn(),
  togglePinDiaryEntry: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));

const ENTRY: DiaryEntryDto = {
  id: "00000004-0000-4000-8000-000000000001",
  entryDate: "2026-12-08",
  title: "Reflow notes",
  contentMd: "Saved text",
  tags: ["lab"],
  isPinned: false,
  updatedAt: "2026-12-08T10:00:00.000Z",
};

describe("DiaryEditor", () => {
  beforeEach(() => {
    updateDiaryEntry.mockReset();
    updateDiaryEntry.mockResolvedValue({
      ok: true,
      data: { id: ENTRY.id, updatedAt: "2026-12-08T12:00:00.000Z" },
    });
  });

  it("keeps every change as a local draft before saving", () => {
    render(<DiaryEditor entry={ENTRY} />);
    fireEvent.change(screen.getByLabelText("Entry"), { target: { value: "New thought" } });
    const stored = JSON.parse(window.localStorage.getItem(draftKey(ENTRY.id)) ?? "{}") as {
      contentMd?: string;
    };
    expect(stored.contentMd).toBe("New thought");
    expect(screen.getByText("Draft saved on this device")).toBeTruthy();
    expect(updateDiaryEntry).not.toHaveBeenCalled();
  });

  it("saves to the server on Cmd+S and clears the draft", async () => {
    render(<DiaryEditor entry={ENTRY} />);
    const body = screen.getByLabelText("Entry");
    fireEvent.change(body, { target: { value: "Ramp rate fixed" } });
    await act(async () => {
      fireEvent.keyDown(body, { key: "s", metaKey: true });
    });
    expect(updateDiaryEntry).toHaveBeenCalledWith(
      expect.objectContaining({ id: ENTRY.id, contentMd: "Ramp rate fixed" }),
    );
    expect(window.localStorage.getItem(draftKey(ENTRY.id))).toBeNull();
    expect(screen.getByText("Saved")).toBeTruthy();
  });

  it("offers to restore a newer local draft", () => {
    window.localStorage.setItem(
      draftKey(ENTRY.id),
      serialiseDraft({ ...ENTRY, contentMd: "Unsent draft", savedAt: "2026-12-08T11:00:00.000Z" }),
    );
    render(<DiaryEditor entry={ENTRY} />);
    fireEvent.click(screen.getByRole("button", { name: "Restore" }));
    expect((screen.getByLabelText("Entry") as HTMLTextAreaElement).value).toBe("Unsent draft");
    expect(screen.queryByRole("button", { name: "Restore" })).toBeNull();
  });

  it("shows the server error when a save fails", async () => {
    updateDiaryEntry.mockResolvedValue({
      ok: false,
      error: "This entry was deleted on another device.",
    });
    render(<DiaryEditor entry={ENTRY} />);
    const body = screen.getByLabelText("Entry");
    fireEvent.change(body, { target: { value: "Lost?" } });
    await act(async () => {
      fireEvent.keyDown(body, { key: "s", ctrlKey: true });
    });
    expect(screen.getByRole("alert").textContent).toBe("This entry was deleted on another device.");
    expect(window.localStorage.getItem(draftKey(ENTRY.id))).not.toBeNull();
  });
});
