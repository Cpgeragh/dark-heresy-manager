// src/ui/styles/widthStyles.ts
// Every maximum width in the app is named here, so no screen types its own.

/** Small pop-up: confirmations, short forms and small single-purpose windows. Also the toast. */
export const uiWidthSmall = "max-w-sm";

/** Medium pop-up: long forms, windows made of action rows, the chat window. */
export const uiWidthMedium = "max-w-lg";

/** Large pop-up: picker lists, custom item forms and information, wider again on wide screens. */
export const uiWidthLarge = `${uiWidthMedium} lg:max-w-2xl`;

/** A block of content standing alone on a page, such as the welcome card or a points panel. */
export const uiWidthContent = "max-w-md";

/** A two-column summary with room for larger labels and values from the small breakpoint. */
export const uiWidthSummary = `${uiWidthContent} sm:max-w-lg`;

/** The widest a page and its top bar grow on a large screen. */
export const uiWidthPage = "max-w-7xl";

/** The side menu: a fixed width that never covers the whole of a narrow phone. */
export const uiWidthDrawer = "w-72 max-w-[85vw]";

/** The width of a pop-up or the toast stack on a narrow screen: the screen less a margin each side. */
export const uiWidthPopupEdge = "w-[calc(100%-2rem)]";

/** The share of the conversation one chat message may fill. */
export const uiWidthChatBubble = "max-w-[75%]";

/** Keeps the title on the loading screen inside the screen. */
export const uiWidthSplashTitle = "max-w-[calc(100vw-2rem)]";

/** The size of a small characteristic advance square at each screen width. */
export const uiWidthAdvanceSquare = "w-full max-w-7 sm:max-w-6 lg:max-w-8";

/** The widest the Base value box on a characteristic card grows. */
export const uiWidthBaseValue = "max-w-16";
