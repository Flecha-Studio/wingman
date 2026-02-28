export function canSendMessage(
  tier: string,
  currentCount: number,
  dailyLimit: number
): boolean {
  if (tier === "premium") return true;
  return currentCount < dailyLimit;
}

export function getRemainingMessages(
  tier: string,
  currentCount: number,
  dailyLimit: number
): number {
  if (tier === "premium") return Infinity;
  return Math.max(0, dailyLimit - currentCount);
}
