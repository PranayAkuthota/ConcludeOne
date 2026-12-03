import { Moon, Sun } from "lucide-react";
import { useTheme, THEMES } from "@/lib/theme";
import { cn } from "@/lib/utils";

const OPTIONS = {
  dark: { label: "Dark", icon: Moon, hint: "Default. Quiet and low-glare." },
  light: { label: "Light", icon: Sun, hint: "Brighter surfaces for well-lit rooms." },
};

export function AppearanceCard() {
  const [theme, setTheme] = useTheme();

  return (
    <div className="glass-panel space-y-5 rounded-xl p-6">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Appearance</h3>
        <p className="mt-1 text-xs text-muted-foreground">Choose how Conclude One looks on this device.</p>
      </div>

      <div role="radiogroup" aria-label="Theme" className="grid gap-3 sm:grid-cols-2">
        {THEMES.map((value) => {
          const option = OPTIONS[value];
          const selected = theme === value;
          const Icon = option.icon;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setTheme(value)}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-4 text-left transition-colors",
                selected ? "border-foreground/40 bg-muted" : "border-border hover:border-foreground/20"
              )}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>
                <span className="block text-sm font-medium text-foreground">{option.label}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{option.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
