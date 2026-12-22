"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";

export interface CustomSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  id: string;
  name?: string;
  options: CustomSelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  variant?: "light" | "dark";
  className?: string;
}

/**
 * Accessible custom dropdown matching PRISMA styling, keyboard navigation, and Lenis scrolling.
 */
export function CustomSelect({
  id,
  name,
  options,
  value,
  defaultValue = "",
  onChange,
  placeholder = "Pilih opsi…",
  disabled = false,
  variant = "light",
  className = "",
}: CustomSelectProps) {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const shouldReduceMotion = useReducedMotion();
  const reactId = useId();
  const listboxId = `${id || reactId}-listbox`;

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!isControlled) {
      setInternalValue(defaultValue);
    }
  }, [defaultValue, isControlled]);

  const currentValue = isControlled ? value : internalValue;

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === currentValue) ?? null,
    [options, currentValue]
  );

  const firstEnabledIndex = useMemo(
    () => options.findIndex((opt) => !opt.disabled),
    [options]
  );

  const selectedIndex = useMemo(
    () => options.findIndex((opt) => opt.value === currentValue && !opt.disabled),
    [options, currentValue]
  );

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, isOpen]);

  function openMenu() {
    if (disabled || options.length === 0) return;
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUpward(spaceBelow < 240 && spaceAbove > spaceBelow);
    }
    const initialIdx = selectedIndex >= 0 ? selectedIndex : firstEnabledIndex;
    setActiveIndex(initialIdx);
    setIsOpen(true);
  }

  function closeMenu(restoreFocus = false) {
    setIsOpen(false);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }

  function selectOption(option: CustomSelectOption) {
    if (option.disabled) return;
    if (!isControlled) {
      setInternalValue(option.value);
    }
    onChange?.(option.value);
    closeMenu(true);
  }

  function moveActive(step: 1 | -1) {
    if (options.length === 0) return;
    let next = activeIndex;
    for (let i = 0; i < options.length; i += 1) {
      next = (next + step + options.length) % options.length;
      if (!options[next]?.disabled) {
        setActiveIndex(next);
        return;
      }
    }
  }

  function jumpToEdge(edge: "start" | "end") {
    const indices =
      edge === "start"
        ? options.map((_, i) => i)
        : options.map((_, i) => options.length - 1 - i);
    for (const idx of indices) {
      if (!options[idx]?.disabled) {
        setActiveIndex(idx);
        return;
      }
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;

    if (!isOpen) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    switch (event.key) {
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        closeMenu(true);
        break;
      case "Tab":
        setIsOpen(false);
        break;
      case "ArrowDown":
        event.preventDefault();
        moveActive(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveActive(-1);
        break;
      case "Home":
        event.preventDefault();
        jumpToEdge("start");
        break;
      case "End":
        event.preventDefault();
        jumpToEdge("end");
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (activeIndex >= 0 && options[activeIndex]) {
          selectOption(options[activeIndex]);
        }
        break;
      default:
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const query = event.key.toLowerCase();
          const startFrom = activeIndex >= 0 ? activeIndex + 1 : 0;
          for (let offset = 0; offset < options.length; offset += 1) {
            const idx = (startFrom + offset) % options.length;
            const opt = options[idx];
            if (opt && !opt.disabled && opt.label.toLowerCase().startsWith(query)) {
              setActiveIndex(idx);
              break;
            }
          }
        }
        break;
    }
  }

  const isDark = variant === "dark";

  const triggerClasses = isDark
    ? "border-slate-600 bg-slate-800 text-white hover:border-slate-400 hover:bg-slate-700/80 focus-visible:border-[#EAB308] focus-visible:ring-2 focus-visible:ring-[#EAB308]/30 disabled:border-slate-700 disabled:bg-slate-900 disabled:text-slate-500"
    : "border-slate-300 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50/80 focus-visible:border-[#0E4DA4] focus-visible:ring-2 focus-visible:ring-[#0E4DA4]/20 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500";

  const menuClasses = isDark
    ? "border-slate-600 bg-slate-900 text-white shadow-xl"
    : "border-slate-200 bg-white text-slate-900 shadow-lg";

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={`relative min-w-0 ${className}`}
    >
      {name && <input type="hidden" name={name} value={currentValue} />}

      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={
          isOpen && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
        }
        onClick={() => (isOpen ? closeMenu(false) : openMenu())}
        className={`flex min-h-[44px] w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-3 text-left text-sm transition-[border-color,background-color,box-shadow] duration-150 ${triggerClasses}`}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selectedOption
              ? ""
              : isDark
                ? "text-slate-400"
                : "text-slate-500"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            isDark ? "text-slate-300" : "text-slate-500"
          } ${isOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.ul
            id={listboxId}
            role="listbox"
            data-lenis-prevent
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, y: openUpward ? 4 : -4, scale: 0.985 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? undefined
                : { opacity: 0, y: openUpward ? 4 : -4, scale: 0.985 }
            }
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className={`absolute left-0 z-50 max-h-64 w-full overflow-y-auto overscroll-contain rounded-lg border p-1 ${
              openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
            } ${menuClasses}`}
          >
            {options.map((option, index) => {
              const isSelected = option.value === currentValue;
              const isActive = index === activeIndex;

              const optionColorClasses = isDark
                ? isSelected
                  ? "bg-[#0E4DA4] font-semibold text-white"
                  : isActive
                    ? "bg-slate-800 text-white"
                    : "text-slate-100 hover:bg-slate-800"
                : isSelected
                  ? "bg-[#0E4DA4]/10 font-semibold text-[#0A1E47]"
                  : isActive
                    ? "bg-slate-100 text-slate-900"
                    : "text-slate-800 hover:bg-slate-100";

              return (
                <li key={`${option.value}-${index}`} role="none">
                  <button
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    id={`${listboxId}-opt-${index}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={option.disabled}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => selectOption(option)}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors duration-100 disabled:cursor-not-allowed disabled:opacity-50 ${optionColorClasses}`}
                  >
                    <span className="min-w-0 flex-1 break-words leading-snug">
                      {option.label}
                    </span>
                    {isSelected && (
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isDark ? "text-[#FDE047]" : "text-[#0E4DA4]"
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
