import Link from 'next/link';
import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Container, SectionHeading } from './primitives';

function Code(props: { children: ReactNode }) {
  return (
    <code className="rounded bg-fd-muted px-1 py-0.5 font-mono text-[0.85em] text-fd-foreground">
      {props.children}
    </code>
  );
}

const basePath = process.env.DOCS_BASE_PATH ?? '';

/** A plain link for files that aren't pages, like llms.txt */
function FileLink(props: { href: string; children: ReactNode }) {
  return (
    <a
      href={`${basePath}${props.href}`}
      className="font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-300"
    >
      {props.children}
    </a>
  );
}

function DocLink(props: { href: string; children: ReactNode }) {
  return (
    <Link
      href={props.href}
      className="font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-300"
    >
      {props.children}
    </Link>
  );
}

const questions: { q: string; a: ReactNode }[] = [
  {
    q: 'How is it different from React Hook Form or TanStack Form?',
    a: (
      <>
        All three keep typing cheap. React Hook Form shines with native,
        uncontrolled inputs; TanStack Form has the deepest type inference and
        runs outside React too. Wit Form is about speed and having more built
        in: every input is controlled through the same <Code>useField</Code> and
        still mounts faster, table rows keep stable ids, totals can watch a
        single column, one schema maps its errors onto every field, and submit
        waits for uploads. It&apos;s also new, with no devtools or server-action
        helpers yet. See the{' '}
        <DocLink href="/docs/comparison">full comparison</DocLink>.
      </>
    ),
  },
  {
    q: 'Can AI coding agents use it?',
    a: (
      <>
        Yes. The whole documentation is available as plain text for agents at{' '}
        <FileLink href="/llms-full.txt">llms-full.txt</FileLink>, with an index
        at <FileLink href="/llms.txt">llms.txt</FileLink>, and every page has a
        Copy Markdown button. The API is a handful of plain hooks, and with{' '}
        <Code>createFormHooks</Code> TypeScript catches a wrong field name, so
        an agent's mistakes show up as compile errors. Use{' '}
        <Code>Copy AI prompt</Code> at the top of this page to get started.
      </>
    ),
  },
  {
    q: 'Do I need to know Jotai?',
    a: (
      <>
        No. Jotai is the store under the hood, so you install it next to Wit
        Form, but you never create or read atoms yourself. You work with{' '}
        <Code>useForm</Code>, <Code>useField</Code> and the other hooks.
      </>
    ),
  },
  {
    q: 'Will it clash with the Jotai store my app already uses?',
    a: (
      <>
        No. Each <Code>FormProvider</Code> creates its own store, so forms stay
        isolated from your app state and from each other. If you want a form in
        a shared store, for example to read it from outside its provider, pass{' '}
        <Code>skipJotaiProvider: true</Code>. See{' '}
        <DocLink href="/docs/api/form-provider">FormProvider</DocLink>.
      </>
    ),
  },
  {
    q: 'Can I use Zod, Yup or another validation library?',
    a: (
      <>
        Yes. Pass any Standard Schema (Zod, Valibot, ArkType, Effect Schema, Yup
        1.7+) as <Code>schema</Code>, for a field, a list or the whole form,
        with no adapter to install. Errors land on the matching fields. You can
        also call any library from a plain validator. See{' '}
        <DocLink href="/docs/guides/validation#schema-validation">
          schema validation
        </DocLink>
        .
      </>
    ),
  },
  {
    q: 'Does it ship input components?',
    a: (
      <>
        No, it's headless. You write small field components with{' '}
        <Code>useField</Code> once, styled like the rest of your app, and reuse
        them in every form. They can wrap native inputs or your design system.
      </>
    ),
  },
  {
    q: 'Which versions of React does it support?',
    a: (
      <>
        React 18 or newer, with Jotai 3 or newer. The package is ESM-only and
        ships its own TypeScript types. In the Next.js App Router, use the hooks
        in client components (files with <Code>'use client'</Code>).
      </>
    ),
  },
];

export function Faq() {
  return (
    <section className="border-t py-20 sm:py-28">
      <Container className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <SectionHeading
          index="04"
          eyebrow="FAQ"
          title="Questions, answered."
          description={
            <>
              Something missing? Search the docs or{' '}
              <DocLink href="/docs/getting-started">
                start with the guide
              </DocLink>
              .
            </>
          }
        />
        <div className="divide-y border-y">
          {questions.map((item) => (
            <details key={item.q} className="faq-item group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 font-medium outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 [&::-webkit-details-marker]:hidden">
                {item.q}
                <Plus
                  aria-hidden
                  className="size-4 shrink-0 text-fd-muted-foreground transition group-open:rotate-45 motion-reduce:transition-none"
                />
              </summary>
              <p className="max-w-2xl pb-5 leading-relaxed text-fd-muted-foreground">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
