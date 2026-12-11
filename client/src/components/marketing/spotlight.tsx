import { cn } from "@/lib/utils";
import { CheckList } from "./check-list";
import { Pill } from "./pill";
import { container, sectionCopy, sectionTitle, sectionTop } from "./styles";

type SpotlightProps = {
  id?: string;
  pill: string;
  title: string;
  body: string;
  checks: string[];
  visual: React.ReactNode;
  reversed?: boolean;
};

export function Spotlight({
  id,
  pill,
  title,
  body,
  checks,
  visual,
  reversed = false,
}: SpotlightProps) {
  return (
    <section
      id={id}
      className={cn(container, sectionTop, id && "scroll-mt-[84px]")}
    >
      <div className="flex flex-col gap-10 md:grid md:grid-cols-2 md:items-center md:gap-[72px]">
        {reversed && <div className="order-2 md:order-none">{visual}</div>}
        <div>
          <Pill>{pill}</Pill>
          <h2 className={sectionTitle}>{title}</h2>
          <p className={sectionCopy}>{body}</p>
          <CheckList items={checks} />
        </div>
        {!reversed && <div>{visual}</div>}
      </div>
    </section>
  );
}
