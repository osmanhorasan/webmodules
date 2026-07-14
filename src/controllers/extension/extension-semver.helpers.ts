/**
 * @fileoverview Basit semver karşılaştırma / range kontrolü
 * @module extension/semver
 */

export interface SemVer {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease?: string;
}

export function parseSemVer(raw: string): SemVer | null {
  const m = String(raw ?? "")
    .trim()
    .match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4],
  };
}

export function compareSemVer(a: SemVer, b: SemVer): number {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (a.prerelease && !b.prerelease) return -1;
  if (!a.prerelease && b.prerelease) return 1;
  if (a.prerelease && b.prerelease) {
    return a.prerelease < b.prerelease ? -1 : a.prerelease > b.prerelease ? 1 : 0;
  }
  return 0;
}

/** "^1.2.3" | "~1.2.3" | ">=1.0.0" | "1.2.3" */
export function satisfiesSemVerRange(version: string, range: string): boolean {
  const ver = parseSemVer(version);
  if (!ver) return false;
  const r = String(range ?? "").trim();
  if (!r || r === "*" || r === "x") return true;

  if (r.startsWith("^")) {
    const base = parseSemVer(r.slice(1));
    if (!base) return false;
    if (compareSemVer(ver, base) < 0) return false;
    if (base.major === 0) {
      return ver.major === 0 && ver.minor === base.minor;
    }
    return ver.major === base.major;
  }

  if (r.startsWith("~")) {
    const base = parseSemVer(r.slice(1));
    if (!base) return false;
    return (
      ver.major === base.major &&
      ver.minor === base.minor &&
      compareSemVer(ver, base) >= 0
    );
  }

  if (r.startsWith(">=")) {
    const base = parseSemVer(r.slice(2));
    if (!base) return false;
    return compareSemVer(ver, base) >= 0;
  }

  if (r.startsWith(">")) {
    const base = parseSemVer(r.slice(1));
    if (!base) return false;
    return compareSemVer(ver, base) > 0;
  }

  if (r.startsWith("<=")) {
    const base = parseSemVer(r.slice(2));
    if (!base) return false;
    return compareSemVer(ver, base) <= 0;
  }

  if (r.startsWith("<")) {
    const base = parseSemVer(r.slice(1));
    if (!base) return false;
    return compareSemVer(ver, base) < 0;
  }

  const exact = parseSemVer(r);
  if (!exact) return false;
  return compareSemVer(ver, exact) === 0;
}
