import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PhotoUploader } from "@/components/photos/PhotoUploader";

const registerMediaItem = vi.fn();
vi.mock("@/actions/photo.actions", () => ({
  registerMediaItem: (input: unknown) => registerMediaItem(input),
}));

const KEY = "photos/3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e.jpg";

class FakeXhr {
  static lastUrl = "";
  status = 0;
  upload: {
    onprogress:
      ((event: { lengthComputable: boolean; loaded: number; total: number }) => void) | null;
  } = {
    onprogress: null,
  };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  open(_method: string, url: string): void {
    FakeXhr.lastUrl = url;
  }
  setRequestHeader(): void {}
  send(): void {
    this.upload.onprogress?.({ lengthComputable: true, loaded: 5, total: 10 });
    this.status = 200;
    queueMicrotask(() => this.onload?.());
  }
}

describe("PhotoUploader", () => {
  beforeEach(() => {
    registerMediaItem.mockReset();
    registerMediaItem.mockResolvedValue({ ok: true, data: { id: "new" } });
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ ok: true, data: { key: KEY, url: "https://storage.test/put" } }),
          ),
      ),
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  function openAndPick(file: File): void {
    render(<PhotoUploader />);
    fireEvent.click(screen.getByRole("button", { name: "Upload photos" }));
    fireEvent.change(screen.getByTestId("photo-file-input"), { target: { files: [file] } });
  }

  it("presigns, uploads straight to storage, then registers metadata", async () => {
    openAndPick(
      new File(["jpeg"], "bench_setup.jpg", {
        type: "image/jpeg",
        lastModified: Date.UTC(2026, 11, 1),
      }),
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Upload 1" }));
    });

    const [url, init] = vi.mocked(fetch).mock.calls[0] ?? [];
    expect(url).toBe("/api/upload/presign");
    expect(JSON.parse(String(init?.body))).toEqual({
      namespace: "photos",
      contentType: "image/jpeg",
      size: 4,
    });
    expect(FakeXhr.lastUrl).toBe("https://storage.test/put");
    expect(registerMediaItem).toHaveBeenCalledWith(
      expect.objectContaining({
        storageKey: KEY,
        title: "bench setup",
        locationTag: "lab",
        mediaType: "image",
        takenAt: "2026-12-01T00:00:00.000Z",
      }),
    );
    expect(screen.getByText("Uploaded")).toBeTruthy();
  });

  it("rejects unsupported files before asking for a URL", () => {
    openAndPick(new File(["x"], "notes.exe", { type: "application/x-msdownload" }));
    expect(screen.getByText("notes.exe is not a supported file type.")).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("shows the server message when registration fails", async () => {
    registerMediaItem.mockResolvedValue({
      ok: false,
      error: "The upload did not finish. Try uploading the photo again.",
    });
    openAndPick(new File(["jpeg"], "scope.jpg", { type: "image/jpeg" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Upload 1" }));
    });
    expect(
      screen.getByText("The upload did not finish. Try uploading the photo again."),
    ).toBeTruthy();
  });
});
