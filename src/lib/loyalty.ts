export const LEVELS = [
  { name: "Bronze", minOrders: 0, discountPercent: 0 },
  { name: "Silver", minOrders: 5, discountPercent: 5 },
  { name: "Gold", minOrders: 15, discountPercent: 10 },
];

export function getLoyalty(completedOrders: number) {
  let current = LEVELS[0];

  for (const level of LEVELS) {
    if (completedOrders >= level.minOrders) {
      current = level;
    }
  }

  const next = LEVELS.find((level) => level.minOrders > completedOrders) || null;

  const nextText = next
    ? `${next.minOrders - completedOrders} more completed order(s) to reach ${next.name} (${next.discountPercent}% off)`
    : "You have reached our highest level. Thank you!";

  return {
    level: current.name,
    discountPercent: current.discountPercent,
    nextText,
    completedOrders,
  };
}