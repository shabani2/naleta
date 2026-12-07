export const MAX_PUBLIC_PAGE = 10_000;

export function parsePublicPage(raw: string | string[] | undefined): number {
  if (typeof raw !== "string" || !/^[1-9]\d{0,4}$/.test(raw)) return 1;
  const page = Number(raw);
  return page <= MAX_PUBLIC_PAGE ? page : 1;
}

export function publicPageLinks(page: number, lastPage: number): number[] {
  return [...new Set([1, page - 1, page, page + 1, lastPage])]
    .filter((candidate) => candidate >= 1 && candidate <= lastPage)
    .sort((a, b) => a - b);
}
