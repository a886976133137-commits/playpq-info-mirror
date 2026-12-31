import { useNavigate } from "@tanstack/react-router";

export function useGo() {
  const navigate = useNavigate();
  return (href: string, replace = false) => {
    const url = new URL(href, "http://local");
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const search = Object.fromEntries(url.searchParams.entries());
    const hash = url.hash.replace(/^#/, "");
    if (path === "/" || path === "/info") {
      void navigate({ to: path === "/" ? "/" : "/info", search: {}, hash, replace, resetScroll: !replace });
      return;
    }
    const splat = path.startsWith("/info/") ? path.slice("/info/".length) : path.slice(1);
    void navigate({
      to: "/info/$",
      params: { _splat: splat },
      search,
      hash,
      replace,
      resetScroll: !replace,
    });
  };
}
