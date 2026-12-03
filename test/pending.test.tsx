import { act, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Field,
  FormProvider,
  useField,
  useFieldArray,
  useForm,
  useFormContext,
  type PendingSubmitBehavior,
} from '../src';
import { render, run, unmount } from './render';

afterEach(() => {
  unmount();
});

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Lets tracked promises settle (they stay pending for one more tick after settling) */
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });

type Api = { [key: string]: any };

function Upload(props: { api: Api; name?: string; skipUnregister?: boolean }) {
  const field = useField<string>({
    name: props.name ?? 'fileId',
    skipUnregister: props.skipUnregister,
  });
  props.api[props.name ?? 'fileId'] = field;
  return null;
}

async function setup(options?: {
  whilePending?: PendingSubmitBehavior;
  onSubmit?: (values: any) => any;
  skipUnregister?: boolean;
}) {
  const api: Api = {};
  const onSubmit = vi.fn(options?.onSubmit ?? (() => undefined));
  const onError = vi.fn();
  let setShow: (show: boolean) => void = () => {};
  function Form() {
    const [show, _setShow] = useState(true);
    setShow = _setShow;
    api.form = useForm({
      onSubmit,
      onError,
      whilePending: options?.whilePending,
    });
    api.ctx = useFormContext();
    // Read so the test can check them
    void api.form.formState.isPending;
    void api.form.formState.submitCount;
    return show ? (
      <Upload api={api} skipUnregister={options?.skipUnregister} />
    ) : null;
  }
  await render(
    <FormProvider>
      <Form />
    </FormProvider>
  );
  return { api, onSubmit, onError, setShow: (show: boolean) => setShow(show) };
}

describe('trackPending', () => {
  it('counts several pending promises and returns the promise unchanged', async () => {
    const { api } = await setup();
    const a = deferred<string>();
    const b = deferred<string>();
    let returned: any;
    await run(() => {
      returned = api.fileId.trackPending(a.promise);
      api.fileId.trackPending(b.promise);
    });
    expect(returned).toBe(a.promise);
    expect(api.fileId.isPending).toBe(true);
    expect(api.form.formState.isPending).toBe(true);

    await run(() => a.resolve('a'));
    await settle();
    // b is still running
    expect(api.fileId.isPending).toBe(true);

    await run(() => b.resolve('b'));
    await settle();
    expect(api.fileId.isPending).toBe(false);
    expect(api.form.formState.isPending).toBe(false);
  });

  it('waits for pending work on submit, then submits the value it set', async () => {
    const { api, onSubmit } = await setup();
    const upload = deferred<string>();
    await run(() => {
      // The usual pattern: set the value when the upload finishes (after a few more steps)
      api.fileId
        .trackPending(upload.promise)
        .then((response: string) => Promise.resolve(response))
        .then((response: string) => response.trim())
        .then((id: string) => api.fileId.setFieldValue(id));
    });
    let submitted: any;
    await act(async () => {
      submitted = api.form.handleSubmit();
      // Enter, a second click, or code: all join the same submit
      api.form.handleSubmit();
      api.form.handleSubmit();
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(api.form.formState.submitCount).toBe(0);
    // getValues is unchanged while pending
    expect(api.form.getValues().values).toEqual({});

    await run(() => upload.resolve('file-1'));
    await settle();
    await act(async () => {
      await submitted;
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toEqual({ fileId: 'file-1' });
    expect(api.form.formState.submitCount).toBe(1);
  });

  it("does nothing on submit while pending with whilePending: 'ignore'", async () => {
    const { api, onSubmit, onError } = await setup({ whilePending: 'ignore' });
    const upload = deferred();
    await run(() => {
      api.fileId.trackPending(upload.promise);
    });
    let result: any = 'not called';
    await run(() => {
      result = api.form.handleSubmit();
    });
    expect(result).toBeUndefined();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(api.form.formState.submitCount).toBe(0);

    await run(() => upload.resolve());
    await settle();
    await run(() => api.form.handleSubmit());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('turns a rejected promise into an error that blocks submit until the value changes', async () => {
    const { api, onSubmit, onError } = await setup();
    const upload = deferred();
    await run(() => {
      api.fileId.trackPending(upload.promise).catch(() => undefined);
    });
    await run(() => upload.reject(new Error('Upload failed')));
    await settle();
    expect(api.fileId.isPending).toBe(false);
    expect(api.fileId.error).toBe('Upload failed');
    expect(api.form.formState.isValid).toBe(false);

    await run(() => api.form.handleSubmit());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onError.mock.calls[0][0]).toEqual([
      { error: 'Upload failed', name: 'fileId', ancestors: [], type: 'field' },
    ]);

    // Picking a new file (a new value) clears it
    await run(() => api.fileId.setFieldValue('file-2'));
    expect(api.fileId.error).toBeUndefined();
    await run(() => api.form.handleSubmit());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('drops pending work when the field is unregistered, and ignores its late result', async () => {
    const { api, setShow, onSubmit } = await setup();
    const upload = deferred();
    await run(() => {
      api.fileId.trackPending(upload.promise).catch(() => undefined);
    });
    await run(() => setShow(false));
    expect(api.form.formState.isPending).toBe(false);
    // A late rejection doesn't mark the (now unregistered) field again
    await run(() => upload.reject(new Error('Upload failed')));
    await settle();
    await run(() => setShow(true));
    expect(api.fileId.isPending).toBe(false);
    expect(api.fileId.error).toBeUndefined();
    await run(() => api.form.handleSubmit());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('keeps pending work when the field unmounts but keeps its value (skipUnregister)', async () => {
    const { api, setShow, onSubmit } = await setup({ skipUnregister: true });
    const upload = deferred<string>();
    const field = api.fileId;
    await run(() => {
      field
        .trackPending(upload.promise)
        .then((id: string) => api.ctx.setValue('fileId', { value: id }));
    });
    await run(() => setShow(false));
    expect(api.form.formState.isPending).toBe(true);
    let submitted: any;
    await act(async () => {
      submitted = api.form.handleSubmit();
    });
    expect(onSubmit).not.toHaveBeenCalled();
    await run(() => upload.resolve('file-3'));
    await settle();
    await act(async () => {
      await submitted;
    });
    expect(onSubmit.mock.calls[0][0]).toEqual({ fileId: 'file-3' });
  });

  it('clears pending work on handleReset and resetInitialValues', async () => {
    const { api } = await setup();
    const first = deferred();
    await run(() => {
      api.fileId.trackPending(first.promise);
    });
    await run(() => api.form.handleReset());
    expect(api.form.formState.isPending).toBe(false);

    const second = deferred();
    await run(() => {
      api.fileId.trackPending(second.promise);
    });
    await run(() => {
      api.ctx.trackPending(deferred().promise);
    });
    expect(api.form.formState.isPending).toBe(true);
    await run(() => api.ctx.resetInitialValues({}));
    expect(api.form.formState.isPending).toBe(false);
    // Late results change nothing
    await run(() => second.resolve());
    await settle();
    expect(api.fileId.isPending).toBe(false);
  });

  it('tracks form-level work from useFormContext', async () => {
    const { api, onSubmit, onError } = await setup();
    const lookup = deferred();
    await run(() => {
      api.ctx.trackPending(lookup.promise).catch(() => undefined);
    });
    expect(api.form.formState.isPending).toBe(true);
    await run(() => lookup.reject(new Error('Address lookup failed')));
    await settle();
    expect(api.form.formState.isPending).toBe(false);
    expect(api.form.formState.formErrors).toEqual(['Address lookup failed']);

    await run(() => api.form.handleSubmit());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onError.mock.calls[0][1]).toEqual(['Address lookup failed']);

    await run(() => api.ctx.clearErrors());
    await run(() => api.form.handleSubmit());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('cancels a waiting submit when the form unmounts', async () => {
    const { api, onSubmit } = await setup();
    const upload = deferred();
    await run(() => {
      api.fileId.trackPending(upload.promise);
    });
    let submitted: any;
    await act(async () => {
      submitted = api.form.handleSubmit();
    });
    unmount();
    await expect(submitted).resolves.toBeUndefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('double submit', () => {
  it('joins a second submit while async onSubmit is running', async () => {
    const save = deferred();
    const { api, onSubmit } = await setup({ onSubmit: () => save.promise });
    let first: any;
    let second: any;
    await act(async () => {
      first = api.form.handleSubmit();
      second = api.form.handleSubmit();
    });
    expect(second).toBe(first);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await run(() => save.resolve());
    await act(async () => {
      await first;
    });
    // Once it has finished, the next submit runs again
    await act(async () => {
      await api.form.handleSubmit();
    });
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });
});

describe('field arrays and <Field>', () => {
  it('tracks pending work on a field array and on <Field>', async () => {
    let fa: any;
    let fieldProps: any;
    let form: any;
    function Form() {
      form = useForm({ onSubmit: () => undefined });
      fa = useFieldArray({ name: 'rows', fieldNames: ['name'] });
      void form.formState.isPending;
      return (
        <Field name="photo">
          {(props) => {
            fieldProps = props;
            return null;
          }}
        </Field>
      );
    }
    await render(
      <FormProvider>
        <Form />
      </FormProvider>
    );
    const importRows = deferred();
    await run(() => {
      fa.trackPending(importRows.promise).catch(() => undefined);
    });
    expect(fa.isPending).toBe(true);
    await run(() => importRows.reject(new Error('Import failed')));
    await settle();
    expect(fa.isPending).toBe(false);
    expect(fa.error).toBe('Import failed');

    const photo = deferred();
    await run(() => {
      fieldProps.trackPending(photo.promise);
    });
    expect(fieldProps.isPending).toBe(true);
    expect(form.formState.isPending).toBe(true);
    await run(() => photo.resolve());
    await settle();
    expect(fieldProps.isPending).toBe(false);
  });
});
