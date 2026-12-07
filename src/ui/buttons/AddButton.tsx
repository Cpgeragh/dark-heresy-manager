// src/ui/buttons/AddButton.tsx
import { IconButton, type IconButtonProps } from "./IconButton";
import { uiIconButtonIconSize } from "../styles/buttonStyles";
import { uiIconSize } from "../styles/iconStyles";
import { PlusIcon } from "../icons/PlusIcon";

export function AddButton({ size = "md", primary = false, ...props }: IconButtonProps) {
  const iconClassName = primary ? uiIconSize.px24 : uiIconButtonIconSize[size];
  return (
    <IconButton
      {...props}
      size={size}
      primary={primary}
      icon={<PlusIcon className={iconClassName} />}
    />
  );
}
