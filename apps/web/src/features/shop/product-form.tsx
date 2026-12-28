import { zodResolver } from '@hookform/resolvers/zod';
import { type AdminProduct, type AdminShopCategory, CONTENT_UNITS } from '@pachamama/shared';
import { useEffect, useState } from 'react';
import { Controller, type Resolver, useController, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { AllergenPicker } from '@/features/menu/allergen-picker';
import { FieldError, FormErrorSummary } from '@/features/menu/form-error-summary';
import { applyServerErrors, errorKey } from '@/features/menu/form-errors';
import { ImageField } from '@/features/menu/image-field';
import { checkImageFile } from '@/features/menu/image-file';
import { UnsavedChangesDialog } from '@/features/menu/unsaved-changes-dialog';
import { useMenuName } from '@/features/menu/use-menu-name';
import { useUnsavedChanges } from '@/features/menu/use-unsaved-changes';
import { useSaveProduct, useSetProductImage } from './admin-api';
import {
  changedFields,
  productDefaults,
  productFormSchema,
  type ProductFormOutput,
  type ProductFormValues,
  toProductInput,
} from './product-form-schema';

/** Orden de los campos en pantalla (resumen de errores y foco). */
const FIELDS = [
  'categoryId',
  'nameDe',
  'nameEs',
  'nameEn',
  'descriptionDe',
  'descriptionEs',
  'descriptionEn',
  'price',
  'contentAmount',
  'allergens',
  'image',
] as const satisfies readonly (keyof ProductFormValues)[];
type FieldName = (typeof FIELDS)[number];
type TextField = Exclude<FieldName, 'categoryId' | 'allergens' | 'image'>;

const DESCRIPTION_MAX = 1000;
const LABELS: Record<FieldName, string> = {
  categoryId: 'admin.menu.dishes.form.category',
  nameDe: 'admin.menu.dishes.form.nameDe',
  nameEs: 'admin.menu.dishes.form.nameEs',
  nameEn: 'admin.menu.dishes.form.nameEn',
  descriptionDe: 'admin.menu.dishes.form.descriptionDe',
  descriptionEs: 'admin.menu.dishes.form.descriptionEs',
  descriptionEn: 'admin.menu.dishes.form.descriptionEn',
  price: 'admin.menu.dishes.form.price',
  contentAmount: 'admin.shop.form.content',
  allergens: 'admin.menu.dishes.form.allergens',
  image: 'admin.menu.dishes.form.photo',
};
const idOf = (field: FieldName) =>
  field === 'allergens' ? 'product-allergen-A' : `product-${field}`;

/** Alta y edición de un producto de la tienda. `readOnly`: el personal solo consulta. */
export function ProductForm({
  product,
  categories,
  categoryId,
  readOnly = false,
  onSaved,
}: {
  product?: AdminProduct;
  categories: AdminShopCategory[];
  /** Categoría propuesta en un alta. */
  categoryId?: number;
  readOnly?: boolean;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const nameOf = useMenuName();
  const save = useSaveProduct();
  const setImage = useSetProductImage();
  const [done, setDone] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    setFocus,
    setValue,
    formState: { errors, isDirty, isSubmitting, submitCount },
  } = useForm<ProductFormValues, unknown, ProductFormOutput>({
    shouldFocusError: false,
    resolver: zodResolver(productFormSchema) as unknown as Resolver<
      ProductFormValues,
      unknown,
      ProductFormOutput
    >,
    defaultValues: productDefaults(product, categoryId),
  });
  const blocker = useUnsavedChanges(isDirty && !done);
  const imageField = useController({ control, name: 'image' });
  const [removeImage, descriptionDe, descriptionEs, descriptionEn] = useWatch({
    control,
    name: ['removeImage', 'descriptionDe', 'descriptionEs', 'descriptionEn'],
  });

  // Se avisa tras renderizar con `done`, para que el bloqueo ya no esté activo al navegar.
  useEffect(() => {
    if (done) onSaved();
  }, [done, onSaved]);

  const onSubmit = handleSubmit(async (values) => {
    const { data, image, removeImage: remove } = toProductInput(values);
    let saved: AdminProduct;
    try {
      const changes = product ? changedFields(product, data) : data;
      saved =
        product && Object.keys(changes).length === 0
          ? product
          : await save.mutateAsync({ id: product?.id, data: changes });
    } catch (err) {
      if (!applyServerErrors(err, FIELDS, setError)) {
        toast.error(t('admin.menu.errors.saveFailed'));
      }
      return;
    }
    try {
      if (image || (remove && product?.image)) {
        await setImage.mutateAsync({ id: saved.id, image });
      }
      toast.success(t('admin.shop.productSaved'));
    } catch {
      // Los datos ya están guardados: se dice que solo falta la foto.
      toast.error(t('admin.shop.savedWithoutImage'));
    }
    setDone(true);
  });

  const errorOf = (field: FieldName) => errorKey(errors[field]?.message);

  const a11y = (name: FieldName, opts: { required?: boolean; hint?: boolean } = {}) => ({
    id: idOf(name),
    disabled: readOnly,
    'aria-required': opts.required ? (true as const) : undefined,
    'aria-invalid': errorOf(name) ? (true as const) : undefined,
    'aria-describedby':
      [opts.hint && `${idOf(name)}-hint`, errorOf(name) && `${idOf(name)}-error`]
        .filter(Boolean)
        .join(' ') || undefined,
  });
  const label = (name: FieldName, required = false) => (
    <Label htmlFor={idOf(name)}>
      {t(LABELS[name])}
      {required && !readOnly ? <span aria-hidden="true"> *</span> : null}
    </Label>
  );
  const hint = (name: FieldName, text: string) => (
    <p id={`${idOf(name)}-hint`} className="text-sm text-muted-foreground">
      {text}
    </p>
  );
  const fieldError = (name: FieldName) => (
    <FieldError id={`${idOf(name)}-error`} message={errorOf(name)} />
  );

  const nameInput = (name: TextField, required: boolean) => (
    <div className="space-y-2">
      {label(name, required)}
      <Input {...a11y(name, { required, hint: !required })} {...register(name)} />
      {required ? null : hint(name, t('admin.menu.englishHint'))}
      {fieldError(name)}
    </div>
  );
  const description = (name: TextField, value: string) => (
    <div className="space-y-2">
      {label(name)}
      <Textarea rows={3} {...a11y(name, { hint: true })} {...register(name)} />
      {hint(
        name,
        t('admin.menu.dishes.form.counter', { count: value.length, max: DESCRIPTION_MAX }),
      )}
      {fieldError(name)}
    </div>
  );
  const toggle = (name: 'containsAlcohol' | 'isAvailable' | 'isProvisional', text: string) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="flex items-center gap-3">
          <Switch
            id={`product-${name}`}
            disabled={readOnly}
            checked={field.value}
            onCheckedChange={field.onChange}
          />
          <Label htmlFor={`product-${name}`}>{text}</Label>
        </div>
      )}
    />
  );

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-6">
      {submitCount > 0 ? (
        <FormErrorSummary
          attempt={submitCount}
          items={FIELDS.filter((field) => errors[field]?.message).map((field) => ({
            id: idOf(field),
            label: t(LABELS[field]),
            message: errorOf(field) ?? '',
            focus: () =>
              field === 'image' || field === 'allergens'
                ? document.getElementById(idOf(field))?.focus()
                : setFocus(field),
          }))}
        />
      ) : null}
      {readOnly ? null : (
        <p className="text-sm text-muted-foreground">{t('admin.menu.dishes.form.requiredHint')}</p>
      )}

      <div className="space-y-2">
        {label('categoryId', true)}
        <NativeSelect {...a11y('categoryId', { required: true })} {...register('categoryId')}>
          <option value="">{t('admin.menu.dishes.form.chooseCategory')}</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {nameOf(category)}
            </option>
          ))}
        </NativeSelect>
        {fieldError('categoryId')}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {nameInput('nameDe', true)}
        {nameInput('nameEs', true)}
        {nameInput('nameEn', false)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {description('descriptionDe', descriptionDe)}
        {description('descriptionEs', descriptionEs)}
        {description('descriptionEn', descriptionEn)}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          {label('price', true)}
          <Input
            inputMode="decimal"
            {...a11y('price', { required: true, hint: true })}
            {...register('price')}
          />
          {hint('price', t('admin.menu.dishes.form.priceHint'))}
          {fieldError('price')}
        </div>
        <div className="space-y-2">
          {label('contentAmount')}
          <div className="flex gap-2">
            <Input
              inputMode="decimal"
              {...a11y('contentAmount', { hint: true })}
              {...register('contentAmount')}
            />
            <NativeSelect
              aria-label={t('admin.shop.form.unit')}
              disabled={readOnly}
              className="w-32"
              {...register('contentUnit')}
            >
              {CONTENT_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit === 'piece' ? t('admin.shop.form.pieces') : unit}
                </option>
              ))}
            </NativeSelect>
          </div>
          {hint('contentAmount', t('admin.shop.form.contentHint'))}
          {fieldError('contentAmount')}
        </div>
      </div>

      <AllergenPicker
        idPrefix="product-allergen"
        inputProps={register('allergens')}
        disabled={readOnly}
        error={errorOf('allergens')}
      />
      {toggle('containsAlcohol', t('admin.shop.form.alcohol'))}

      <ImageField
        id={idOf('image')}
        currentUrl={product?.image?.w400 ?? null}
        file={imageField.field.value}
        removed={removeImage}
        readOnly={readOnly}
        error={errorOf('image')}
        onSelect={(file) => {
          const problem = checkImageFile(file);
          if (problem) {
            setError('image', { message: problem });
            return false;
          }
          clearErrors('image');
          imageField.field.onChange(file);
          setValue('removeImage', false, { shouldDirty: true });
          return true;
        }}
        onRemove={() => {
          clearErrors('image');
          imageField.field.onChange(null);
          setValue('removeImage', true, { shouldDirty: true });
        }}
        onKeep={() => setValue('removeImage', false, { shouldDirty: true })}
      />

      <div className="space-y-4">
        {toggle('isAvailable', t('admin.shop.form.available'))}
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <div className="flex items-center gap-3">
              <Switch
                id="product-status"
                disabled={readOnly}
                checked={field.value === 'visible'}
                onCheckedChange={(on) => field.onChange(on ? 'visible' : 'hidden')}
              />
              <Label htmlFor="product-status">{t('admin.shop.form.visible')}</Label>
            </div>
          )}
        />
        {toggle('isProvisional', t('admin.menu.dishes.form.provisional'))}
      </div>

      {readOnly ? null : (
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('admin.menu.saving') : t('admin.menu.save')}
        </Button>
      )}
      <UnsavedChangesDialog blocker={blocker} />
    </form>
  );
}
