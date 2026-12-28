import { zodResolver } from '@hookform/resolvers/zod';
import { type AdminShopCategory, shopCategoryInputSchema } from '@pachamama/shared';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { FieldError, FormErrorSummary } from '@/features/menu/form-error-summary';
import { applyServerErrors, errorKey } from '@/features/menu/form-errors';
import { UnsavedChangesDialog } from '@/features/menu/unsaved-changes-dialog';
import { useUnsavedChanges } from '@/features/menu/use-unsaved-changes';
import { useSaveShopCategory } from './admin-api';

const FIELDS = ['nameDe', 'nameEs', 'nameEn'] as const;
type FieldName = (typeof FIELDS)[number];
const idOf = (field: FieldName) => `shop-category-${field}`;

/** Alta y edición de una categoría de la tienda (solo admin). */
export function ShopCategoryForm({
  category,
  onSaved,
}: {
  category?: AdminShopCategory;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const save = useSaveShopCategory();
  const [done, setDone] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isDirty, isSubmitting, submitCount },
  } = useForm<
    z.input<typeof shopCategoryInputSchema>,
    unknown,
    z.output<typeof shopCategoryInputSchema>
  >({
    shouldFocusError: false,
    resolver: zodResolver(shopCategoryInputSchema),
    defaultValues: {
      nameDe: category?.nameDe ?? '',
      nameEs: category?.nameEs ?? '',
      nameEn: category?.nameEn ?? '',
      status: category?.status ?? 'visible',
    },
  });
  const blocker = useUnsavedChanges(isDirty && !done);

  // Se avisa tras renderizar con `done`, para que el bloqueo ya no esté activo al navegar.
  useEffect(() => {
    if (done) onSaved();
  }, [done, onSaved]);

  const onSubmit = handleSubmit(async (data) => {
    try {
      await save.mutateAsync({ id: category?.id, data });
      toast.success(t('admin.menu.categories.saved'));
      setDone(true);
    } catch (err) {
      if (applyServerErrors(err, FIELDS, setError)) return;
      toast.error(t('admin.menu.errors.saveFailed'));
    }
  });

  const labelOf = (field: FieldName) => t(`admin.menu.categories.form.${field}`);

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-2xl space-y-5">
      {submitCount > 0 ? (
        <FormErrorSummary
          attempt={submitCount}
          items={FIELDS.filter((field) => errors[field]?.message).map((field) => ({
            id: idOf(field),
            label: labelOf(field),
            message: errorKey(errors[field]?.message) ?? '',
            focus: () => setFocus(field),
          }))}
        />
      ) : null}
      {FIELDS.map((name) => {
        const error = errorKey(errors[name]?.message);
        const english = name === 'nameEn';
        return (
          <div key={name} className="space-y-2">
            <Label htmlFor={idOf(name)}>
              {labelOf(name)}
              {english ? null : <span aria-hidden="true"> *</span>}
            </Label>
            <Input
              id={idOf(name)}
              aria-required={english ? undefined : true}
              aria-invalid={error ? true : undefined}
              aria-describedby={
                [english && `${idOf(name)}-hint`, error && `${idOf(name)}-error`]
                  .filter(Boolean)
                  .join(' ') || undefined
              }
              {...register(name)}
            />
            {english ? (
              <p id={`${idOf(name)}-hint`} className="text-sm text-muted-foreground">
                {t('admin.menu.englishHint')}
              </p>
            ) : null}
            <FieldError id={`${idOf(name)}-error`} message={error} />
          </div>
        );
      })}
      <Controller
        control={control}
        name="status"
        render={({ field }) => (
          <div className="flex items-center gap-3">
            <Switch
              id="shop-category-status"
              checked={field.value === 'visible'}
              onCheckedChange={(on) => field.onChange(on ? 'visible' : 'hidden')}
            />
            <Label htmlFor="shop-category-status">{t('admin.shop.form.visible')}</Label>
          </div>
        )}
      />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? t('admin.menu.saving') : t('admin.menu.save')}
      </Button>
      <UnsavedChangesDialog blocker={blocker} />
    </form>
  );
}
