import { Dimensions } from 'react-native';

// Device-scaled sizing (tech-dna §8). Every size in a screen or component goes
// through one of these functions — never a raw number:
//   horizontalScale — widths, left/right, horizontal margin/padding/gap
//   verticalScale   — heights, top/bottom, vertical margin/padding
//   moderateScale   — font sizes, line heights, radii, icon sizes
// Figma values go in as-is: `horizontalScale(16)`.
//
// They read the window size WHEN CALLED. A style memoised by useThemeStyles
// keeps the value from when it was built — list useWindowDimensions() values in
// its deps where a screen must follow a resize.

// <FILL IN — the size of this project's Figma frame.> A screen matches Figma
// exactly on a phone of this size, so set it before building the first screen:
// changing it later moves every size in the app.
const guidelineBaseWidth = 402;
const guidelineBaseHeight = 874;
// How far a moderate size follows the width: 0 keeps the Figma value on every
// phone, 1 scales it fully. Text and radii grow half as fast as the layout.
const MODERATE_FACTOR = 0.5;

export const horizontalScale = (size: number) =>
  (Dimensions.get('window').width / guidelineBaseWidth) * size;

export const verticalScale = (size: number) =>
  (Dimensions.get('window').height / guidelineBaseHeight) * size;

// Half-way between the Figma value and horizontalScale; the same on iOS and
// Android, and positive for every positive size.
export const moderateScale = (size: number, factor = MODERATE_FACTOR) =>
  size + (horizontalScale(size) - size) * factor;
