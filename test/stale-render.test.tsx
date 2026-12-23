import { useEffect, useRef, useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  FormProvider,
  useField,
  useFieldArray,
  useForm,
  useFormContext,
} from '../src';
import { container, render } from './render';

// These run without act(), so React schedules the work as it does in the browser. On React 18, the
// re-render below happens before the value set from code reaches the field. CI also runs this suite
// on React 18 (see .github/workflows/ci.yml).
const browserScheduling = () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = false;
};
afterEach(() => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sets values from code in an effect, then re-renders right away (like an API response arriving).
 * It renders `Field` itself (not passed-in children, which React wouldn't re-render), as an app would.
 */
function SetThenRerender(props: {
  set: (ctx: ReturnType<typeof useFormContext>) => void;
  Field: () => React.ReactNode;
}) {
  const ctx = useFormContext();
  const [, setCount] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    props.set(ctx);
    buttonRef.current!.click();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <button ref={buttonRef} onClick={() => setCount((c) => c + 1)}>
        Re-render
      </button>
      <props.Field />
    </>
  );
}

function ShowLater(props: { children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  useForm({
    onSubmit: () => null,
    skipUnregister: true,
    initialValues: { other: 1 },
  });
  return show ? (
    <>{props.children}</>
  ) : (
    <button onClick={() => setShow(true)}>Show</button>
  );
}

async function clickShow() {
  browserScheduling();
  const show = [...container.querySelectorAll('button')].find(
    (button) => button.textContent === 'Show'
  )!;
  show.click();
  await wait(50);
}

describe('a value set from code right before a re-render', () => {
  it('stays set on a field (setFieldValues)', async () => {
    const Price = () => {
      // An inline validator gives the field's effects new dependencies on every render
      const { fieldValue } = useField({
        name: 'price',
        validate: () => undefined,
      });
      return <p data-testid="price">{String(fieldValue)}</p>;
    };
    await render(
      <FormProvider>
        <ShowLater>
          <SetThenRerender
            set={(ctx) => ctx.setFieldValues([{ name: 'price', value: 10 }])}
            Field={Price}
          />
        </ShowLater>
      </FormProvider>
    );
    await clickShow();
    expect(container.querySelector('[data-testid=price]')?.textContent).toBe(
      '10'
    );
  });

  it('stays set on a field array (setValue)', async () => {
    let getRows: () => any[] = () => [];
    const Rows = () => {
      const { fieldArrayProps, getFieldArrayValue } = useFieldArray({
        name: 'items',
        fieldNames: ['label'],
        validate: () => undefined,
      });
      getRows = getFieldArrayValue;
      return <p data-testid="rows">{fieldArrayProps.rowIds.length}</p>;
    };
    await render(
      <FormProvider>
        <ShowLater>
          <SetThenRerender
            set={(ctx) =>
              ctx.setValue(
                { name: 'items', type: 'field-array' },
                { value: [{ label: 'a' }, { label: 'b' }] }
              )
            }
            Field={Rows}
          />
        </ShowLater>
      </FormProvider>
    );
    await clickShow();
    expect(container.querySelector('[data-testid=rows]')?.textContent).toBe(
      '2'
    );
    expect(getRows()).toEqual([{ label: 'a' }, { label: 'b' }]);
  });
});
