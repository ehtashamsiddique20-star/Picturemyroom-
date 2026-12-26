import JsonLd from "./JsonLd";
import { breadcrumbJsonLd } from "./seo";

// Visible breadcrumb trail plus matching BreadcrumbList structured data.
export default function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(items)} />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <ol>
          {items.map((item, i) => (
            <li key={item.path}>
              {i < items.length - 1 ? (
                <a href={item.path}>{item.name}</a>
              ) : (
                <span aria-current="page">{item.name}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
