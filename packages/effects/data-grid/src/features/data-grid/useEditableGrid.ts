import { useCallback, useMemo, useReducer, useRef } from 'react';
import { valuesEqual } from '../../utils/format';
import { createRemoveCommand, type CellChange, type Command, type Row } from './state/commands';
import { computeChanges, type ChangeSet } from './state/diff';
import { createInitialState, gridReducer, type FieldErrors, type GridState } from './state/gridStore';
import { validateRow, type Schema } from './state/validation';

export interface EditableGridOptions<T extends Row> {
  schema: Schema<T>;
  createRow: () => T;
}

export interface EditableGrid<T extends Row> {
  state: GridState<T>;
  changes: ChangeSet<T>;
  baselineMap: Map<string, T>;
  /** Errors shown in cells (untouched fields of brand-new rows stay quiet until the first submit attempt). */
  visibleErrors: FieldErrors;
  /** Every blocking error, used to gate submit. */
  blockingErrors: FieldErrors;
  errorCount: number;
  canUndo: boolean;
  canRedo: boolean;
  load: (rows: T[], limit?: number) => void;
  commit: (rows: T[]) => void;
  execute: (command: Command<T>) => void;
  updateCells: (changes: CellChange[], label: string) => void;
  addRows: (rows: T[], index: number, label: string) => void;
  removeRows: (ids: string[], label: string) => Command<T> | undefined;
  reorder: (toIds: string[], label: string) => void;
  discardAll: () => void;
  undo: () => Command<T> | undefined;
  redo: () => Command<T> | undefined;
  jump: (to: number) => void;
  setServerErrors: (errors: FieldErrors) => void;
  markSubmitAttempted: () => void;
  getRows: () => T[];
  /** The most recent command still on the undo stack. */
  lastCommand: () => Command<T> | undefined;
}

function countErrors(errors: FieldErrors) {
  return Object.values(errors).reduce((n, e) => n + Object.keys(e).length, 0);
}

export function useEditableGrid<T extends Row>({ schema, createRow }: EditableGridOptions<T>): EditableGrid<T> {
  const [state, dispatch] = useReducer(gridReducer<T>, undefined, () => createInitialState<T>());
  const stateRef = useRef(state);
  stateRef.current = state;

  const changes = useMemo(() => computeChanges(state.baseline, state.rows), [state.baseline, state.rows]);
  const baselineMap = useMemo(() => new Map(state.baseline.map((r) => [r.id, r])), [state.baseline]);
  const blank = useMemo(() => createRow(), [createRow]);

  const { visibleErrors, blockingErrors } = useMemo(() => {
    const visible: FieldErrors = {};
    const blocking: FieldErrors = {};
    const liveIds = new Set(state.rows.map((r) => r.id));
    for (const row of changes.added) {
      const errs = validateRow(row, schema);
      if (!Object.keys(errs).length) continue;
      blocking[row.id] = errs;
      const shown = Object.fromEntries(
        Object.entries(errs).filter(
          ([f]) => state.submitAttempted || !valuesEqual((row as Record<string, unknown>)[f], (blank as Record<string, unknown>)[f]),
        ),
      );
      if (Object.keys(shown).length) visible[row.id] = shown;
    }
    for (const u of changes.updated) {
      const errs = validateRow(u.after, schema);
      if (Object.keys(errs).length) {
        blocking[u.id] = errs;
        visible[u.id] = errs;
      }
    }
    for (const [id, errs] of Object.entries(state.serverErrors)) {
      if (!liveIds.has(id) || !Object.keys(errs).length) continue;
      blocking[id] = { ...blocking[id], ...errs };
      visible[id] = { ...visible[id], ...errs };
    }
    return { visibleErrors: visible, blockingErrors: blocking };
  }, [changes, schema, blank, state.submitAttempted, state.serverErrors, state.rows]);

  const execute = useCallback((command: Command<T>) => dispatch({ type: 'execute', command }), []);

  const updateCells = useCallback(
    (cellChanges: CellChange[], label: string) => {
      const real = cellChanges.filter((c) => !valuesEqual(c.from, c.to));
      if (real.length) execute({ kind: 'update', changes: real, label });
    },
    [execute],
  );

  const addRows = useCallback((rows: T[], index: number, label: string) => execute({ kind: 'add', rows, index, label }), [execute]);

  const removeRows = useCallback(
    (ids: string[], label: string) => {
      if (!ids.length) return undefined;
      const cmd = createRemoveCommand(stateRef.current.rows, ids, label);
      execute(cmd);
      return cmd;
    },
    [execute],
  );

  const reorder = useCallback(
    (toIds: string[], label: string) => {
      const from = stateRef.current.rows.map((r) => r.id);
      if (from.length === toIds.length && from.every((id, i) => id === toIds[i])) return;
      execute({ kind: 'reorder', from, to: toIds, label });
    },
    [execute],
  );

  const discardAll = useCallback(() => {
    const s = stateRef.current;
    if (s.rows === s.baseline) return;
    execute({ kind: 'snapshot', before: s.rows, after: s.baseline, label: 'لغو همه‌ی تغییرات' });
  }, [execute]);

  const undo = useCallback(() => {
    const cmd = stateRef.current.past[stateRef.current.past.length - 1];
    dispatch({ type: 'undo' });
    return cmd;
  }, []);

  const redo = useCallback(() => {
    const cmd = stateRef.current.future[0];
    dispatch({ type: 'redo' });
    return cmd;
  }, []);

  return {
    state,
    changes,
    baselineMap,
    visibleErrors,
    blockingErrors,
    errorCount: countErrors(blockingErrors),
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    load: useCallback((rows: T[], limit?: number) => dispatch({ type: 'load', rows, limit }), []),
    commit: useCallback((rows: T[]) => dispatch({ type: 'commit', rows }), []),
    execute,
    updateCells,
    addRows,
    removeRows,
    reorder,
    discardAll,
    undo,
    redo,
    jump: useCallback((to: number) => dispatch({ type: 'jump', to }), []),
    setServerErrors: useCallback((errors: FieldErrors) => dispatch({ type: 'serverErrors', errors }), []),
    markSubmitAttempted: useCallback(() => dispatch({ type: 'submitAttempted' }), []),
    getRows: useCallback(() => stateRef.current.rows, []),
    lastCommand: useCallback(() => stateRef.current.past[stateRef.current.past.length - 1], []),
  };
}
