"use client";

import { useEffect, useState } from "react";
import type { MediaItemDto } from "@/lib/db/queries/photos";
import { LightboxModal } from "@/components/photos/LightboxModal";
import { PhotoEditSheet } from "@/components/photos/PhotoEditSheet";
import { PhotoGrid } from "@/components/photos/PhotoGrid";

type PhotoGalleryProps = {
  items: MediaItemDto[];
  initialPhotoId?: string;
};

/**
 * Grid plus lightbox. The open photo lives in ?photo=, written with the History API so the
 * lightbox is linkable and Back closes it, without a server round trip on every swipe.
 */
export function PhotoGallery({ items, initialPhotoId }: PhotoGalleryProps): React.ReactElement {
  const initialIndex = initialPhotoId ? items.findIndex((item) => item.id === initialPhotoId) : -1;
  const [openIndex, setOpenIndex] = useState<number | null>(
    initialIndex >= 0 ? initialIndex : null,
  );
  const [editing, setEditing] = useState<MediaItemDto | null>(null);

  useEffect(() => {
    function syncFromUrl(): void {
      const id = new URL(window.location.href).searchParams.get("photo");
      const index = id ? items.findIndex((item) => item.id === id) : -1;
      setOpenIndex(index >= 0 ? index : null);
    }
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, [items]);

  function urlFor(id: string | null): string {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("photo", id);
    else url.searchParams.delete("photo");
    return `${url.pathname}${url.search}`;
  }

  function hrefFor(id: string): string {
    return `?photo=${id}`;
  }

  function open(index: number): void {
    const item = items[index];
    if (!item) return;
    window.history.pushState(null, "", urlFor(item.id));
    setOpenIndex(index);
  }

  function move(index: number): void {
    const item = items[index];
    if (!item) return;
    window.history.replaceState(null, "", urlFor(item.id));
    setOpenIndex(index);
  }

  function close(): void {
    window.history.replaceState(null, "", urlFor(null));
    setOpenIndex(null);
  }

  return (
    <>
      <PhotoGrid items={items} hrefFor={hrefFor} onOpen={open} />
      {openIndex !== null ? (
        <LightboxModal
          items={items}
          index={Math.min(openIndex, items.length - 1)}
          onIndexChange={move}
          onClose={close}
          onEdit={setEditing}
        />
      ) : null}
      <PhotoEditSheet
        item={editing}
        onClose={() => setEditing(null)}
        onDeleted={() => {
          setEditing(null);
          close();
        }}
      />
    </>
  );
}
