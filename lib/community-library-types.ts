export const libraryCategories = ["POETRY", "STORY", "NOVEL", "ESSAY", "REVIEW"] as const;
export const libraryStatuses = ["DRAFT", "PUBLISHED", "SCHEDULED"] as const;

export const libraryCategoryLabels: Record<string, string> = {
  POETRY: "Şiir Defteri",
  STORY: "Hikaye",
  NOVEL: "Roman",
  ESSAY: "Deneme",
  REVIEW: "İnceleme",
};

export type LibraryCategory = (typeof libraryCategories)[number];
export type LibraryStatus = (typeof libraryStatuses)[number];

export function isLibraryCategory(value: unknown): value is LibraryCategory {
  return typeof value === "string" && (libraryCategories as readonly string[]).includes(value);
}

export function isLibraryStatus(value: unknown): value is LibraryStatus {
  return typeof value === "string" && (libraryStatuses as readonly string[]).includes(value);
}
