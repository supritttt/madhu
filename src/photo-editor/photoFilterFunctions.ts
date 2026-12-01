import { y2kFilters } from './photoFilterConfig';
import type { Y2kFilterId, Y2kFilterProfile } from './photoFilterConfig';

const clamp = (value: number, min: number, max: number): number => (
  Math.min(max, Math.max(min, value))
);

const luminance = (red: number, green: number, blue: number): number => (
  red * 0.2126 + green * 0.7152 + blue * 0.0722
);

const getProfile = (filterId: Y2kFilterId): Y2kFilterProfile => {
  const filter = y2kFilters.find((item) => item.id === filterId);
  if (!filter) throw new Error(`Unknown Y2K filter: ${filterId}`);
  return filter.profile;
};

const getIntensity = (intensity: number): number => {
  if (!Number.isFinite(intensity)) {
    throw new RangeError('Filter intensity must be a number from 0 to 100.');
  }
  return clamp(intensity, 0, 100) / 100;
};

function grainAt(x: number, y: number, seed: number): number {
  let value = (
    (seed >>> 0)
    ^ Math.imul(x + 1, 0x45d9f3b)
    ^ Math.imul(y + 1, 0x27d4eb2d)
  ) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = (value ^ (value >>> 16)) >>> 0;
  return (value / 0xffffffff) * 2 - 1;
}

function processRows(
  output: Uint8ClampedArray,
  original: Uint8ClampedArray,
  width: number,
  height: number,
  profile: Y2kFilterProfile,
  amount: number,
  seed: number,
  startY: number,
  endY: number,
): void {
  const channelAt = (x: number, y: number, channel: number): number => {
    const sampleX = clamp(x, 0, width - 1);
    const sampleY = clamp(y, 0, height - 1);
    return original[(sampleY * width + sampleX) * 4 + channel];
  };
  const luminanceAt = (x: number, y: number): number => (
    luminance(channelAt(x, y, 0), channelAt(x, y, 1), channelAt(x, y, 2))
  );
  const safeSeed = (Math.trunc(seed) >>> 0) || 0x6d2b79f5;
  const leakX = safeSeed % 2 === 0 ? 0.06 : 0.94;
  const leakY = ((safeSeed >>> 8) % 1000) / 1000;

  for (let y = startY; y < endY; y += 1) {
    const vertical = (y / Math.max(1, height - 1) - 0.5) * 2;
    const scanline = profile.scanlines > 0 && y % 4 === 0
      ? 1 - profile.scanlines
      : 1;

    for (let x = 0; x < width; x += 1) {
      const pixel = (y * width + x) * 4;
      const originalRed = original[pixel];
      const originalGreen = original[pixel + 1];
      const originalBlue = original[pixel + 2];
      const red = channelAt(x - profile.rgbShift, y, 0);
      const green = originalGreen;
      const blue = channelAt(x + profile.rgbShift, y, 2);
      const light = luminance(originalRed, originalGreen, originalBlue);
      const shadows = 1 - light / 255;
      const highlights = light / 255;
      const noise = grainAt(x, y, safeSeed) * profile.grain;
      const warmth = profile.warmth;
      const tint = profile.tint;
      let nextRed = red + warmth + tint;
      let nextGreen = green - tint * 0.55;
      let nextBlue = blue - warmth + tint;

      nextRed += profile.shadowTone[0] * shadows + profile.highlightTone[0] * highlights;
      nextGreen += profile.shadowTone[1] * shadows + profile.highlightTone[1] * highlights;
      nextBlue += profile.shadowTone[2] * shadows + profile.highlightTone[2] * highlights;

      nextRed = (nextRed - 128) * profile.contrast + 128 + profile.exposure;
      nextGreen = (nextGreen - 128) * profile.contrast + 128 + profile.exposure;
      nextBlue = (nextBlue - 128) * profile.contrast + 128 + profile.exposure;

      const gradedLuminance = luminance(nextRed, nextGreen, nextBlue);
      nextRed = gradedLuminance + (nextRed - gradedLuminance) * profile.saturation;
      nextGreen = gradedLuminance + (nextGreen - gradedLuminance) * profile.saturation;
      nextBlue = gradedLuminance + (nextBlue - gradedLuminance) * profile.saturation;

      if (profile.fade > 0) {
        const lift = profile.fade * 38;
        nextRed = nextRed * (1 - profile.fade) + lift;
        nextGreen = nextGreen * (1 - profile.fade) + lift;
        nextBlue = nextBlue * (1 - profile.fade) + lift;
      }

      if (profile.bloom > 0) {
        const nearbyLight = (
          luminanceAt(x - 2, y)
          + luminanceAt(x + 2, y)
          + luminanceAt(x, y - 2)
          + luminanceAt(x, y + 2)
        ) / 4;
        const bloom = Math.max(0, (nearbyLight - 155) / 100) * profile.bloom * 92;
        nextRed += bloom;
        nextGreen += bloom * 0.86;
        nextBlue += bloom * 0.94;
      }

      if (profile.lightLeak > 0) {
        const horizontal = x / Math.max(1, width - 1);
        const distance = Math.abs(horizontal - leakX) * 0.78 + Math.abs(y / Math.max(1, height - 1) - leakY) * 0.48;
        const leak = Math.max(0, 1 - distance * 1.65) ** 2 * profile.lightLeak;
        nextRed += leak;
        nextGreen += leak * 0.5;
        nextBlue += leak * 0.2;
      }

      if (profile.vignette > 0) {
        const horizontal = (x / Math.max(1, width - 1) - 0.5) * 2;
        const cornerDistance = horizontal * horizontal + vertical * vertical;
        const factor = Math.max(0.45, 1 - profile.vignette * cornerDistance);
        nextRed *= factor;
        nextGreen *= factor;
        nextBlue *= factor;
      }

      nextRed = nextRed * scanline + noise;
      nextGreen = nextGreen * scanline + noise;
      nextBlue = nextBlue * scanline + noise;

      output[pixel] = originalRed + (nextRed - originalRed) * amount;
      output[pixel + 1] = originalGreen + (nextGreen - originalGreen) * amount;
      output[pixel + 2] = originalBlue + (nextBlue - originalBlue) * amount;
    }
  }
}

export function applyY2kFilter(
  imageData: ImageData,
  filterId: Y2kFilterId,
  intensity: number,
  seed: number,
): ImageData {
  const amount = getIntensity(intensity);
  if (amount === 0) return imageData;

  const original = new Uint8ClampedArray(imageData.data);
  processRows(
    imageData.data,
    original,
    imageData.width,
    imageData.height,
    getProfile(filterId),
    amount,
    seed,
    0,
    imageData.height,
  );
  return imageData;
}

export async function applyY2kFilterInChunks(
  imageData: ImageData,
  filterId: Y2kFilterId,
  intensity: number,
  seed: number,
): Promise<ImageData> {
  const amount = getIntensity(intensity);
  if (amount === 0) return imageData;

  const { width, height } = imageData;
  const original = new Uint8ClampedArray(imageData.data);
  const profile = getProfile(filterId);
  const rowsPerChunk = Math.max(1, Math.floor(400_000 / Math.max(1, width)));

  for (let startY = 0; startY < height; startY += rowsPerChunk) {
    const endY = Math.min(height, startY + rowsPerChunk);
    processRows(imageData.data, original, width, height, profile, amount, seed, startY, endY);
    if (endY < height) {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
    }
  }

  return imageData;
}
