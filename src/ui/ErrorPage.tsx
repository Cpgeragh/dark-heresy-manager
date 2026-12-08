import { uiPageTitle } from "./styles/editableStyles";
import { uiMessageBlock } from "./styles/paddingStyles";

export function ErrorPage({ title }: { title: string }) {
  return (
    <div role="alert" className={uiMessageBlock}>
      <h1 className={uiPageTitle}>{title}</h1>
    </div>
  );
}
