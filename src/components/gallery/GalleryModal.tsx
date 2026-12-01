import { useEffect, useRef } from "react";
import Image from "next/image";
import type { TTranslate } from "@/locales/utils/useT";
import { Button } from "../button/Button";
import styles from "./gallery.module.css";

interface GalleryModalProps {
  images: Array<{ url: string; alt: string }>;
  currentIndex: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  t: TTranslate;
}

export default function GalleryModal({
  images,
  currentIndex,
  onClose,
  onPrev,
  onNext,
  t,
}: GalleryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    }
  }, []);

  const image = images[currentIndex];
  if (!image) return null;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label={t("gallery.title")}
      onClose={onClose}
      onClick={(event) => {
        const { target, currentTarget: dialog, clientX, clientY } = event;
        if (target === dialog) {
          dialog.close();
          return;
        }
        if (!(target instanceof HTMLImageElement) || !target.naturalWidth) return;

        // The image element fills its grid area, but object-fit can leave space around the photo.
        const { left, top, right, bottom, width, height } = target.getBoundingClientRect();
        const scale = Math.min(width / target.naturalWidth, height / target.naturalHeight);
        const insetX = (width - target.naturalWidth * scale) / 2;
        const insetY = (height - target.naturalHeight * scale) / 2;
        if (
          clientX < left + insetX ||
          clientX > right - insetX ||
          clientY < top + insetY ||
          clientY > bottom - insetY
        ) {
          dialog.close();
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          onPrev();
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          onNext();
        }
      }}
    >
      <Button
        ref={closeButtonRef}
        type="button"
        size="small"
        color="white"
        variant="ghost"
        className={styles.close}
        onClick={() => dialogRef.current?.close()}
      >
        {t("common.close")}
      </Button>
      {images.length > 1 && (
        <>
          <Button
            type="button"
            size="small"
            color="teal"
            forcePalette="light"
            variant="outlined"
            className={styles.previous}
            aria-label={t("gallery.previous_image")}
            aria-disabled={currentIndex === 0}
            onClick={onPrev}
          />
          <Button
            type="button"
            size="small"
            color="teal"
            forcePalette="light"
            variant="outlined"
            className={styles.next}
            aria-label={t("gallery.next_image")}
            aria-disabled={currentIndex === images.length - 1}
            onClick={onNext}
          />
        </>
      )}
      <Image src={image.url} alt={image.alt} width={1200} height={900} priority />
    </dialog>
  );
}
