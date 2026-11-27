// Edge panels only need the part of each unsafe region that overlaps them.
function getPanelInsets(insets, position, width, height, extent) {
  const remainingWidth = width - extent;
  const remainingHeight = height - extent;
  return {
    paddingTop: Math.max(0, insets.top - (position === 'bottom' ? remainingHeight : 0)),
    paddingRight: Math.max(0, insets.right - (position === 'left' ? remainingWidth : 0)),
    paddingBottom: Math.max(0, insets.bottom - (position === 'top' ? remainingHeight : 0)),
    paddingLeft: Math.max(0, insets.left - (position === 'right' ? remainingWidth : 0)),
  };
}

function getAppleToastStackStyle({isTop, isCenter, isLeft, isRight}, offset, width, insets) {
  const left = insets.left + 16;
  const right = insets.right + 16;
  const base = {position: 'absolute'};

  if (isCenter) {
    return {...base, left, right, top: insets.top, bottom: insets.bottom, justifyContent: 'center'};
  }

  const vertical = isTop ? {top: insets.top + offset} : {bottom: insets.bottom + offset};
  const cornerWidth = Math.min(360, Math.max(0, width - left - right));
  if (isLeft) {
    return {...base, ...vertical, left, width: cornerWidth};
  }
  if (isRight) {
    return {...base, ...vertical, right, width: cornerWidth};
  }
  return {...base, ...vertical, left, right};
}

function clampSheetHeight(height, configuredMaxHeight, availableHeight, minHeight, defaultRatio) {
  const preferredMax = configuredMaxHeight || Math.floor(availableHeight * defaultRatio);
  return Math.min(Math.max(height, minHeight), preferredMax, availableHeight);
}

module.exports = {clampSheetHeight, getAppleToastStackStyle, getPanelInsets};
