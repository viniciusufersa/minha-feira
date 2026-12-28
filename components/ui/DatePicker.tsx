import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";

import { dayLabel, localDay } from "@/lib/domain";
import { Button } from "./button";
import { IconButton } from "./feedback";

export function DatePicker({
  initial = localDay(),
  change,
}: {
  initial?: string;
  change?: (v: string) => void;
}) {
  const [day, setDay] = useState(initial);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(new Date(initial + "T12:00:00"));
  const year = month.getFullYear(),
    monthIndex = month.getMonth();
  function choose(value: string) {
    setDay(value);
    setOpen(false);
    change?.(value);
  }
  return (
    <div className="calendar">
      <input type="hidden" name="purchaseDate" value={day} />
      <button
        type="button"
        className="between w-full"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <CalendarDays size={19} />
        Data da compra <span className="ml-auto">{dayLabel(day)}</span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <>
          <div className="between">
            <IconButton
              title="Mês anterior"
              onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}
            >
              <ChevronLeft />
            </IconButton>
            <span aria-live="polite">
              {month.toLocaleDateString("pt-BR", {
                month: "long",
                year: "numeric",
              })}
            </span>
            <IconButton
              title="Próximo mês"
              onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}
            >
              <ChevronRight />
            </IconButton>
          </div>
          <div className="days">
            {["D", "S", "T", "Q", "Q", "S", "S"].map((v, k) => (
              <small key={k}>{v}</small>
            ))}
            {Array.from(
              { length: new Date(year, monthIndex + 1, 0).getDate() },
              (_, i) => {
                const date = new Date(year, monthIndex, i + 1),
                  key = localDay(date);
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={dayLabel(key)}
                    aria-pressed={key === day}
                    style={{
                      gridColumnStart: i === 0 ? date.getDay() + 1 : undefined,
                    }}
                    onClick={() => choose(key)}
                  >
                    {i + 1}
                  </button>
                );
              },
            )}
          </div>
          <Button
            variant="ghost"
            onClick={() => {
              setMonth(new Date());
              choose(localDay());
            }}
          >
            Hoje
          </Button>
        </>
      )}
    </div>
  );
}
