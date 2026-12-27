// SunnyMath UI icons — Hugeicons Stroke Rounded (free set, MIT).
// Sprite: assets/icons.svg (source @hugeicons/core-free-icons@4.5.1; see assets/HUGEICONS-LICENSE.txt).
// Decorative only: buttons keep their aria-label / text label.
export function icon(name, cls = '') {
  return `<svg class="ui-icon ${cls}" aria-hidden="true" focusable="false"><use href="assets/icons.svg#icon-${name}"></use></svg>`;
}
