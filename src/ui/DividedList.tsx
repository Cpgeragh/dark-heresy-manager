import type { ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { uiRowLinkFeedback, uiRowOverlayLinkFeedback } from "./styles/buttonStyles";
import {
  uiAfterHeadingGap,
  uiDividedRowList,
  uiRoundedDividedEntry,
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
}: {
  as?: "div" | "ul";
  children: ReactNode;
  className?: string;
  followsHeading?: boolean;
}) {
  return (
    <Container
      className={`${uiDividedRowList} ${followsHeading ? uiAfterHeadingGap : ""} ${className}`.trim()}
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
  to,
}: {
  as?: "div" | "article" | "li" | "section";
  children: ReactNode;
  className?: string;
  overlayLink?: boolean;
  to?: LinkProps["to"];
}) {
  if (to === undefined) {
    return (
      <Row
        className={`${uiRoundedDividedEntry} ${overlayLink ? uiRowOverlayLinkFeedback : ""} ${className}`.trim()}
      >
        {children}
      </Row>
    );
  }

  return (
    <Link to={to} className={`${uiRoundedDividedEntry} ${uiRowLinkFeedback} ${className}`.trim()}>
      {children}
    </Link>
  );
}
