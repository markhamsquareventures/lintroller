/** The switch between the rule list and the collections, under the page intro on both pages. */
export function SectionTabs({ current }: { current: 'rules' | 'collections' }) {
  const tabs = [
    { key: 'rules', label: 'Rules', href: '/' },
    { key: 'collections', label: 'Collections', href: '/collections/' },
  ] as const;

  return (
    <nav aria-label="Sections" className="control-group">
      {tabs.map((tab) => (
        <a
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === current ? 'page' : undefined}
          className={tab.key === current ? 'btn btn-primary max-sm:h-11' : 'btn btn-secondary max-sm:h-11'}
        >
          {tab.label}
        </a>
      ))}
    </nav>
  );
}
