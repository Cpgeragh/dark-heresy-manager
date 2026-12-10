// src/components/PortraitUpload.tsx

import { useState, useCallback, useRef } from "react";
import Cropper from "react-easy-crop";
import type { Point, Area } from "react-easy-crop";
import { uploadPortrait } from "../services/portraitService";
import { Button } from "../ui/buttons/Button";
import { ModalHeader } from "../ui/modals/ModalHeader";
import { ModalShell } from "../ui/modals/ModalShell";
import { PlusIcon } from "../ui/icons/PlusIcon";
import { PortraitIcon } from "../ui/icons/PortraitIcon";
import { useToast } from "./Toast";
import {
  ACCEPTED_PORTRAIT_MIME_TYPES,
  assertPortraitSource,
} from "../firestore/firebaseValidation";
import {
  uiDividerTop,
  uiPanelEdgePadding,
  uiTextMeta,
  uiTextPlaceholder,
  uiStackBody,
  uiTwoColumnGrid,
} from "../ui/styles/editableStyles";
import {
  colourHeadingAccent,
  colourControlRaised,
  colourFillControl,
  colourInputAccent,
} from "../ui/styles/colourTokens";
import { uiFocusRing, uiPressFeedback, uiPortraitPlusButton } from "../ui/styles/buttonStyles";
import { uiCorner, uiCornerRound } from "../ui/styles/shapeStyles";
import { uiIconSize } from "../ui/styles/iconStyles";
import { uiWidthSmall } from "../ui/styles/widthStyles";
import {
  uiCompactPopupBottomInset,
  uiCompactPopupFooterPadding,
  uiCompactPopupTopPadding,
  uiPageGutter,
  uiPanelBodyPadding,
} from "../ui/styles/paddingStyles";

import { uiAvatarSize } from "../ui/styles/sizeStyles";
import { uiGapBeside } from "../ui/styles/gapStyles";
import { uiBorderLine } from "../ui/styles/borderStyles";
// ── Canvas helper ─────────────────────────────────────────────────────────────

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener("load", () => resolve(img));
    img.addEventListener("error", reject);
    img.src = url;
  });
}

async function getCroppedBlob(imageSrc: string, croppedAreaPixels: Area): Promise<Blob> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const size = 256;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  ctx.drawImage(
    image,
    croppedAreaPixels.x,
    croppedAreaPixels.y,
    croppedAreaPixels.width,
    croppedAreaPixels.height,
    0,
    0,
    size,
    size
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas toBlob failed"));
      },
      "image/jpeg",
      0.9
    );
  });
}

// ── Component ─────────────────────────────────────────────────────────────────

interface Props {
  campaignId: string;
  characterId: string;
  currentPortraitUrl?: string;
  canEdit: boolean;
  onUploaded?: (url: string) => void;
}

export function PortraitUpload({
  campaignId,
  characterId,
  currentPortraitUrl,
  canEdit,
  onUploaded,
}: Props) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [uploading, setUploading] = useState(false);

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;

      try {
        assertPortraitSource(file);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Invalid portrait file.");
        return;
      }

      const reader = new FileReader();
      reader.onload = () => setImageSrc(reader.result as string);
      reader.onerror = () => toast.error("Portrait file could not be read.");
      reader.readAsDataURL(file);
    },
    [toast]
  );

  const handleSave = useCallback(async () => {
    if (!imageSrc || !croppedAreaPixels) return;
    setUploading(true);
    try {
      const blob = await getCroppedBlob(imageSrc, croppedAreaPixels);
      const url = await uploadPortrait(campaignId, characterId, blob);
      onUploaded?.(url);
      setImageSrc(null);
      toast.success("Portrait updated.");
    } catch (err) {
      console.error("Portrait upload failed:", err);
      toast.error(`Failed to upload portrait: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setUploading(false);
    }
  }, [imageSrc, croppedAreaPixels, campaignId, characterId, onUploaded, toast]);

  const handleCancel = useCallback(() => {
    setImageSrc(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  }, []);

  return (
    <>
      {/* Portrait circle */}
      <div className={`relative shrink-0 ${uiAvatarSize}`}>
        <div
          className={`${uiAvatarSize} ${uiCornerRound} overflow-hidden ${colourControlRaised} ${uiBorderLine} flex items-center justify-center`}
        >
          {currentPortraitUrl ? (
            <img src={currentPortraitUrl} alt="Portrait" className="w-full h-full object-cover" />
          ) : (
            <PortraitIcon className={`${uiIconSize.px24} ${uiTextPlaceholder}`} />
          )}
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className={`absolute -bottom-1.5 -right-1.5 ${uiPortraitPlusButton} ${colourHeadingAccent} flex items-center justify-center ${uiPressFeedback()} ${uiFocusRing} transition`}
            aria-label="Upload portrait"
          >
            <PlusIcon className={uiIconSize.px16} />
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_PORTRAIT_MIME_TYPES.join(",")}
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {imageSrc && (
        <ModalShell
          ariaLabel="Position Portrait"
          onClose={handleCancel}
          closeOnBackdrop={false}
          className={`${uiWidthSmall} overflow-y-auto`}
        >
          <ModalHeader title="Position Portrait" onClose={handleCancel} />
          <div className={`${uiPanelBodyPadding} ${uiCompactPopupTopPadding}`}>
            <div className={`${uiStackBody} ${uiCompactPopupBottomInset}`}>
              {/* Cropper */}
              <div className={`relative h-64 ${uiCorner} overflow-hidden ${colourFillControl}`}>
                <Cropper
                  image={imageSrc}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  cropShape="round"
                  showGrid={false}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                />
              </div>

              {/* Zoom slider */}
              <div className={`flex items-center ${uiGapBeside}`}>
                <span className={uiTextMeta}>Zoom</span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className={`flex-1 ${colourInputAccent} ${uiFocusRing}`}
                />
              </div>
            </div>
          </div>
          <div>
            <div className={uiPageGutter} aria-hidden="true">
              <div className={uiDividerTop} />
            </div>
            <div className={`${uiPanelEdgePadding} ${uiCompactPopupFooterPadding}`}>
              <div className={uiTwoColumnGrid}>
                <Button fullWidth onClick={handleSave} loading={uploading} loadingLabel="Uploading">
                  Save
                </Button>
                <Button variant="neutral" fullWidth onClick={handleCancel} disabled={uploading}>
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </ModalShell>
      )}
    </>
  );
}
