// src/ui/buttons/ViewButton.tsx
import { IconButton, type IconButtonProps } from "./IconButton";
import { uiIconButtonIconSize } from "../styles/buttonStyles";
import { uiIconSize } from "../styles/iconStyles";
import { EyeIcon } from "../icons/EyeIcon";

export function ViewButton({ size = "md", primary = false, ...props }: IconButtonProps) {
  const iconClassName = primary ? uiIconSize.px24 : uiIconButtonIconSize[size];
  return (
    <IconButton
      {...props}
      size={size}
      primary={primary}
      icon={<EyeIcon className={iconClassName} />}
    />
  );
}
