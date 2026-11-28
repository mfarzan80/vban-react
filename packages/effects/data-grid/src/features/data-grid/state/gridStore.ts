import { applyCommand, revertCommand, type Command, type Row } from './commands';

export type FieldErrors = Record<string, Record<string, string>>;

export interface GridState<T extends Row> {
  rows: T[];
  /** Last loaded or saved rows; changes are measured against this. */
  baseline: T[];
  past: Command<T>[];
  future: Command<T>[];
  serverErrors: FieldErrors;
  /** Set after the first submit attempt so untouched invalid fields of new rows are highlighted too. */
  submitAttempted: boolean;
  /** Maximum undo steps kept (features.undoRedo.limit). */
  limit: number;
}

export type GridAction<T extends Row> =
  | { type: 'load'; rows: T[]; limit?: number }
  | { type: 'execute'; command: Command<T> }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'jump'; to: number }
  | { type: 'commit'; rows: T[] }
  | { type: 'serverErrors'; errors: FieldErrors }
  | { type: 'submitAttempted' };

export const HISTORY_LIMIT = 100;

export function createInitialState<T extends Row>(rows: T[] = [], limit = HISTORY_LIMIT): GridState<T> {
  return { rows, baseline: rows, past: [], future: [], serverErrors: {}, submitAttempted: false, limit };
}

function clearServerErrorsFor<T extends Row>(errors: FieldErrors, cmd: Command<T>): FieldErrors {
  if (cmd.kind !== 'update' && cmd.kind !== 'batch') return errors;
  const changes = cmd.kind === 'update' ? cmd.changes : cmd.commands.flatMap((c) => (c.kind === 'update' ? c.changes : []));
  if (!changes.length) return errors;
  let next = errors;
  for (const c of changes) {
    if (next[c.id]?.[c.field]) {
      const { [c.field]: _removed, ...rest } = next[c.id];
      next = { ...next, [c.id]: rest };
    }
  }
  return next;
}

export function gridReducer<T extends Row>(state: GridState<T>, action: GridAction<T>): GridState<T> {
  switch (action.type) {
    case 'load':
      return createInitialState(action.rows, action.limit ?? state.limit);
    case 'execute': {
      const past = [...state.past, action.command];
      return {
        ...state,
        rows: applyCommand(state.rows, action.command),
        past: past.length > state.limit ? past.slice(past.length - state.limit) : past,
        future: [],
        serverErrors: clearServerErrorsFor(state.serverErrors, action.command),
      };
    }
    case 'undo': {
      const cmd = state.past[state.past.length - 1];
      if (!cmd) return state;
      return { ...state, rows: revertCommand(state.rows, cmd), past: state.past.slice(0, -1), future: [cmd, ...state.future] };
    }
    case 'redo': {
      const [cmd, ...rest] = state.future;
      if (!cmd) return state;
      return { ...state, rows: applyCommand(state.rows, cmd), past: [...state.past, cmd], future: rest };
    }
    case 'jump': {
      // `to` is the number of commands that should remain applied.
      let next = state;
      while (next.past.length > action.to) next = gridReducer(next, { type: 'undo' });
      while (next.past.length < action.to && next.future.length) next = gridReducer(next, { type: 'redo' });
      return next;
    }
    case 'commit':
      return createInitialState(action.rows, state.limit);
    case 'serverErrors':
      return { ...state, serverErrors: action.errors };
    case 'submitAttempted':
      return state.submitAttempted ? state : { ...state, submitAttempted: true };
  }
}
