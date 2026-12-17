"use client";

import { Trash2 } from "lucide-react";
import { Drawer } from "vaul";

export interface DeletionDrawerProps {
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export default function DeletionDrawer({
  title = "Delete task",
  description = "This action can't be undone.",
  confirmLabel = "Delete task",
  cancelLabel = "Cancel",
  onConfirm,
  open = false,
  onOpenChange,
}: DeletionDrawerProps) {
  function close() {
    onOpenChange?.(false);
  }

  function confirmDeletion() {
    onConfirm?.();
    close();
  }

  return (
    <Drawer.Root onOpenChange={onOpenChange} open={open}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Drawer.Content
          className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-[420px] rounded-t-2xl border border-zinc-200 border-b-0 bg-white outline-none dark:border-zinc-800 dark:bg-zinc-950"
          style={{ willChange: "auto" }}
        >
          <div className="mx-auto mt-3 h-1 w-9 rounded-full bg-zinc-300 dark:bg-zinc-700" />

          <div className="px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-5">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300">
                <Trash2 aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <Drawer.Title className="font-semibold text-[15px] text-zinc-900 tracking-tight dark:text-zinc-50">
                  {title}
                </Drawer.Title>
                <Drawer.Description className="mt-1 text-sm leading-5 text-zinc-600 dark:text-zinc-400">
                  {description}
                </Drawer.Description>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2">
              <button
                className="h-11 rounded-xl border border-zinc-300 bg-white px-4 font-medium text-sm text-zinc-800 outline-none transition-colors hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                onClick={close}
                type="button"
              >
                {cancelLabel}
              </button>
              <button
                className="h-11 rounded-xl bg-red-600 px-4 font-medium text-sm text-white outline-none transition-colors hover:bg-red-700 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white active:bg-red-800 dark:bg-red-600 dark:hover:bg-red-500 dark:focus-visible:ring-offset-zinc-950 dark:active:bg-red-700"
                onClick={confirmDeletion}
                type="button"
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
