import { ChevronDown } from "lucide-react"

export interface FaqAccordionItem {
  question: string
  answer: string
}

interface FaqAccordionProps {
  items: ReadonlyArray<FaqAccordionItem>
  columns?: 1 | 2
  accentHoverClass?: string
}

/**
 * Pure SSR native <details>/<summary> FAQ accordion.
 * - Keeps 100% of FAQ copy in initial HTML for search engines & AI crawlers.
 * - Uses plain text inside <summary> (never nested headings) for screen-reader compliance.
 * - Smooth progressive height animation powered by CSS `details::details-content` in globals.css.
 */
export default function FaqAccordion({
  items,
  columns = 1,
  accentHoverClass = "group-open:text-white",
}: FaqAccordionProps) {
  return (
    <div
      className={
        columns === 2
          ? "mt-7 grid gap-2.5 sm:mt-10 md:grid-cols-2 md:items-start md:gap-4"
          : "mt-7 divide-y divide-white/[0.08] border-y border-white/[0.08] sm:mt-10"
      }
    >
      {items.map((item, idx) => (
        <details
          key={item.question}
          open={idx === 0}
          className={
            columns === 2
              ? "ps-faq-item group rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 transition-colors open:border-white/15 open:bg-white/[0.035] sm:px-5"
              : "ps-faq-item group"
          }
        >
          <summary
            className={`flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-[15px] font-semibold leading-snug text-zinc-100 transition-colors hover:text-white sm:text-base ${accentHoverClass}`}
          >
            <span>{item.question}</span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-open:rotate-180 group-open:text-white"
              aria-hidden="true"
            />
          </summary>
          <p className="pb-4 pr-6 text-sm leading-6 text-zinc-400 sm:pb-5">
            {item.answer}
          </p>
        </details>
      ))}
    </div>
  )
}
