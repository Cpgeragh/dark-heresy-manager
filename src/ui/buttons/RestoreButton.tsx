import { IconButton, type IconButtonProps } from "./IconButton";
import { uiIconButtonIconSize } from "../styles/buttonStyles";
import { ArchiveRestoreIcon } from "../icons/ArchiveRestoreIcon";

export function RestoreButton(props: Omit<IconButtonProps, "size">) {
  return (
    <IconButton {...props} icon={<ArchiveRestoreIcon className={uiIconButtonIconSize.md} />} />
  );
}
