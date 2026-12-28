"use client";

import { SegmentedControl } from "./ui/segmented-control";
import { useTheme } from "@/lib/hooks/use-theme";

export function ThemeToggle() {
    const { mode, setThemeMode } = useTheme();

    return (
        <SegmentedControl
            aria-label="Theme"
            value={mode}
            onChange={setThemeMode}
            options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
                { value: "system", label: "System" },
            ]}
        />
    );
}
