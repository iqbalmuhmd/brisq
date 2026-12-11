import { Plus } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { Pill } from "./pill";
import { container, sectionTitle, sectionTop } from "./styles";

const faqs = [
  {
    question: "Which channels can I publish to?",
    answer:
      "LinkedIn, Facebook and Instagram. Connect any of them from your dashboard, then publish to one, two or all three at once.",
  },
  {
    question: "Can each channel have different text?",
    answer:
      "Yes. Write one main version, then customize any channel. Channels you don't customize keep using the main text, and you can switch back at any time.",
  },
  {
    question: "What happens if a post fails on one channel?",
    answer:
      "The other channels still go out. You'll see which channel failed and why, with a retry button for just that one.",
  },
  {
    question: "How does scheduling work?",
    answer:
      "Pick a date and a time in 15-minute steps, in your own timezone. Until it goes out, you can edit or cancel the post from your dashboard.",
  },
];

export function Faq() {
  return (
    <section id="faq" className={cn(container, sectionTop, "scroll-mt-[84px]")}>
      <div className="mx-auto max-w-[760px]">
        <div className="text-center">
          <Pill>FAQ</Pill>
          <h2 className={sectionTitle}>Questions, answered.</h2>
        </div>

        <Accordion
          type="single"
          collapsible
          defaultValue="item-0"
          className="mt-11 flex flex-col gap-2.5"
        >
          {faqs.map((faq, index) => (
            <AccordionItem
              key={faq.question}
              value={`item-${index}`}
              className="rounded-[18px] border bg-card last:border-b"
            >
              <AccordionTrigger
                className="items-center rounded-[18px] px-[22px] py-5 text-[16.5px] font-semibold tracking-[-0.01em] text-foreground hover:no-underline"
                icon={
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-accent"
                  >
                    <Plus
                      strokeWidth={1.8}
                      className="size-3 transition-transform duration-200 group-data-[state=open]/accordion-trigger:rotate-45"
                    />
                  </span>
                }
              >
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="pr-[70px] pb-[22px] pl-[22px] text-[15px] leading-[1.6] text-pretty text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
