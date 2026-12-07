// src/pages/CampaignOverview/RolePlaque.tsx

import { uiRoleLabel, uiRoleName, uiRolePlaque, uiStackList } from "../../ui/styles/editableStyles";

export function RolePlaque({ role, name }: { role: string; name: string }) {
  return (
    <div className={`${uiRolePlaque} ${uiStackList}`}>
      <h3 className={uiRoleLabel}>{role}</h3>
      <div className={uiRoleName}>{name}</div>
    </div>
  );
}
