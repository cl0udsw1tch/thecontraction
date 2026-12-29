import { Switch } from "@thecontraction/ui-components/switch";

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="pe-setting">
      <span>{label}</span>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} className="my-2" />
    </div>
  );
}
