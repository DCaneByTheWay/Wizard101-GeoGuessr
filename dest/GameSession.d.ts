export interface TimerRule {
    enabled: boolean;
    timeLimitSeconds: number | null;
}
export type GameModeId = "endless" | "five-round";
export interface GameMode {
    id: GameModeId;
    name: string;
    roundLimit: number | null;
    timer: TimerRule;
}
export declare const GAME_MODES: Record<GameModeId, GameMode>;
export declare function startSession(modeId: GameModeId): void;
export declare function recordRound(score: number): void;
export declare function tick(): void;
export declare function isSessionComplete(): boolean;
export declare function getSessionSummary(): {
    mode: GameMode | null;
    roundsPlayed: number;
    roundScores: number[];
    totalScore: number;
};
//# sourceMappingURL=GameSession.d.ts.map