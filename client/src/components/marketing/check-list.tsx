import { Check } from "lucide-react";

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="mt-7 flex flex-col gap-3.5">
      {items.map((item) => (
        <li
          key={item}
          className="flex items-center gap-3 text-[15.5px] text-foreground"
        >
          <span
            aria-hidden="true"
            className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft"
          >
            <Check strokeWidth={3} className="size-3 text-brand" />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}
