"use client";
// Two-level tab bar: a row of brands ("All" plus one pill per advertiser), then
// that brand's own tabs (Meta, Meta vs partnerships, Google, TikTok, comparison, reviews). The whole bar
// can be collapsed, and brands you don't use can be hidden. Both choices are
// remembered in this browser only (localStorage), never on the server.
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { COMPETITOR_GROUPS, HOME_BRAND, REVIEW_TABS } from "@/lib/reviews";
import type { Brand, Comparison, Split } from "@/lib/types";
import { BrandLogo } from "./BrandLogo";

const ALL = "__all__";
const STORE = { collapsed: "nav.collapsed", hidden: "nav.hidden" };

// Where each kind of tab sits within a brand.
const ORDER = { meta: 0, split: 1, google: 2, tiktok: 3, compare: 4, review: 5 };

interface Tab {
  key: string; // what `current` is compared with: a brand slug, "compare/<slug>", "partnerships/<slug>" or a review slug
  order: number; // position within the brand, from ORDER
  href: string;
  short: string; // label inside a brand: "Meta"
  long: string; // label in the "All" view: "Explore Learning · Meta"
}

// A value saved in localStorage, read through useSyncExternalStore so the server
// render (no storage) and the browser render agree, then update after hydration.
const CHANGE = "nav-store-change";
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}
function useStored<T>(key: string, fallback: T): [T, (value: T) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const value = useMemo(() => {
    try {
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
    // fallback is a literal at each call site; only the stored text matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);
  const set = (next: T) => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Private mode or blocked storage: the choice just won't be remembered.
    }
    window.dispatchEvent(new Event(CHANGE));
  };
  return [value, set];
}

function Pill({
  label,
  active,
  href,
  onClick,
  muted = false,
  logo,
}: {
  label: string;
  active: boolean;
  href?: string;
  onClick?: () => void;
  muted?: boolean;
  logo?: string; // advertiser whose logo sits before the label
}) {
  const className = `inline-flex items-center gap-1.5 rounded-full border py-1 text-sm font-semibold transition ${logo ? "pl-1 pr-3" : "px-3"} ${
    active
      ? "border-series bg-series text-white shadow-sm"
      : `border-line bg-surface hover:border-series hover:text-series ${muted ? "text-muted line-through" : "text-ink"}`
  }`;
  const content = (
    <>
      {logo && <BrandLogo advertiser={logo} size={20} className="rounded-full ring-0" />}
      {label}
    </>
  );
  return href ? (
    <Link href={href} aria-current={active ? "page" : undefined} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} aria-pressed={active} className={className}>
      {content}
    </button>
  );
}

function TextButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="text-sm text-muted underline-offset-2 hover:text-ink hover:underline">
      {children}
    </button>
  );
}

export function BrandNav({
  brands,
  comparisons = [],
  splits = [],
  current,
}: {
  brands: Brand[];
  comparisons?: Comparison[];
  splits?: Split[];
  current?: string; // a brand slug, "compare/<slug>", "partnerships/<slug>" or a review slug; omitted on the home page
}) {
  // Every advertiser with its tabs, in the order brands arrive (alphabetical).
  // Competitors (COMPETITOR_GROUPS) sit under their parent brand, after its own tabs.
  const groups = useMemo(() => {
    const map = new Map<string, (Tab & { rank: number })[]>();
    const add = (advertiser: string, tab: Tab) => {
      const group = COMPETITOR_GROUPS.find((g) => g.competitors.includes(advertiser));
      const owner = group?.parent ?? advertiser;
      const named = group
        ? { ...tab, short: `${group.prefix} · ${advertiser} ${tab.short}`, long: `${group.prefix} · ${advertiser} ${tab.short}` }
        : tab;
      const rank = group ? 1 + group.competitors.indexOf(advertiser) : 0;
      map.set(owner, [...(map.get(owner) ?? []), { ...named, rank }]);
    };
    const label = { meta: "Meta", google: "Google", tiktok: "TikTok" };
    for (const b of brands) {
      // A Meta tab split into own page vs partnerships is the total of both.
      const short = b.source === "meta" && splits.some((s) => s.slug === b.slug) ? "Meta total" : label[b.source];
      add(b.advertiser, { key: b.slug, href: `/${b.slug}`, short, long: b.name, order: ORDER[b.source] });
    }
    for (const s of splits) {
      const short = `Meta ${s.meta.advertiser} vs partnerships`;
      add(s.meta.advertiser, { key: `partnerships/${s.slug}`, href: `/partnerships/${s.slug}`, short, long: s.name, order: ORDER.split });
    }
    for (const c of comparisons) {
      const short = c.channels.map((ch) => label[ch.source]).join(" vs ");
      add(c.channels[0].advertiser, { key: `compare/${c.slug}`, href: `/compare/${c.slug}`, short, long: c.name, order: ORDER.compare });
    }
    for (const r of REVIEW_TABS) {
      if (map.has(r.advertiser)) add(r.advertiser, { key: r.key, href: `/${r.key}`, short: r.label, long: `${r.advertiser} · ${r.label}`, order: ORDER.review });
    }
    // The brand's own tabs first, in ORDER; then each competitor's, in the group's order.
    return [...map.entries()]
      .sort(([a], [b]) => Number(b === HOME_BRAND) - Number(a === HOME_BRAND) || a.localeCompare(b))
      .map(([advertiser, tabs]) => ({ advertiser, tabs: [...tabs].sort((a, b) => a.rank - b.rank || a.order - b.order) }));
  }, [brands, comparisons, splits]);

  const currentBrand = groups.find((g) => g.tabs.some((t) => t.key === current))?.advertiser ?? ALL;

  // The brand row starts on the page's own brand; a pick only lasts until you change page.
  const [pick, setPick] = useState<{ page?: string; brand: string } | null>(null);
  const selected = pick && pick.page === current ? pick.brand : currentBrand;
  const setSelected = (brand: string) => setPick({ page: current, brand });

  const [collapsed, setCollapsed] = useStored(STORE.collapsed, false);
  const [hidden, setHidden] = useStored<string[]>(STORE.hidden, []);
  const [editing, setEditing] = useState(false);

  const toggleCollapsed = () => setCollapsed(!collapsed);
  const toggleHidden = (advertiser: string) => {
    const next = hidden.includes(advertiser) ? hidden.filter((h) => h !== advertiser) : [...hidden, advertiser];
    setHidden(next);
    if (next.includes(selected)) setSelected(ALL);
  };

  // The page you're on always stays visible, even if its brand is hidden.
  const visible = groups.filter((g) => !hidden.includes(g.advertiser) || g.advertiser === currentBrand);
  const currentTab = groups.flatMap((g) => g.tabs).find((t) => t.key === current);

  if (collapsed) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <TextButton onClick={toggleCollapsed}>▸ Show tabs</TextButton>
        {currentTab && <span className="text-sm text-muted">Viewing {currentTab.long}</span>}
      </div>
    );
  }

  const selectedGroup = visible.find((g) => g.advertiser === selected);

  return (
    <nav aria-label="Brands" className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {editing ? (
          <>
            <span className="text-sm text-muted">Click a brand to hide or show it:</span>
            {groups.map((g) => (
              <Pill
                key={g.advertiser}
                label={g.advertiser}
                logo={g.advertiser}
                active={false}
                muted={hidden.includes(g.advertiser)}
                onClick={() => toggleHidden(g.advertiser)}
              />
            ))}
          </>
        ) : (
          <>
            <Pill label="All" active={selected === ALL} onClick={() => setSelected(ALL)} />
            {visible.map((g) => (
              <Pill
                key={g.advertiser}
                label={g.advertiser}
                logo={g.advertiser}
                active={selected === g.advertiser}
                onClick={() => setSelected(g.advertiser)}
              />
            ))}
          </>
        )}
        <span className="ml-auto flex gap-4">
          <TextButton onClick={() => setEditing(!editing)}>
            {editing ? "Done" : hidden.length ? `Edit brands (${hidden.length} hidden)` : "Edit brands"}
          </TextButton>
          <TextButton onClick={toggleCollapsed}>▾ Hide tabs</TextButton>
        </span>
      </div>

      {!editing && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          {selectedGroup
            ? selectedGroup.tabs.map((t) => <Pill key={t.key} href={t.href} label={t.short} active={t.key === current} />)
            : visible.flatMap((g) => g.tabs).map((t) => <Pill key={t.key} href={t.href} label={t.long} active={t.key === current} />)}
        </div>
      )}
    </nav>
  );
}
