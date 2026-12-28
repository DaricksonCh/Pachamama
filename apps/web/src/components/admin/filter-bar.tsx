import { Search } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';

/** Marco común de los filtros del panel: botones rápidos, campos, aviso y «Quitar filtros». */
export function FilterBar({
  label,
  active,
  onReset,
  onSubmit,
  quick,
  hint,
  children,
}: {
  label: string;
  /** Hay algún filtro puesto: se ofrece quitarlos. */
  active: boolean;
  onReset: () => void;
  onSubmit?: () => void;
  quick?: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <form
      role="search"
      aria-label={label}
      className="space-y-4 rounded-lg border p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
    >
      {quick}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
      {hint || active ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {hint}
          {active ? (
            <Button type="button" variant="outline" size="sm" onClick={onReset}>
              {t('admin.table.reset')}
            </Button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}

/** Botones de filtro rápido: uno activo a la vez. */
export function QuickFilter<V extends string>({
  label,
  options,
  isActive,
  onChange,
}: {
  label: string;
  options: readonly { value: V; label: string }[];
  isActive: (value: V) => boolean;
  onChange: (value: V) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="sm"
          variant={isActive(option.value) ? 'default' : 'outline'}
          aria-pressed={isActive(option.value)}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}

export function SearchField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id={id}
          type="search"
          autoComplete="off"
          className="ps-8"
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  /** Las `<option>`; la primera, con valor '', es «todos». */
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </NativeSelect>
    </div>
  );
}
