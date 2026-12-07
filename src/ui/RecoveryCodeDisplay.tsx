import { SectionHeader } from "./SectionHeader";
import { uiCodeText, uiStackList } from "./styles/editableStyles";

/** A recovery code under its red title. */
export function RecoveryCodeDisplay({ code }: { code: string }) {
  return (
    <div className={uiStackList}>
      <SectionHeader as="h3">Recovery Code</SectionHeader>
      <code className={`block ${uiCodeText}`}>{code}</code>
    </div>
  );
}
