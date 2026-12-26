import { describe, expect, it } from 'vitest';
import { ALL_MOUNTAINS } from '../src/mountains/index';
import { renderMountainHeroBannerSvg } from '../src/ui/mountainBanner';

describe('Mountain Hero Banners — All 14 Mountains', () => {
  it('renders a distinct, valid SVG banner containing each mountain palette and unique defs IDs', () => {
    const svgs = ALL_MOUNTAINS.map((m) => renderMountainHeroBannerSvg(m));
    expect(svgs.length).toBe(14);
    expect(new Set(svgs).size).toBe(14);

    const skyIds = new Set<string>();
    for (let i = 0; i < ALL_MOUNTAINS.length; i++) {
      const m = ALL_MOUNTAINS[i];
      const svg = svgs[i];
      expect(svg).toContain('<svg');
      expect(svg).toContain('</svg>');
      expect(svg).toContain(m.palette.skyTop);
      expect(svg).toContain(m.palette.rockBase);
      expect(svg).toContain(m.palette.rockShadow);

      const match = svg.match(/id="(sky-[^"]+)"/);
      expect(match).not.toBeNull();
      skyIds.add(match![1]);
    }
    expect(skyIds.size).toBe(14);
  });
});
