'use client';

import { useEffect, useId, useState, type KeyboardEvent } from 'react';
import { Clock } from 'lucide-react';
import { askQuestionLength } from '@ordo/shared-types';
import {
  clearAskHistory,
  historyMatching,
  readAskHistory,
  subscribeAskHistory,
} from '@/lib/ask-history';

function browserStore(): Storage | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

/** Champ « Demander à Ordo » avec les questions récentes, partagées par les deux barres. */
export function AskHistoryField({
  value,
  onChange,
  onPick,
  placeholder,
  label,
  inputClassName,
  /** Dock bas : liste au-dessus du champ. Top bar : en dessous (défaut). */
  listPlacement = 'below',
}: {
  value: string;
  onChange: (value: string) => void;
  onPick: (question: string) => void;
  placeholder: string;
  label: string;
  inputClassName: string;
  listPlacement?: 'above' | 'below';
}) {
  const listId = useId();
  const [history, setHistory] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const items = historyMatching(history, value);

  useEffect(() => {
    const store = browserStore();
    if (!store) return;
    const refresh = () => setHistory(readAskHistory(store));
    refresh();
    return subscribeAskHistory(refresh);
  }, []);

  function pick(question: string) {
    setOpen(false);
    setActive(-1);
    onPick(question);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setOpen(false);
      setActive(-1);
      return;
    }
    if (!open || items.length === 0) {
      if (event.key === 'ArrowDown' && items.length > 0) {
        event.preventDefault();
        setOpen(true);
        setActive(0);
      }
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => (index + 1) % items.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => (index <= 0 ? items.length - 1 : index - 1));
    } else if (event.key === 'Enter' && active >= 0 && items[active]) {
      event.preventDefault();
      pick(items[active]);
    }
  }

  return (
    <div className="relative min-w-0 flex-1">
      <input
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onMouseDown={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={label}
        aria-expanded={open && items.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        role="combobox"
        maxLength={askQuestionLength.max}
        enterKeyHint="search"
        className={inputClassName}
      />
      {open && items.length > 0 ? (
        <div
          id={listId}
          role="listbox"
          aria-label="Questions récentes"
          onMouseDown={(event) => event.preventDefault()}
          className={`absolute right-0 left-0 z-30 overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] py-1 shadow-lg ${
            listPlacement === 'above'
              ? 'bottom-[calc(100%+0.5rem)]'
              : 'top-[calc(100%+0.5rem)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 px-3 pt-1.5 pb-1">
            <p className="text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
              Récent
            </p>
            <button
              type="button"
              onClick={() => {
                const store = browserStore();
                if (store) clearAskHistory(store);
                setOpen(false);
              }}
              className="shrink-0 cursor-pointer text-xs text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
            >
              Effacer l&apos;historique
            </button>
          </div>
          {items.map((item, index) => (
            <button
              key={item}
              id={`${listId}-${index}`}
              type="button"
              role="option"
              aria-selected={index === active}
              onMouseEnter={() => setActive(index)}
              onClick={() => pick(item)}
              className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm text-[var(--text-primary)] ${index === active ? 'bg-[var(--ai-subtle)]' : ''}`}
            >
              <Clock
                aria-hidden
                className="h-3.5 w-3.5 shrink-0 text-[var(--icon-default)]"
                strokeWidth={1.75}
              />
              <span className="truncate">{item}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
