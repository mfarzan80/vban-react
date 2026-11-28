import { describe, expect, it } from 'vitest';
import { normalizeDigits, parseNumber } from '../../../utils/format';
import { applyCommand, createRemoveCommand, revertCommand, type Command } from './commands';
import { computeChanges } from './diff';
import { createInitialState, gridReducer, type GridState } from './gridStore';
import { validateRow } from './validation';

type R = { id: string; name: string; price: number | null; tags: string[] };
const rows: R[] = ['a', 'b', 'c', 'd', 'e'].map((id, i) => ({ id, name: id.toUpperCase(), price: (i + 1) * 10, tags: [] }));
const ids = (s: GridState<R>) => s.rows.map((r) => r.id).join('');

const exec = (s: GridState<R>, command: Command<R>) => gridReducer(s, { type: 'execute', command });

describe('commands', () => {
  it('update applies and reverts, including repeated edits of one cell', () => {
    const cmd: Command<R> = {
      kind: 'update',
      label: '',
      changes: [
        { id: 'b', field: 'price', from: 20, to: 25 },
        { id: 'b', field: 'price', from: 25, to: 30 },
      ],
    };
    const next = applyCommand(rows, cmd);
    expect(next[1].price).toBe(30);
    expect(revertCommand(next, cmd)[1].price).toBe(20);
  });

  it('remove of scattered rows restores original positions', () => {
    const cmd = createRemoveCommand(rows, ['a', 'c', 'e'], '');
    const next = applyCommand(rows, cmd);
    expect(next.map((r) => r.id).join('')).toBe('bd');
    expect(revertCommand(next, cmd).map((r) => r.id).join('')).toBe('abcde');
  });

  it('add inserts at index and revert removes', () => {
    const cmd: Command<R> = { kind: 'add', label: '', index: 2, rows: [{ id: 'x', name: '', price: null, tags: [] }] };
    const next = applyCommand(rows, cmd);
    expect(next.map((r) => r.id).join('')).toBe('abxcde');
    expect(revertCommand(next, cmd).map((r) => r.id).join('')).toBe('abcde');
  });
});

describe('history', () => {
  it('combined edit → add → reorder → remove, then undo/redo round-trips', () => {
    let s = createInitialState(rows);
    s = exec(s, { kind: 'update', label: 'edit', changes: [{ id: 'a', field: 'name', from: 'A', to: 'Alpha' }] });
    s = exec(s, { kind: 'add', label: 'add', index: 1, rows: [{ id: 'n', name: 'New', price: 5, tags: [] }] });
    s = exec(s, { kind: 'reorder', label: 'move', from: s.rows.map((r) => r.id), to: ['n', 'a', 'b', 'c', 'd', 'e'].reverse() });
    s = exec(s, createRemoveCommand(s.rows, ['c'], 'remove'));
    expect(ids(s)).toBe('edban');

    const changes = computeChanges(s.baseline, s.rows);
    expect(changes.added.map((r) => r.id)).toEqual(['n']);
    expect(changes.removed.map((r) => r.id)).toEqual(['c']);
    expect(changes.updated.map((u) => u.id)).toEqual(['a']);
    expect(changes.moved.length).toBe(3); // e,d,b,a reversed: keep one, three moved

    for (let i = 0; i < 4; i++) s = gridReducer(s, { type: 'undo' });
    expect(ids(s)).toBe('abcde');
    expect(s.rows[0].name).toBe('A');
    expect(computeChanges(s.baseline, s.rows).total).toBe(0);

    s = gridReducer(s, { type: 'redo' });
    s = gridReducer(s, { type: 'redo' });
    expect(ids(s)).toBe('anbcde');
    expect(s.rows[0].name).toBe('Alpha');
    expect(s.future.length).toBe(2);

    s = gridReducer(s, { type: 'jump', to: 4 });
    expect(ids(s)).toBe('edban');
    s = gridReducer(s, { type: 'jump', to: 0 });
    expect(ids(s)).toBe('abcde');
  });

  it('a new command clears the redo stack', () => {
    let s = createInitialState(rows);
    s = exec(s, { kind: 'update', label: '', changes: [{ id: 'a', field: 'price', from: 10, to: 11 }] });
    s = gridReducer(s, { type: 'undo' });
    expect(s.future.length).toBe(1);
    s = exec(s, { kind: 'update', label: '', changes: [{ id: 'b', field: 'price', from: 20, to: 21 }] });
    expect(s.future.length).toBe(0);
  });

  it('editing a cell clears its server error', () => {
    let s = gridReducer(createInitialState(rows), { type: 'serverErrors', errors: { a: { name: 'dup', price: 'bad' } } });
    s = exec(s, { kind: 'update', label: '', changes: [{ id: 'a', field: 'name', from: 'A', to: 'B' }] });
    expect(s.serverErrors.a).toEqual({ price: 'bad' });
  });
});

describe('diff', () => {
  it('moving a single row reports exactly one moved row', () => {
    const moved = ['b', 'c', 'd', 'a', 'e'].map((id) => rows.find((r) => r.id === id)!);
    expect(computeChanges(rows, moved).moved).toEqual(['a']);
  });
  it('array fields compare by value', () => {
    const next = rows.map((r) => (r.id === 'a' ? { ...r, tags: [] } : r));
    expect(computeChanges(rows, next).total).toBe(0);
  });
});

describe('validation and digits', () => {
  it('normalizes Persian and Arabic digits', () => {
    expect(normalizeDigits('۱۲٬۵۰۰')).toBe('12500');
    expect(parseNumber('٣٤٥ تومان')).toBe(345);
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
  });
  it('validates required, min and custom rules', () => {
    const errs = validateRow({ id: 'x', name: '', price: -1, tags: [] } as R, {
      name: [{ required: true }],
      price: [{ min: 0 }],
    });
    expect(Object.keys(errs).sort()).toEqual(['name', 'price']);
  });
});
