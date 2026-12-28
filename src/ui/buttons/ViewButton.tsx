// src/ui/buttons/ViewButton.tsx
import { IconButton, type IconButtonProps } from "./IconButton";
import { uiIconButtonIconSize, uiPrimaryActionIconSize } from "../styles/buttonStyles";
import { EyeIcon } from "../icons/EyeIcon";

export function ViewButton({ size = "md", primary = false, ...props }: IconButtonProps) {
  const iconClassName = (primary ? uiPrimaryActionIconSize : uiIconButtonIconSize)[size];
  return (
    <IconButton
      {...props}
      size={size}
      primary={primary}
      icon={<EyeIcon className={iconClassName} />}
    />
  );
}
