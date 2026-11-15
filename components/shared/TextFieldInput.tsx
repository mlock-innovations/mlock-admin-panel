import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface TextFieldInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  inputMode?: 'text' | 'numeric' | 'decimal' | 'tel';
}

// A label with a text box under it.
export default function TextFieldInput({ id, label, value, onChange, placeholder, hint, inputMode }: TextFieldInputProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input id={id} value={value} placeholder={placeholder} inputMode={inputMode} onChange={(event) => onChange(event.target.value)} />
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
