import type { ReactNode } from "react";
import {
  uiBulletList,
  uiRuleName,
  uiSplitRow,
  uiTextDescription,
  uiUnderLabel,
} from "./styles/editableStyles";

interface InfoSectionProps {
  heading: string;
  /** A control on the heading row, to the right of the heading. */
  action?: ReactNode;
  children: ReactNode;
}

/** A headed section inside an info window. */
export function InfoSection({ heading, action, children }: InfoSectionProps) {
  return (
    <div>
      {action ? (
        <div className={uiSplitRow}>
          <p className={uiRuleName}>{heading}</p>
          {action}
        </div>
      ) : (
        <p className={uiRuleName}>{heading}</p>
      )}
      <div className={uiUnderLabel}>{children}</div>
    </div>
  );
}

/** A headed section whose body is one paragraph of text. */
export function InfoTextSection({ heading, text }: { heading: string; text: string }) {
  return (
    <InfoSection heading={heading}>
      <InfoParagraph>{text}</InfoParagraph>
    </InfoSection>
  );
}

/** A headed list of reference details. */
export function InfoListSection({ heading, items }: { heading: string; items: readonly string[] }) {
  return (
    <InfoSection heading={heading}>
      <ul className={`${uiBulletList} ${uiTextDescription}`}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </InfoSection>
  );
}

/** A paragraph of description or rules text inside an info window. */
export function InfoParagraph({ children }: { children: ReactNode }) {
  return <p className={uiTextDescription}>{children}</p>;
}
