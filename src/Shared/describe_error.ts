// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
