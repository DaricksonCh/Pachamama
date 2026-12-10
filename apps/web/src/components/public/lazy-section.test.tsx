import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LazySection } from './lazy-section';

type Callback = (entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[]) => void;
let instances: { cb: Callback; options?: IntersectionObserverInit; disconnect: () => void }[] = [];

class MockObserver {
  disconnect = vi.fn();
  observe = vi.fn();
  unobserve = vi.fn();
  constructor(
    public cb: Callback,
    public options?: IntersectionObserverInit,
  ) {
    instances.push(this);
  }
}

function intersect(isIntersecting: boolean) {
  act(() => instances[0]!.cb([{ isIntersecting }]));
}

describe('LazySection', () => {
  beforeEach(() => {
    instances = [];
    vi.stubGlobal('IntersectionObserver', MockObserver);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    window.location.hash = '';
  });

  it('shows the fallback and does not mount children until it is near the viewport', () => {
    render(
      <LazySection fallback={<p>cargando</p>} minHeight="20rem">
        <p>contenido</p>
      </LazySection>,
    );
    expect(screen.getByText('cargando')).toBeInTheDocument();
    expect(screen.queryByText('contenido')).not.toBeInTheDocument();
  });

  it('reserves the height of the placeholder', () => {
    const { container } = render(
      <LazySection minHeight="20rem">
        <p>contenido</p>
      </LazySection>,
    );
    expect((container.firstElementChild as HTMLElement).style.minHeight).toBe('20rem');
  });

  it('uses 400px as default rootMargin and accepts another one', () => {
    render(<LazySection>x</LazySection>);
    render(<LazySection rootMargin="100px 0px">x</LazySection>);
    expect(instances[0]!.options?.rootMargin).toBe('400px 0px');
    expect(instances[1]!.options?.rootMargin).toBe('100px 0px');
  });

  it('ignores non-intersecting entries', () => {
    render(
      <LazySection>
        <p>contenido</p>
      </LazySection>,
    );
    intersect(false);
    expect(screen.queryByText('contenido')).not.toBeInTheDocument();
  });

  it('mounts the children once visible, drops the fallback and disconnects', () => {
    render(
      <LazySection fallback={<p>cargando</p>}>
        <p>contenido</p>
      </LazySection>,
    );
    intersect(true);
    expect(screen.getByText('contenido')).toBeInTheDocument();
    expect(screen.queryByText('cargando')).not.toBeInTheDocument();
    expect(instances[0]!.disconnect).toHaveBeenCalled();
  });

  it('never unmounts the children afterwards', () => {
    const { rerender } = render(
      <LazySection>
        <p>contenido</p>
      </LazySection>,
    );
    intersect(true);
    rerender(
      <LazySection>
        <p>contenido</p>
      </LazySection>,
    );
    expect(screen.getByText('contenido')).toBeInTheDocument();
    expect(instances).toHaveLength(1);
  });

  it('keeps id and className on the placeholder and on the mounted block', () => {
    const { container } = render(
      <LazySection id="reservar" className="bloque">
        <p>contenido</p>
      </LazySection>,
    );
    expect(container.querySelector('#reservar.bloque')).not.toBeNull();
    intersect(true);
    expect(container.querySelector('#reservar.bloque')).toContainElement(
      screen.getByText('contenido'),
    );
  });

  it('mounts at once when the URL hash points to its id', () => {
    window.location.hash = '#reservar';
    render(
      <LazySection id="reservar">
        <p>contenido</p>
      </LazySection>,
    );
    expect(screen.getByText('contenido')).toBeInTheDocument();
  });

  it('does not mount for a hash that points elsewhere', () => {
    window.location.hash = '#otro';
    render(
      <LazySection id="reservar">
        <p>contenido</p>
      </LazySection>,
    );
    expect(screen.queryByText('contenido')).not.toBeInTheDocument();
  });

  it('disconnects the observer on unmount', () => {
    const { unmount } = render(<LazySection>x</LazySection>);
    unmount();
    expect(instances[0]!.disconnect).toHaveBeenCalled();
  });

  it('mounts at once without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(
      <LazySection fallback={<p>cargando</p>}>
        <p>contenido</p>
      </LazySection>,
    );
    expect(screen.getByText('contenido')).toBeInTheDocument();
    expect(screen.queryByText('cargando')).not.toBeInTheDocument();
  });
});
