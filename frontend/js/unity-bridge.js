/**
 * Lightweight Unity bridge stubs to be replaced when the real WebGL build is ready.
 * All functions are safe no-ops that log to the console and update local state.
 */

export function createUnityBridge(state, callbacks = {}) {
  const safeUpdate = () => {
    callbacks.onStateChange?.({ ...state });
  };

  const bridge = {
    init(config = {}) {
      state.unityReady = false;
      state.unityConnected = false;
      state.unityConfig = config;
      console.info("[UnityBridge] init called (stub)", config);
      safeUpdate();
    },

    notifyScenarioLoaded(payload = {}) {
      state.unityReady = true;
      state.unityConnected = true;
      state.loading = false;
      Object.assign(state.gameState, payload.gameState || {});
      console.info("[UnityBridge] scenario loaded (stub)", payload);
      callbacks.onUnityStatus?.("Scenario ready (stub)");
      safeUpdate();
    },

    updateState(payload = {}) {
      Object.assign(state, payload);
      console.info("[UnityBridge] state updated (stub)", payload);
      safeUpdate();
    },

    recordAction(payload = {}) {
      const action = payload.action || "action";
      state.actionsTaken = [...(state.actionsTaken || []), action];
      state.lastAction = action;
      console.info("[UnityBridge] recordAction (stub)", payload);
      safeUpdate();
    },

    updateScore(payload = {}) {
      if (payload.score !== undefined) state.scoreSoFar = payload.score;
      if (payload.passed !== undefined) state.passed = payload.passed;
      console.info("[UnityBridge] updateScore (stub)", payload);
      safeUpdate();
    },

    finishAttempt(payload = {}) {
      state.completed = true;
      if (payload.finalScore !== undefined) state.scoreSoFar = payload.finalScore;
      console.info("[UnityBridge] finishAttempt (stub)", payload);
      callbacks.onUnityStatus?.("Attempt finished (stub)");
      safeUpdate();
    },

    resetState() {
      state.actionsTaken = [];
      state.mistakesMade = [];
      state.scoreSoFar = null;
      state.passed = false;
      state.completed = false;
      state.lastAction = null;
      console.info("[UnityBridge] resetState (stub)");
      safeUpdate();
    },

    sendMessageToUnity(gameObject, methodName, value) {
      console.info("[UnityBridge] sendMessageToUnity (stub)", { gameObject, methodName, value });
      callbacks.onUnityStatus?.("Message queued (stub)");
    },

    sendHintToUnity(text) {
      console.info("[UnityBridge] sendHintToUnity (stub)", text);
      callbacks.onUnityStatus?.("Guidance sent to Unity (stub)");
    },

    notifySupportOpened() {
      console.info("[UnityBridge] Instructor support opened (stub)");
    },
  };

  window.VitaCoreUnityBridge = bridge;
  return bridge;
}
