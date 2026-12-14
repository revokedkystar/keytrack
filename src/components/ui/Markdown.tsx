import ReactMarkdown, { type Components } from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/cn";

/** Markdown is untrusted (CLAUDE.md security): raw HTML is dropped and output is sanitised. */
const COMPONENTS: Components = {
  h1: ({ children }) => <h2 className="mt-6 mb-2 text-title text-label first:mt-0">{children}</h2>,
  h2: ({ children }) => (
    <h3 className="mt-5 mb-2 text-title-sm text-label first:mt-0">{children}</h3>
  ),
  h3: ({ children }) => (
    <h4 className="mt-4 mb-1.5 text-headline text-label first:mt-0">{children}</h4>
  ),
  p: ({ children }) => <p className="my-3 first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => (
    <ul className="my-3 list-disc space-y-1 pl-5 marker:text-label-tertiary">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="my-3 list-decimal space-y-1 pl-5 marker:text-label-secondary">{children}</ol>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-3 border-l-2 border-accent pl-3 text-label-secondary">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      className="text-accent-text underline decoration-1 underline-offset-2"
      target="_blank"
      rel="noopener noreferrer nofollow"
    >
      {children}
    </a>
  ),
  code: ({ className, children }) => (
    <code className={cn("rounded-md bg-fill px-1.5 py-0.5 font-mono text-[0.9em]", className)}>
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="my-3 overflow-x-auto rounded-small bg-fill p-3 font-mono text-footnote [&_code]:bg-transparent [&_code]:p-0">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto">
      <table className="w-full text-left text-subheadline tabular-nums">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="px-2 py-1.5 font-semibold hairline-b">{children}</th>,
  td: ({ children }) => <td className="px-2 py-1.5 hairline-b">{children}</td>,
  hr: () => <hr className="my-5 border-separator" />,
  img: () => null,
};

export function Markdown({
  source,
  className,
}: {
  source: string;
  className?: string;
}): React.ReactElement {
  return (
    <div className={cn("text-body [overflow-wrap:anywhere] text-label", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={COMPONENTS}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
