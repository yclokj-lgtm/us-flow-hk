"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const NAV_ITEMS = [
  { href: "/", label: "大市宏觀與輪動" },
  { href: "/stock/NVDA", label: "個股 30 秒體檢" },
  { href: "/screener", label: "講人話選股器" },
  { href: "/tools/hk-tax", label: "30% 稅 & UCITS 鏡" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const cleaned = query.trim().toUpperCase().replace(/[^A-Z0-9.-]/g, "");
    if (!cleaned) return;
    setQuery("");
    router.push(`/stock/${cleaned}`);
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand-link">
          <span className="brand-mark" aria-hidden="true">
            美
          </span>
          <span>
            <span className="brand-title">美股羅盤 · US Flow HK</span>
            <span className="brand-sub">宏觀輪動 · 透明量化 · 港人視角</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="主導覽">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(
                    item.href.startsWith("/stock") ? "/stock" : item.href
                  );
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item ${isActive ? "active" : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <form onSubmit={handleSearch} className="ticker-search-form" role="search">
          <input
            id="header-ticker-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="輸入代號如 NVDA..."
            aria-label="搜尋美股代號"
            className="ticker-input mono"
          />
          <button type="submit" className="btn btn-primary btn-sm">
            查閱
          </button>
        </form>
      </div>
    </header>
  );
}
