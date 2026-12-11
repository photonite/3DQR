"use client";

import { useState, type DragEvent } from "react";

const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes("Files");

/** A dialog is inside the element that takes drops, but is not part of it. */
const inDialog = ({ target }: DragEvent) =>
  !!(target instanceof Element ? target : (target as Node).parentElement)?.closest("dialog");

/** Makes an element take a dropped file. "data-over" marks it while one is held over it. */
export function useDrop(take: (file: File) => void) {
  const [over, setOver] = useState(false);
  return {
    "data-over": over || undefined,
    // Allowing the drop also keeps the browser from opening the file instead.
    onDragOver(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      // Reading behind a scan's result would hide that result with the page still blocked by it.
      if (inDialog(event)) event.dataTransfer.dropEffect = "none";
      setOver(!inDialog(event));
    },
    onDragLeave(event: DragEvent) {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
    },
    onDrop(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setOver(false);
      const file = event.dataTransfer.files[0];
      if (file && !inDialog(event)) take(file);
    },
  };
}
