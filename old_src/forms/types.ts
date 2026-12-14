// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

// ==== GROUP: Form types ====
// What: a person picked, a new note's context, the forms' values
// Kind: Definition (types)
// Why grouped: the shapes forms share
// a person picked in a form: an existing one by ID, or { name } for "+ New person" (made on save; madeId then)
export interface PersonRef { id?: string; name?: string; madeId?: string }
// what a new note takes from where it is made (a page, a list, a form)
export interface NewContext { homes?: string[]; parent?: string | null; meeting?: string | null; owners?: string[]; notify?: string[]; title?: string; areas?: string[]; fromAll?: boolean }
// what the forms edit; each form uses its own fields
export interface FormValues {
  title: string; about?: string; due?: string; status?: string; target?: string; priority?: string; branch?: string; needed?: string;
  role?: string; org?: string; email?: string; phone?: string; time?: string; frequency?: string; url?: string; path?: string;
  scope?: string; started?: string; when?: string; date?: string;
  homes?: string[]; related?: string[]; areas?: string[]; relatedAreas?: string[];
  owners?: PersonRef[]; notify?: PersonRef[]; people?: PersonRef[]; attendees?: PersonRef[];
  meeting?: string | null;
}
// ==== END GROUP: Form types ====
