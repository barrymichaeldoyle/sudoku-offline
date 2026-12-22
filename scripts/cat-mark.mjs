const CREAM = "#FFF8E9";
const INK = "#201D18";

export function catMark(mono = false) {
  const face =
    "M15 58 Q10 49 15 35 L13 11 Q13 5 19 8 L37 20 Q51 16 64 20 L81 8 Q87 5 87 11 L85 35 Q90 48 85 58 Q78 71 50 71 Q22 71 15 58Z";
  const eyes = "M24 40 L44 39 C42 53 25 52 24 40Z M76 40 L56 39 C58 53 75 52 76 40Z";
  const nose = "M46 51 Q50 49 54 51 L50 55Z";
  const seven = "M65 71 H81 V75 L73 88 H68 L76 75 H65Z";
  const paws =
    "M16 64 C16 52 34 51 34 64 V69 C34 78 16 78 16 69Z M66 64 C66 51 84 52 84 64 V69 C84 78 66 78 66 69Z";
  if (mono) {
    return `<path fill-rule="evenodd" d="${face} ${eyes} ${nose}"/>
      <path fill-rule="evenodd" d="M12 61 H88 V93 H12Z M17 72 H35 V88 H17Z M40 72 H60 V88 H40Z ${seven}"/>`;
  }
  return `<g fill="${INK}">
    <path d="${face}"/>
    <path fill="#FFC52F" d="${eyes}"/>
    <path d="M32 39 Q34 51 37 40Z M63 40 Q66 51 68 39Z"/>
    <path fill="${CREAM}" d="${nose}"/>
    <path d="M5 44 Q16 45 26 51 Q14 48 5 48Z M4 55 Q13 51 26 54 Q12 55 5 59Z M95 44 Q84 45 74 51 Q86 48 95 48Z M96 55 Q87 51 74 54 Q88 55 95 59Z"/>
    <g transform="rotate(-4 50 76)">
      <rect x="12" y="62" width="76" height="29" rx="3" fill="${CREAM}"/>
      <path fill="#F39148" d="M38 62 H62 V91 H38Z"/>
      <path d="M38 62 V91 M62 62 V91" stroke="${INK}" stroke-width="2.5"/>
      <rect x="12" y="62" width="76" height="29" rx="3" fill="none" stroke="${INK}" stroke-width="3.6"/>
      <path d="${seven}" transform="translate(-23 -3)"/>
    </g>
    <path d="${paws}" transform="translate(-1 1) rotate(-4 50 64)"/>
  </g>`;
}
