/* Adapted from Affect UI (components/scroll-area-clean demo), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useId, type ReactNode } from "react";
import { ScrollArea } from "./index";
import "./demo.css";

/* The upstream preview: the sources an agent read, in a list that scrolls with fades at its ends, and the attached
   files as a row of chips that scrolls sideways. It doesn't play by itself. */
const SOURCES = [
  { title: "Pricing changes for usage-based plans in 2026", site: "stripe.com", read: "4 min" },
  { title: "How teams budget for LLM inference", site: "a16z.com", read: "9 min" },
  { title: "Token pricing across providers, compared", site: "artificialanalysis.ai", read: "6 min" },
  { title: "Seat-based vs. usage-based: what customers prefer", site: "openviewpartners.com", read: "7 min" },
  { title: "Q3 billing export", site: "Internal · billing-q3.csv", read: "2 min" },
  { title: "Churn after a price change – a case study", site: "profitwell.com", read: "5 min" },
  { title: "Credit packs and prepaid usage", site: "orb.com", read: "3 min" },
  { title: "Designing a pricing page for AI products", site: "growth.design", read: "8 min" },
  { title: "Customer interviews, September", site: "Internal · notes.md", read: "11 min" },
  { title: "The cost of a long context window", site: "anthropic.com", read: "6 min" },
  { title: "Overage fees and how users feel about them", site: "nngroup.com", read: "5 min" },
  { title: "Annual plan discounts that work", site: "priceintelligently.com", read: "4 min" },
];

/* Icons: Hugeicons Free (MIT, © Hugeicons, hugeicons.com) – Globe 02, Csv 01, Pdf 01, Txt (file), Image 01, Code */
const FILE =
  "M20 13V10.6569C20 9.83935 20 9.4306 19.8478 9.06306C19.6955 8.69552 19.4065 8.40649 18.8284 7.82843L14.0919 3.09188C13.593 2.593 13.3436 2.34355 13.0345 2.19575C12.9702 2.165 12.9044 2.13772 12.8372 2.11401C12.5141 2 12.1614 2 11.4558 2C8.21082 2 6.58831 2 5.48933 2.88607C5.26731 3.06508 5.06508 3.26731 4.88607 3.48933C4 4.58831 4 6.21082 4 9.45584V13M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5";

function Icon({ size, children }: { size: number; children: ReactNode }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth="1.5" stroke="currentColor" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

const GLOBE = (
  <Icon size={16}>
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 12C8 18 12 22 12 22C12 22 16 18 16 12C16 6 12 2 12 2C12 2 8 6 8 12Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
    <path d="M21 15H3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    <path d="M21 9H3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
  </Icon>
);

const FILES: { name: string; icon: ReactNode }[] = [
  {
    name: "billing-q3.csv",
    icon: (
      <Icon size={14}>
        <path
          d="M7.5 17.2196C7.44458 16.0292 6.62155 16 5.50505 16C3.78514 16 3.5 16.406 3.5 18V20C3.5 21.594 3.78514 22 5.50505 22C6.62154 22 7.44458 21.9708 7.5 20.7804M20.5 16L18.7229 20.6947C18.3935 21.5649 18.2288 22 17.968 22C17.7071 22 17.5424 21.5649 17.213 20.6947L15.4359 16M12.876 16H11.6951C11.2231 16 10.9872 16 10.8011 16.0761C10.1672 16.3354 10.1758 16.9448 10.1758 17.5C10.1758 18.0553 10.1672 18.6647 10.8011 18.9239C10.9872 19 11.2232 19 11.6951 19C12.167 19 12.4029 19 12.5891 19.0761C13.2229 19.3354 13.2143 19.9447 13.2143 20.5C13.2143 21.0553 13.2229 21.6647 12.5891 21.9239C12.4029 22 12.167 22 11.6951 22H10.4089"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.5"
        />
        <path d={FILE} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      </Icon>
    ),
  },
  {
    name: "pricing-draft.pdf",
    icon: (
      <Icon size={14}>
        <path d={FILE} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path
          d="M19.75 16H17.25C16.6977 16 16.25 16.4477 16.25 17V19M16.25 19V22M16.25 19H19.25M4.25 22V19.5M4.25 19.5V16H6C6.9665 16 7.75 16.7835 7.75 17.75C7.75 18.7165 6.9665 19.5 6 19.5H4.25ZM10.25 16H11.75C12.8546 16 13.75 16.8954 13.75 18V20C13.75 21.1046 12.8546 22 11.75 22H10.25V16Z"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      </Icon>
    ),
  },
  {
    name: "interviews.txt",
    icon: (
      <Icon size={14}>
        <path d={FILE} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path
          d="M10 16L12 19M12 19L14 22M12 19L14 16M12 19L10 22M16.5 16H18.2499M18.2499 16H19.9999M18.2499 16V22M4 16H5.74997M5.74997 16H7.49993M5.74997 16V22"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      </Icon>
    ),
  },
  {
    name: "plans-table.png",
    icon: (
      <Icon size={14}>
        <circle cx="7.5" cy="7.5" r="1.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path
          d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path d="M5 21C9.37246 15.775 14.2741 8.88406 21.4975 13.5424" stroke="currentColor" strokeWidth="1.5" />
      </Icon>
    ),
  },
  {
    name: "usage_model.py",
    icon: (
      <Icon size={14}>
        <path d="M16 6.99998L19.0664 9.64296C20.3554 10.7541 21 11.3096 21 12C21 12.6903 20.3555 13.2459 19.0664 14.357L16 17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d="M8 6.99998L4.93365 9.64296C3.64455 10.7541 3 11.3096 3 12C3 12.6903 3.64455 13.2459 4.93365 14.357L8 17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      </Icon>
    ),
  },
];

export default function ScrollAreaDemo() {
  const id = useId();
  return (
    <div className="sa-demo">
      <section className="sa-demo__card" aria-labelledby={id}>
        <div className="sa-demo__head">
          <span className="sa-demo__title" id={id}>
            Sources
          </span>
          <span className="sa-demo__count">{SOURCES.length} read</span>
        </div>
        <ScrollArea className="sa-demo__list" maxHeight={240} fade aria-label="Sources">
          <ol className="sa-demo__rows">
            {SOURCES.map((s) => (
              <li key={s.title} className="sa-demo__row">
                {GLOBE}
                <span className="sa-demo__text">
                  <span className="sa-demo__name" title={s.title}>
                    {s.title}
                  </span>
                  <span className="sa-demo__meta">{s.site}</span>
                </span>
                <span className="sa-demo__time">{s.read}</span>
              </li>
            ))}
          </ol>
        </ScrollArea>
        <ScrollArea className="sa-demo__files" orientation="horizontal" fade aria-label="Attached files">
          <ul className="sa-demo__chips">
            {FILES.map((f) => (
              <li key={f.name} className="sa-demo__chip">
                {f.icon}
                {f.name}
              </li>
            ))}
          </ul>
        </ScrollArea>
      </section>
    </div>
  );
}
