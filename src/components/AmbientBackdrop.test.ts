import { describe, expect, it } from 'vitest';
import { createSpawn } from '@/components/AmbientBackdrop';
import { BRAND_GLYPH_SHAPES } from '@/components/brandGlyphs';

/** Deterministic stand-ins for Math.random covering the closed interval. */
const always = (value: number) => () => value;

/** Cycles 0, 0.1, … 0.9 so each field gets a different draw. */
function sequence(): () => number {
  let i = 0;
  return () => {
    const v = (i % 10) / 10;
    i += 1;
    return v;
  };
}

describe('createSpawn', () => {
  it('keeps every glyph inside the viewport bounds', () => {
    for (let i = 0; i < 200; i += 1) {
      const spawn = createSpawn(Math.random);
      // Percentages stay off the edges so glyphs aren't half-clipped.
      expect(spawn.top).toBeGreaterThanOrEqual(2);
      expect(spawn.top).toBeLessThanOrEqual(90);
      expect(spawn.left).toBeGreaterThanOrEqual(2);
      expect(spawn.left).toBeLessThanOrEqual(88);
    }
  });

  it('keeps opacity in the low ambient band so text contrast is untouched', () => {
    for (let i = 0; i < 200; i += 1) {
      const { opacity } = createSpawn(Math.random);
      expect(opacity).toBeGreaterThanOrEqual(0.1);
      expect(opacity).toBeLessThanOrEqual(0.2);
    }
  });

  it('always picks a shape that exists', () => {
    for (let i = 0; i < 200; i += 1) {
      const { shape } = createSpawn(Math.random);
      expect(shape).toBeGreaterThanOrEqual(0);
      expect(shape).toBeLessThan(BRAND_GLYPH_SHAPES.length);
      expect(BRAND_GLYPH_SHAPES[shape]).toBeDefined();
    }
  });

  it('never indexes past the shape list when rand() returns its max', () => {
    // Math.random is [0,1); 0.999… must still land on the last shape.
    const { shape } = createSpawn(always(0.999999));
    expect(shape).toBe(BRAND_GLYPH_SHAPES.length - 1);
  });

  it('produces the minimum of each range at rand() === 0', () => {
    const spawn = createSpawn(always(0));
    expect(spawn).toMatchObject({
      shape: 0,
      top: 2,
      left: 2,
      size: 26,
      rotate: -40,
      opacity: 0.1,
      mint: false,
    });
  });

  it('is deterministic for a given sequence', () => {
    expect(createSpawn(sequence())).toEqual(createSpawn(sequence()));
  });
});
