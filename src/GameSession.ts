export interface TimerRule {
    enabled: boolean;
    // timeLimitSeconds = limit of seconds per round
    // timeLimitSeconds set to null = stopwatch behavior
    timeLimitSeconds: number | null;
}

export type GameModeId = "endless" | "five-round";

export interface GameMode {
    id: GameModeId;
    name: string;
    roundLimit: number | null;
    timer: TimerRule;
}

export const GAME_MODES: Record<GameModeId, GameMode> = {
    "endless": {
        id: "endless",
        name: "Endless",
        roundLimit: null,
        timer: {enabled: false, timeLimitSeconds: null}
    },
    "five-round": {
        id: "five-round",
        name: "5 Rounds",
        roundLimit: 5,
        timer: {enabled: false, timeLimitSeconds: null}
    }
};

let currentMode: GameMode | null = null;
let roundsPlayed = 0;
let roundScores: number[] = [];
let totalScore = 0;
let elapsedSeconds = 0;
let remainingSeconds: number | null = null;

export function startSession(modeId: GameModeId): void {
    currentMode = GAME_MODES[modeId];
    roundsPlayed = 0;
    totalScore = 0;
    roundScores = [];
    elapsedSeconds = 0;
    remainingSeconds = currentMode.timer.timeLimitSeconds;
}

export function recordRound(score: number): void {
    roundsPlayed++;
    totalScore += score;
    roundScores.push(score);
    console.log(roundScores);
    console.log(roundsPlayed);
}

export function tick(): void {
    // inc seconds played
    elapsedSeconds++;

    // return early if no time limit
    if (remainingSeconds === null) return;

    // dec current time limit if above 0
    if (remainingSeconds > 0) {
        remainingSeconds--;
    }
}

export function isSessionComplete(): boolean {
    if (!currentMode) return false;

    // check if round limit reached
    const reachedRoundLimit = 
        currentMode.roundLimit !== null && roundsPlayed >= currentMode.roundLimit

    // check if time limit reached
    const reachedTimeLimit =
        currentMode.timer.enabled === true && remainingSeconds === 0

    // return true if either limit is reached
    return reachedRoundLimit || reachedTimeLimit
}

export function getSessionSummary() {
    return {
        mode: currentMode,
        roundsPlayed,
        roundScores,
        totalScore
    };
}