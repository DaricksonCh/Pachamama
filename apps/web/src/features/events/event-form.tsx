import { zodResolver } from '@hookform/resolvers/zod';
import {
  type AdminEvent,
  EVENT_DESCRIPTION_MAX,
  eventInputSchema,
  isoDateSchema,
} from '@pachamama/shared';
import { useEffect, useMemo, useState } from 'react';
import { Controller, type Resolver, useController, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { FieldError, FormErrorSummary } from '@/features/menu/form-error-summary';
import { applyServerErrors, errorKey } from '@/features/menu/form-errors';
import { ImageField } from '@/features/menu/image-field';
import { checkImageFile } from '@/features/menu/image-file';
import { UnsavedChangesDialog } from '@/features/menu/unsaved-changes-dialog';
import { useUnsavedChanges } from '@/features/menu/use-unsaved-changes';
import { ApiError } from '@/lib/api';
import { useCreateEvent, useReplaceEventImage, useUpdateEvent } from './api';

const required = z.string().min(1, { error: 'validation.required' });
const dateField = required.pipe(isoDateSchema);

/** Los campos de la API y la imagen; una fecha vacía se avisa como obligatoria. */
const makeSchema = (hasSavedImage: boolean) =>
  z
    .object({
      ...eventInputSchema.shape,
      startsOn: dateField,
      endsOn: dateField,
      image: z
        .custom<File | null>()
        .refine((file) => hasSavedImage || file !== null, { error: 'validation.required' }),
    })
    .refine((v) => v.endsOn >= v.startsOn, {
      error: 'validation.eventEnd',
      path: ['endsOn'],
    });

type FormSchema = ReturnType<typeof makeSchema>;
type FormOutput = z.output<FormSchema>;
interface FormValues {
  image: File | null;
  startsOn: string;
  endsOn: string;
  titleDe: string;
  titleEs: string;
  titleEn: string;
  descriptionDe: string;
  descriptionEs: string;
  descriptionEn: string;
  status: 'visible' | 'hidden';
}

/** Orden de los campos en pantalla (resumen de errores y foco). */
const FIELDS = [
  'image',
  'startsOn',
  'endsOn',
  'titleDe',
  'titleEs',
  'titleEn',
  'descriptionDe',
  'descriptionEs',
  'descriptionEn',
] as const satisfies readonly (keyof FormValues)[];
type FieldName = (typeof FIELDS)[number];
const idOf = (field: FieldName) => `event-${field}`;

function toDefaults(event?: AdminEvent): FormValues {
  return {
    image: null,
    startsOn: event?.startsOn ?? '',
    endsOn: event?.endsOn ?? '',
    titleDe: event?.titleDe ?? '',
    titleEs: event?.titleEs ?? '',
    titleEn: event?.titleEn ?? '',
    descriptionDe: event?.descriptionDe ?? '',
    descriptionEs: event?.descriptionEs ?? '',
    descriptionEn: event?.descriptionEn ?? '',
    status: event?.status ?? 'visible',
  };
}

function imageErrorKey(err: unknown) {
  if (!(err instanceof ApiError)) return null;
  if (err.status === 413) return 'validation.imageTooLarge';
  if (err.status === 415) return 'validation.imageType';
  return null;
}

/** Alta y edición de un evento. Solo la imagen y las fechas son obligatorias. */
export function EventForm({
  event,
  readOnly = false,
  onSaved,
}: {
  event?: AdminEvent;
  readOnly?: boolean;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const create = useCreateEvent();
  const update = useUpdateEvent();
  const replaceImage = useReplaceEventImage();
  const [done, setDone] = useState(false);
  const schema = useMemo(() => makeSchema(event !== undefined), [event]);
  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    setFocus,
    setValue,
    getValues,
    formState: { errors, isDirty, isSubmitting, submitCount },
  } = useForm<FormValues, unknown, FormOutput>({
    shouldFocusError: false,
    resolver: zodResolver(schema) as unknown as Resolver<FormValues, unknown, FormOutput>,
    defaultValues: toDefaults(event),
  });
  const blocker = useUnsavedChanges(isDirty && !done);
  const imageField = useController({ control, name: 'image' });
  const [descriptionDe, descriptionEs, descriptionEn] = useWatch({
    control,
    name: ['descriptionDe', 'descriptionEs', 'descriptionEn'],
  });

  // Se avisa tras renderizar con `done`, para que el bloqueo ya no esté activo al navegar.
  useEffect(() => {
    if (done) onSaved();
  }, [done, onSaved]);

  const onSubmit = handleSubmit(async ({ image, ...data }) => {
    try {
      if (event) {
        // La imagen primero: si se rechaza, no queda medio evento cambiado.
        if (image) {
          await replaceImage.mutateAsync({ id: event.id, image });
          imageField.field.onChange(null);
        }
        await update.mutateAsync({ id: event.id, data });
      } else if (image) {
        await create.mutateAsync({ data, image });
      }
    } catch (err) {
      const imageError = imageErrorKey(err);
      if (imageError) setError('image', { message: imageError });
      else if (!applyServerErrors(err, FIELDS, setError)) {
        toast.error(t('admin.menu.errors.saveFailed'));
      }
      return;
    }
    toast.success(t('admin.events.saved'));
    setDone(true);
  });

  const errorOf = (field: FieldName) => errorKey(errors[field]?.message);
  const labelOf = (field: FieldName) => t(`admin.events.form.${field}`);

  const a11y = (name: FieldName, opts: { required?: boolean; hint?: boolean } = {}) => {
    const describedBy = [
      opts.hint ? `${idOf(name)}-hint` : null,
      errorOf(name) ? `${idOf(name)}-error` : null,
    ].filter(Boolean);
    return {
      id: idOf(name),
      disabled: readOnly,
      'aria-required': opts.required ? (true as const) : undefined,
      'aria-invalid': errorOf(name) ? (true as const) : undefined,
      'aria-describedby': describedBy.length > 0 ? describedBy.join(' ') : undefined,
    };
  };
  const label = (name: FieldName, isRequired = false) => (
    <Label htmlFor={idOf(name)}>
      {labelOf(name)}
      {isRequired && !readOnly ? <span aria-hidden="true"> *</span> : null}
    </Label>
  );

  const dateInput = (name: 'startsOn' | 'endsOn') => (
    <div className="space-y-2">
      {label(name, true)}
      <Input
        type="date"
        {...a11y(name, { required: true })}
        {...register(name, {
          // Lo normal es que acabe el mismo día: se propone y se puede cambiar. Al salir del campo,
          // no al teclear: con el año a medias el valor ya es una fecha (0002-01-16).
          onBlur: () => {
            if (name === 'startsOn' && !getValues('endsOn')) {
              setValue('endsOn', getValues('startsOn'));
            }
          },
        })}
      />
      <FieldError id={`${idOf(name)}-error`} message={errorOf(name)} />
    </div>
  );
  const titleField = (name: 'titleDe' | 'titleEs' | 'titleEn') => (
    <div className="space-y-2">
      {label(name)}
      <Input {...a11y(name)} {...register(name)} />
      <FieldError id={`${idOf(name)}-error`} message={errorOf(name)} />
    </div>
  );
  const descriptionField = (
    name: 'descriptionDe' | 'descriptionEs' | 'descriptionEn',
    value: string,
  ) => (
    <div className="space-y-2">
      {label(name)}
      <Textarea rows={3} {...a11y(name, { hint: true })} {...register(name)} />
      <p id={`${idOf(name)}-hint`} className="text-sm text-muted-foreground">
        {t('admin.menu.dishes.form.counter', { count: value.length, max: EVENT_DESCRIPTION_MAX })}
      </p>
      <FieldError id={`${idOf(name)}-error`} message={errorOf(name)} />
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-6">
      {submitCount > 0 ? (
        <FormErrorSummary
          attempt={submitCount}
          items={FIELDS.filter((field) => errors[field]?.message).map((field) => ({
            id: idOf(field),
            label: labelOf(field),
            message: errorOf(field) ?? '',
            focus: () =>
              field === 'image' ? document.getElementById(idOf(field))?.focus() : setFocus(field),
          }))}
        />
      ) : null}
      {readOnly ? null : (
        <p className="text-sm text-muted-foreground">{t('admin.menu.dishes.form.requiredHint')}</p>
      )}

      <ImageField
        id={idOf('image')}
        legend={`${labelOf('image')}${readOnly ? '' : ' *'}`}
        uncropped
        currentUrl={event?.image.url.w400 ?? null}
        file={imageField.field.value}
        removed={false}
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
          return true;
        }}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {dateInput('startsOn')}
        {dateInput('endsOn')}
      </div>

      <p className="text-sm text-muted-foreground">{t('admin.events.form.textsHint')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {titleField('titleDe')}
        {titleField('titleEs')}
        {titleField('titleEn')}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {descriptionField('descriptionDe', descriptionDe)}
        {descriptionField('descriptionEs', descriptionEs)}
        {descriptionField('descriptionEn', descriptionEn)}
      </div>

      <Controller
        control={control}
        name="status"
        render={({ field }) => (
          <div className="flex items-center gap-3">
            <Switch
              id="event-status"
              disabled={readOnly}
              checked={field.value === 'visible'}
              onCheckedChange={(on) => field.onChange(on ? 'visible' : 'hidden')}
            />
            <Label htmlFor="event-status">{t('admin.events.form.visible')}</Label>
          </div>
        )}
      />

      {readOnly ? null : (
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('admin.menu.saving') : t('admin.menu.save')}
        </Button>
      )}
      <UnsavedChangesDialog blocker={blocker} />
    </form>
  );
}
