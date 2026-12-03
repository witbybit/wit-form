'use client';

import { useState } from 'react';
import { useField, useForm, withFormProvider } from 'wit-form';
import { TextField } from '../components/fields';
import { Button, Card, Example, FormInspector } from '../components/ui';

// Stands in for uploading to your server or storage. Resolves with the stored file's id.
function uploadFile(
  file: File,
  options: { fail: boolean; onProgress: (percent: number) => void }
) {
  return new Promise<string>((resolve, reject) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent += 10;
      options.onProgress(percent);
      if (options.fail && percent >= 60) {
        clearInterval(timer);
        reject(new Error('The upload failed. Try again.'));
      } else if (percent >= 100) {
        clearInterval(timer);
        resolve(`file_${Math.random().toString(36).slice(2, 8)}`);
      }
    }, 250);
  });
}

const validateAttachment = (value?: string) =>
  !value ? 'Attach your CV' : null;

function AttachmentField(props: { failNextUpload: boolean }) {
  const [progress, setProgress] = useState<number | null>(null);
  const {
    fieldValue,
    setFieldValue,
    extraInfo,
    error,
    isPending,
    trackPending,
    ref,
  } = useField<string, { name: string }>({
    name: 'cvFileId',
    validate: validateAttachment,
  });

  const onPick = (file: File) => {
    setProgress(0);
    // The form counts this field as pending until the upload settles. A submit in the
    // meantime waits for it, then submits the new file id.
    trackPending(
      uploadFile(file, {
        fail: props.failNextUpload,
        onProgress: setProgress,
      })
    )
      .then((fileId) => setFieldValue(fileId, { name: file.name }))
      // A failed upload becomes the field's error, so the form can't be sent without the file
      .catch(() => undefined)
      .finally(() => setProgress(null));
  };

  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-slate-700">
        CV <span className="text-red-500">*</span>
      </span>
      <div className="flex items-center gap-3 text-sm">
        <label className="inline-flex cursor-pointer rounded-md bg-white px-3 py-1.5 font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
          {fieldValue ? 'Replace file' : 'Choose file'}
          <input
            ref={ref}
            type="file"
            className="sr-only"
            disabled={isPending}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onPick(file);
            }}
          />
        </label>
        <span className="text-xs text-slate-500" aria-live="polite">
          {isPending
            ? `Uploading… ${progress ?? 0}%`
            : fieldValue
              ? `${extraInfo?.name} (${fieldValue})`
              : 'No file yet'}
        </span>
      </div>
      {isPending && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full bg-emerald-600 transition-[width]"
            style={{ width: `${progress ?? 0}%` }}
          />
        </div>
      )}
      {error && !isPending && (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      )}
    </div>
  );
}

function ApplicationForm() {
  const [submitted, setSubmitted] = useState<unknown>();
  const [failNextUpload, setFailNextUpload] = useState(false);
  const { handleSubmit, handleReset, formState } = useForm({
    onSubmit: (values) => setSubmitted(values),
  });

  return (
    <Example aside={<FormInspector submitted={submitted} showStatus />}>
      <Card>
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <TextField name="name" label="Full name" required />
          <AttachmentField failNextUpload={failNextUpload} />
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 accent-emerald-600"
              checked={failNextUpload}
              onChange={(e) => setFailNextUpload(e.target.checked)}
            />
            Make the next upload fail
          </label>
          <div className="flex items-center gap-3">
            {/* Not disabled while uploading: the form itself waits for the upload */}
            <Button type="submit" variant="primary">
              {formState.isPending ? 'Send (waits for upload)' : 'Send'}
            </Button>
            <Button variant="ghost" onClick={() => handleReset()}>
              Reset
            </Button>
          </div>
        </form>
      </Card>
    </Example>
  );
}

export default withFormProvider(ApplicationForm);
