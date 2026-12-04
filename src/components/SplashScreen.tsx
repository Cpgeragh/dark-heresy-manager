import { LoadingDots } from "../ui/LoadingDots";
import {
  colourAmberPlain,
  colourTextPrimary,
  colourPageBackground,
  colourSplashRule,
  colourSplashTitle,
} from "../ui/styles/colourTokens";
import { uiSpinner, uiTextBody, uiTextPlaceholder } from "../ui/styles/editableStyles";
import { uiIconSize } from "../ui/styles/iconStyles";
import { uiWidthSplashTitle } from "../ui/styles/widthStyles";

interface SplashScreenProps {
  label: string;
}

export function SplashScreen({ label }: SplashScreenProps) {
  const showLabel = label !== "Loading…";
  const isUpdating = label === "Updating…";

  return (
    <div
      className={`min-h-svh flex flex-col items-center justify-center gap-5 ${colourPageBackground} ${colourTextPrimary}`}
    >
      <div className="flex flex-col items-center gap-3">
        <div className="h-20 w-[51px] flex items-center justify-center">
          <img
            src="/splash-inquisition-emblem.webp"
            alt=""
            className="h-20 w-[51px] object-contain"
            loading="eager"
            fetchPriority="high"
          />
        </div>

        <div
          className={`h-[58px] ${uiWidthSplashTitle} flex flex-col items-center justify-center gap-1 text-center`}
        >
          <span
            className={`font-cinzel text-4xl font-bold tracking-[0.1em] ${colourSplashTitle} leading-none whitespace-nowrap`}
          >
            Dark Heresy
          </span>
          <span
            className={`font-cinzel text-sm tracking-[0.55em] ${uiTextBody} uppercase leading-none whitespace-nowrap`}
          >
            Manager
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 w-64">
        <div className={`flex-1 border-t-4 border-double ${colourSplashRule}`} />
        <div className="h-4 w-[43px] flex items-center justify-center">
          <img
            src="/splash-aquila-divider.webp"
            alt=""
            className="h-4 w-[43px] object-contain opacity-60"
            loading="eager"
            fetchPriority="high"
          />
        </div>
        <div className={`flex-1 border-t-4 border-double ${colourSplashRule}`} />
      </div>

      <div className={`${uiIconSize.px32} ${uiSpinner}`} />

      <div className="h-4 flex items-center justify-center">
        {showLabel && (
          <span
            className={`text-[0.6rem] tracking-widest uppercase leading-none whitespace-nowrap ${
              isUpdating ? colourAmberPlain : uiTextPlaceholder
            }`}
          >
            {isUpdating ? (
              <>
                Updating
                <LoadingDots />
              </>
            ) : (
              label
            )}
          </span>
        )}
      </div>
    </div>
  );
}
