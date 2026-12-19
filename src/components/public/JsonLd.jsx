/** Structured data for search engines (F36). `<` is escaped so text can't close the script tag. */
export function JsonLd({ data }) {
  // eslint-disable-next-line react/no-danger
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
