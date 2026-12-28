import type { HTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { uiRowLinkFeedback, uiRowOverlayLinkFeedback } from "./styles/buttonStyles";
import {
  uiAfterHeadingGap,
  uiDividedRowList,
  uiRoundedDividedEntry,
  uiRoundedDividedSurface,
} from "./styles/editableStyles";

/**
 * A list of filled rows. `followsHeading` gives it the larger gap that sits between a section
 * heading and the rows under it.
 */
export function DividedList({
  as: Container = "div",
  children,
  className = "",
  followsHeading = true,
  ...props
}: HTMLAttributes<HTMLElement> & {
  as?: "div" | "ul";
  followsHeading?: boolean;
}) {
  return (
    <Container
      className={`${uiDividedRowList} ${followsHeading ? uiAfterHeadingGap : ""} ${className}`.trim()}
      {...props}
    >
      {children}
    </Container>
  );
}

/**
 * One filled row. With `to` the whole row is a link. With `overlayLink` the row holds its own
 * overlay link and reacts to it. Otherwise it is a plain row.
 */
export function DividedListRow({
  as: Row = "div",
  children,
  className = "",
  overlayLink = false,
  padded = true,
  to,
}: {
  as?: "div" | "article" | "li" | "section";
  children: ReactNode;
  className?: string;
  overlayLink?: boolean;
  /** Turn the row padding off when its contents have their own padded card header and body. */
  padded?: boolean;
  to?: LinkProps["to"];
}) {
  const rowStyle = padded ? uiRoundedDividedEntry : uiRoundedDividedSurface;
  if (to === undefined) {
    return (
      <Row
        className={`${rowStyle} ${overlayLink ? uiRowOverlayLinkFeedback : ""} ${className}`.trim()}
      >
        {children}
      </Row>
    );
  }

  return (
    <Link to={to} className={`${rowStyle} ${uiRowLinkFeedback} ${className}`.trim()}>
      {children}
    </Link>
  );
}
