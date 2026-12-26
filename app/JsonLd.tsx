// Renders one structured data block. Data is built in code from visible
// page content, so search engines read the same facts visitors read.
export default function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
