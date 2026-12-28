// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { defineConfig } from 'drizzle-kit';

// drizzle-kit reads the default export.
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/Database/Schema/index.ts',
  out: './src/Database/Migration/migrations',
});
