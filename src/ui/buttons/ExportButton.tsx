import { IconButton, type IconButtonProps } from "./IconButton";
import { uiIconButtonIconSize } from "../styles/buttonStyles";
import { DownloadIcon } from "../icons/DownloadIcon";

export function ExportButton(props: Omit<IconButtonProps, "size">) {
  return <IconButton {...props} icon={<DownloadIcon className={uiIconButtonIconSize.md} />} />;
}
