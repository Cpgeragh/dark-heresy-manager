// src/ui/buttons/AddButton.tsx
import { IconButton, type IconButtonProps } from "./IconButton";
import { uiIconButtonIconSize, uiPrimaryActionIconSize } from "../styles/buttonStyles";
import { PlusIcon } from "../icons/PlusIcon";

export function AddButton({ size = "md", primary = false, ...props }: IconButtonProps) {
  const iconClassName = (primary ? uiPrimaryActionIconSize : uiIconButtonIconSize)[size];
  return (
    <IconButton
      {...props}
      size={size}
      primary={primary}
      icon={<PlusIcon className={iconClassName} />}
    />
  );
}
