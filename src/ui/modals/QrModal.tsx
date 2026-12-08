// src/ui/modals/QrModal.tsx

import { QRCodeSVG } from "qrcode.react";
import { ModalHeader } from "./ModalHeader";
import { ModalShell } from "./ModalShell";
import { colourQrBackground } from "../styles/colourTokens";
import { uiSpaceBelow } from "../styles/marginStyles";
import { uiCorner } from "../styles/shapeStyles";
import { uiWidthSmall } from "../styles/widthStyles";
import { uiPanelBodyPadding } from "../styles/paddingStyles";
import { uiCardHeaderPadding } from "../styles/editableStyles";

interface Props {
  title: string;
  url: string;
  onClose: () => void;
}

export function QrModal({ title, url, onClose }: Props) {
  return (
    <ModalShell ariaLabel={title} onClose={onClose} className={`${uiWidthSmall} overflow-y-auto`}>
      <ModalHeader title={title} onClose={onClose} />
      <div className={uiPanelBodyPadding}>
        <div
          className={`mx-auto w-fit ${uiCorner} ${colourQrBackground} ${uiCardHeaderPadding} ${uiSpaceBelow}`}
        >
          <QRCodeSVG value={url} size={200} />
        </div>
      </div>
    </ModalShell>
  );
}
