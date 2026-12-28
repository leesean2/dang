import type { Unit } from "./sugar.ts";

export type Product = { code: string; name: string; sugarPer100: number; maker: string; aliases: string[] };
export type Category = { id: string; name: string; serving: number; unit: Unit; questions: string[] };
export type Family = { id: string; category: string; name: string; aliases: string[]; products: Product[] };
export type Catalog = { asOf: string; source: string; categories: Category[]; families: Family[] };

export type Say = { q: string; w: string; m: string; target: string; sugar: number; per: number | null; unit: Unit | null; line: string };
export type Pick = { q: string; w: string; m: string; name: string; target: string | null };
export type Answers = {
  at: string | null; failed?: string; weeks: string[]; models: Record<string, string>;
  questions: { slug: string; text: string }[]; picks?: Pick[]; says: Say[];
};
