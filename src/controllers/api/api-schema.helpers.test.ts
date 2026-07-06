import { describe, expect, it } from "vitest";
import {
  inferApiFieldPaths,
  sanitizeFieldPathsForItemBinding,
} from "./api-schema.helpers";

describe("inferApiFieldPaths", () => {
  it("liste yanıtında item alanlarını indekssiz döndürür", () => {
    const paths = inferApiFieldPaths([
      {
        id: 1,
        title: "Fjallraven",
        price: 109.95,
        image: "https://example.com/a.jpg",
        rating: { rate: 3.9, count: 120 },
      },
      {
        id: 2,
        title: "Other",
        price: 20,
        image: "https://example.com/b.jpg",
        rating: { rate: 4, count: 5 },
      },
    ]);

    expect(paths).toContain("title");
    expect(paths).toContain("price");
    expect(paths).toContain("image");
    expect(paths).toContain("rating.rate");
    expect(paths).toContain("rating.count");
    expect(paths.some((path) => /^\d/.test(path))).toBe(false);
    expect(paths.some((path) => path.includes("0.0"))).toBe(false);
  });

  it("tek obje yanıtında alanları doğrudan döndürür", () => {
    const paths = inferApiFieldPaths({
      title: "Tek ürün",
      price: 9.99,
    });

    expect(paths).toEqual(["price", "title"]);
  });

  it("eski indeksli yolları item alanına çevirir", () => {
    expect(sanitizeFieldPathsForItemBinding(["0.0.title", "0.price", "1.image"])).toEqual([
      "image",
      "price",
      "title",
    ]);
  });
});
