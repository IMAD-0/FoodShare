import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/utils/cn";
import type { Category } from "@/types";

interface CategorySelectProps {
  label: string;
  value: number | "";
  onChange: (value: number | "") => void;
  options: Category[];
  error?: string;
}

export function CategorySelect({ label, value, onChange, options, error }: CategorySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedCategory = options.find((c) => c.id === value);

  return (
    <div className="w-full flex flex-col gap-1.5" ref={containerRef}>
      <label className="text-sm font-medium text-slate-700">{label}</label>
      
      <div className="relative">
        {/* Trigger */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "flex w-full items-center justify-between rounded-xl border bg-white px-4 py-2.5 text-left text-base shadow-sm outline-none transition-all",
            isOpen 
              ? "border-emerald-500 ring-2 ring-emerald-500/20" 
              : error 
                ? "border-red-300 ring-4 ring-red-500/10 focus:border-red-500 focus:ring-red-500/20" 
                : "border-slate-300 hover:border-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10",
            !selectedCategory && "text-slate-500"
          )}
        >
          <span className="flex items-center gap-2 truncate">
            {selectedCategory ? (
              <>
                <span className="text-xl">{selectedCategory.icon}</span>
                <span className="text-slate-900">{selectedCategory.name}</span>
              </>
            ) : (
              "Select category"
            )}
          </span>
          <ChevronDown className={cn("h-5 w-5 text-slate-400 transition-transform", isOpen && "rotate-180")} />
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <ul className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg outline-none">
            {options.map((category) => (
              <li
                key={category.id}
                onClick={() => {
                  onChange(category.id);
                  setIsOpen(false);
                }}
                className={cn(
                  "flex cursor-pointer items-center gap-2 px-4 py-2 text-base transition-colors",
                  value === category.id
                    ? "bg-blue-600 text-white"
                    : "text-slate-700 hover:bg-blue-600 hover:text-white"
                )}
              >
                <span className="text-xl">{category.icon}</span>
                <span>{category.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
