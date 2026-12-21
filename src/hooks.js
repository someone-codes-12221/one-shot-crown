const HOOK_NAMES = [
  'onFire',
  'onTick',
  'onBounce',
  'onParry',
  'onYank',
  'onKill',
  'onRoomStart',
  'onRoomClear',
  'onReset',
];

/**
 * Lightweight 6-Hook Combat + 3 Lifecycle Event Bus.
 * Safe iteration allows mutations to be added/removed mid-run without crashes.
 */
export function createHookBus() {
  const listeners = {};
  for (const name of HOOK_NAMES) {
    listeners[name] = [];
  }

  function registerMutationHooks(mutation) {
    if (!mutation || !mutation.hooks) return;
    unregisterMutationHooks(mutation.id);

    for (const [hookName, fn] of Object.entries(mutation.hooks)) {
      if (!listeners[hookName] || typeof fn !== 'function') continue;
      listeners[hookName].push({ id: mutation.id, fn });
    }
  }

  function unregisterMutationHooks(mutationId) {
    for (const name of HOOK_NAMES) {
      listeners[name] = listeners[name].filter((entry) => entry.id !== mutationId);
    }
  }

  function clearAllMutationHooks() {
    for (const name of HOOK_NAMES) {
      listeners[name] = [];
    }
  }

  function emit(hookName, ctx) {
    const list = listeners[hookName];
    if (!list || list.length === 0) return;

    // Snapshot to stay safe if a hook modifies listeners
    const snapshot = list.slice();
    for (let i = 0; i < snapshot.length; i++) {
      try {
        snapshot[i].fn(ctx);
      } catch (err) {
        console.error(`Hook [${hookName}] error in ${snapshot[i].id}:`, err);
      }
    }
  }

  return {
    registerMutationHooks,
    unregisterMutationHooks,
    clearAllMutationHooks,
    emit,
  };
}
