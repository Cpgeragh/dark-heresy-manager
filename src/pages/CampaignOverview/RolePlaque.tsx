// src/pages/CampaignOverview/RolePlaque.tsx

import { SectionHeader } from "../../ui/SectionHeader";
import { uiRoleName, uiStackList } from "../../ui/styles/editableStyles";

export function RolePlaque({ role, name }: { role: string; name: string }) {
  return (
    <div className={uiStackList}>
      <SectionHeader as="h3">{role}</SectionHeader>
      <div className={uiRoleName}>{name}</div>
    </div>
  );
}
