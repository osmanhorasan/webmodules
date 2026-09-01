/**
 * @fileoverview Simülatör iframe sandbox token seçimi
 * @module simulator/sandbox
 */

export function resolveSimulatorSandboxTokens(strictIsolation: boolean): string {
  if (strictIsolation) {
    return "allow-scripts allow-forms";
  }
  return "allow-scripts allow-same-origin allow-forms";
}
