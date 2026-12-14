export const GAME_MODES = {
    "endless": {
        id: "endless",
        name: "Endless",
        roundLimit: null,
        timer: { enabled: false, timeLimitSeconds: null }
    },
    "five-round": {
        id: "five-round",
        name: "5 Rounds",
        roundLimit: 5,
        timer: { enabled: false, timeLimitSeconds: null }
    }
};
let currentMode = null;
let roundsPlayed = 0;
let roundScores = [];
let totalScore = 0;
let elapsedSeconds = 0;
let remainingSeconds = null;
export function startSession(modeId) {
    currentMode = GAME_MODES[modeId];
    roundsPlayed = 0;
    totalScore = 0;
    roundScores = [];
    elapsedSeconds = 0;
    remainingSeconds = currentMode.timer.timeLimitSeconds;
}
export function recordRound(score) {
    roundsPlayed++;
    totalScore += score;
    roundScores.push(score);
    console.log(roundScores);
    console.log(roundsPlayed);
}
export function tick() {
    // inc seconds played
    elapsedSeconds++;
    // return early if no time limit
    if (remainingSeconds === null)
        return;
    // dec current time limit if above 0
    if (remainingSeconds > 0) {
        remainingSeconds--;
    }
}
export function isSessionComplete() {
    if (!currentMode)
        return false;
    // check if round limit reached
    const reachedRoundLimit = currentMode.roundLimit !== null && roundsPlayed >= currentMode.roundLimit;
    // check if time limit reached
    const reachedTimeLimit = currentMode.timer.enabled === true && remainingSeconds === 0;
    // return true if either limit is reached
    return reachedRoundLimit || reachedTimeLimit;
}
export function getSessionSummary() {
    return {
        mode: currentMode,
        roundsPlayed,
        roundScores,
        totalScore
    };
}
//# sourceMappingURL=GameSession.js.map