import { getLevelKey, getTransform, resetToSpiral } from "./ZoomController.js";
import { Difficulty, guessImages, GuessImage, difficultyToString, difficultyToValue } from "./ImageData.js";
import { World, Area, worlds, ArcID, arcs } from "./WorldData.js";
import { currentMarkSrc, setMarkSkinButtonSrc, setMarkSrc } from "./Settings.js";
import { isSessionComplete, recordRound, startSession, getSessionSummary, type GameModeId } from "./GameSession.js";

const markerSize = 30;
const answerMarkerSize = markerSize*2;
const imageElement = document.getElementById("guess-image") as HTMLImageElement;
const imageWrapper = imageElement?.parentElement;
// disable drag on spiral and children
imageElement!.ondragstart = () => false;

const container = document.getElementById("Spiral");
container!.addEventListener("click", placeMarker);

let pointerDownPos: {x: number, y: number} | null = null
const DRAG_THRESHOLD = 5; // pixels of drag

container!.addEventListener("pointerdown", (e) => {
    pointerDownPos = {x: e.clientX, y: e.clientY};
});

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    submitGuess();
    e.preventDefault(); 
  }
});

const ANSWER_MARKER_SRC = "./Images/Markers/(Icon)_Quests.png";
export const GOOFY_MARKER_SRC = "./Images/Markers/(Icon)_Shadow_Trickster.png";
let lastNonGoofyMarkerSrc = currentMarkSrc;

let currentMarker: {key: string, xPercent: number, yPercent: number} | null = null;
let currentAnswerMarker: {key: string, xPercent: number, yPercent: number} | null = null;
let hasSubmittedGuess = false;
export let showingFinalResults = false;

export let enabledWorlds = new Set(
    arcs.flatMap(arc => arc.worlds)
);

const roundFinalizationDiv = document.querySelector<HTMLDivElement>(".round-finalization");
const submitAnswerButton = document.getElementById("submit-guess-button");
const scoreDisplay = document.getElementById("score-display");
const scoreBreakdown = document.getElementById("score-breakdown");
export const nextRoundButton = document.getElementById("next-round-button");
const imgDifficulty = document.getElementById("img-difficulty");
const difficultyBarFill = document.querySelector<HTMLDivElement>(".difficulty-bar-fill");

const roundScoreElements = document.querySelectorAll<HTMLElement>(".round-score-value");
const totalScoreElement = document.querySelector<HTMLElement>(".total-score-value");

let currentGuessImage: GuessImage | null = null;

// max score for a perfect guess
const MAX_SCORE = 5000;

// weights of each of the components of a guess (out of 1)
const WORLD_VALUE_WEIGHT = 0.1;
const AREA_VALUE_WEIGHT = 0.15;

// score values 
const WORLD_SCORE = MAX_SCORE * WORLD_VALUE_WEIGHT;
const AREA_SCORE = MAX_SCORE * AREA_VALUE_WEIGHT;
const MAXIMUM_DISTANCE_SCORE = MAX_SCORE - (WORLD_SCORE + AREA_SCORE);

export function setBackgroundImage(src: string): void {
    if (imageElement) {
        imageWrapper?.classList.add("spinner-container");
        imageWrapper?.classList.remove("loaded");
        imageElement.onload = () => {
            imageWrapper?.classList.add("loaded");
        }
        imageElement.src = src;
    }
}

export function startRound(): void {
    hasSubmittedGuess = false;
    roundFinalizationDiv!.style.visibility = "hidden";
    clearMarkers();

    // reset submit answer button
    submitAnswerButton!.textContent = "Place your Mark!";
    submitAnswerButton!.style.backgroundColor = 'rgb(152, 151, 154)';

    // set map to spiral level
    resetToSpiral(container!, worlds);

    // get new round image
    const imgSrc = getRandomImagePath();
    setBackgroundImage(imgSrc);
    
    // get and display difficulty in text
    const currentDifficulty = difficultyToString(currentGuessImage!.difficulty)
    imgDifficulty!.textContent = `Difficulty: ${currentDifficulty}`;
    // i use the line below to help in the guess image creation process
    //imgDifficulty!.textContent = `FILE_NAME: ${currentGuessImage?.imgSrc.replace('Images/GuessImages/','')}`;

    // get and display difficulty in meter
    const currentDifficultyValue = difficultyToValue(currentGuessImage!.difficulty) * 100
    difficultyBarFill!.style.width = `${currentDifficultyValue}%`

    // change css class if goofy
    difficultyBarFill!.className = "difficulty-bar-fill"; // reset to base class
    if (currentGuessImage!.difficulty === Difficulty.GOOFY) {
        difficultyBarFill!.classList.add("goofy");
    }
}

export function startGame(modeId: GameModeId): void {
    showingFinalResults = false;
    startSession(modeId);
    updateScoreTracker();

    scoreBreakdown!.style.display = "";
    nextRoundButton!.textContent = "Next";

    startRound();
}

/** Submits location of current marker */
export function submitGuess(): void {
    // return early if no marker placed yet
    if (!currentMarker) return
    // return early if guess has been submitted
    if (hasSubmittedGuess) return

    hasSubmittedGuess = true;
    const answerMark = currentGuessImage?.solutionMarker!;
    const score = getCalculatedScore(currentMarker, answerMark);

    // record round and update visually
    console.log('fat balls')
    recordRound(score);
    updateScoreTracker();

    if (isSessionComplete()) {
        nextRoundButton!.textContent = "Get Results";
    }
    else {
        nextRoundButton!.textContent = "Next";
    }
    
    scoreDisplay!.textContent = `You Scored ${score.toFixed(0)}/${MAX_SCORE}`
    scoreBreakdown!.style.display = "";
    roundFinalizationDiv!.style.visibility = "visible";

    // place answer mark on map
    placeAnswerMarker();
    // store answer mark again, in case we are on an incorrect map
    currentAnswerMarker = answerMark;
    // TODO: draw visual line connecting guess marker and answer marker

    //scoreDisplay!.textContent = `You Scored ${score.toFixed(0).toString()}/${MAX_SCORE}!`;
    
    const [, , guessArea] = currentMarker.key.split(":");
    const [, answerWorld, answerArea] = answerMark.key.split(":");

    if (guessArea == answerArea) {
        const distance = getMarkDistance(currentMarker, currentAnswerMarker).toFixed(1)
        scoreBreakdown!.textContent = `${formatWorldName(answerWorld!)}: ${answerArea} (${distance} units away!)`;
    }
    else {
        scoreBreakdown!.textContent = `${formatWorldName(answerWorld!)}: ${answerArea}`;
    }
}

export function isShowingFinalResults(): boolean {
    return showingFinalResults;
}

export function handleNextRound(): void {
    if (isSessionComplete()) {
        if (!showingFinalResults) {
            showingFinalResults = true;
            scoreBreakdown!.style.display = "none";

            const { totalScore } = getSessionSummary();
            scoreDisplay!.textContent = `Total Score: ${totalScore.toFixed(0)}/25000!`
    
            nextRoundButton!.textContent = "Play Again!";
        }
        else {
            startGame("five-round");
        }
        return;
    }
    startRound();
}

function updateScoreTracker(): void {
    const summary = getSessionSummary();

    roundScoreElements.forEach((element, index) => {
        const score = summary.roundScores[index];
        element.textContent = score === undefined ? "-" : score.toFixed(0);
    });

    if (totalScoreElement) {
        totalScoreElement.textContent = summary.totalScore.toFixed(0);
    }
}

/** Takes two marks and returns distance */
function getMarkDistance(
    mark1: {key: string, xPercent: number, yPercent: number}, 
    mark2: {key: string, xPercent: number, yPercent: number}
): number {
    
    const dx = mark1.xPercent - mark2.xPercent;
    const dy = mark1.yPercent - mark2.yPercent;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance
}

/** Takes mark and returns area it is hovering (if mark is in world level) */
function getHoveredArea(mark: {key: string, xPercent: number, yPercent: number}): Area | null {

    // if mark is in spiral level
    if (mark.key === "spiral") {
        // implemented in getHoveredWorld
    }
    // if mark is in world level
    else if (mark.key.includes("world")) {
        const worldClass = mark.key.replace("world:", ""); // world:wizard-city
    
        // get world
        const world = worlds.find(w => w.class === worldClass);
    
        // return early if there is no world of that class
        if (!world) return null;
    
        // iterate through areas
        for (const area of world.areas) {
            // get area info
            const areaLeft = parseFloat(area.left);
            const areaTop = parseFloat(area.top);
            const areaWidth = parseFloat(area.width);
            const areaHeight = parseFloat(area.height);
    
            // return area if mark pos is within area region
            if (
                mark.xPercent >= areaLeft && mark.xPercent <= areaLeft + areaWidth &&
                mark.yPercent >= areaTop && mark.yPercent <= areaTop + areaHeight
            ) {
                return area
            }
        }
        
    }
    // if mark is in area level
    else if (mark.key.includes("area")) {
        // not implemented, not needed (i think)
    }

    // return null if mark is in no area
    return null;
}

function getHoveredWorld(mark: {key: string, xPercent: number, yPercent: number}): World | null {
    
    // return null if we are not on spiral level
    if (mark.key !== "spiral") return null;
    
    const rect = container!.getBoundingClientRect();
    const { scale, tx, ty } = getTransform();

    // convert stored mark coords to content px
    const contentX = (mark.xPercent / 100) * rect.width;
    const contentY = (mark.yPercent / 100) * rect.height;

    // convert content px to viewport px
    const screenX = rect.left + tx + contentX * scale;
    const screenY = rect.top + ty + contentY * scale;

    // find topmost world icon at that point (i tried really hard for worlds to not stack)
    const hit = document
        .elementsFromPoint(screenX, screenY)
        .find((el) => (el as HTMLElement)
        .classList?.contains("world-icon")) as HTMLElement | undefined;


    // get world class
    const worldClass = hit?.dataset.world;

    // return if there is no world class (no target)
    if (!worldClass) return null;

    // return world
    const world = worlds.find((w) => w.class === worldClass) ?? null
    return world;
}

/** Takes distance and returns score calculation with constant values */
function getDistanceScoreCalculation(distance: number): number {
    // derived from actual geoguessr score calculation
    // TODO: tweak this to make it better
    
    // perfect score if within 0.5%
    if (distance <= 0.5) return MAX_SCORE;

    // else calculate score
    return WORLD_SCORE + AREA_SCORE + MAXIMUM_DISTANCE_SCORE * Math.E ** (-6.7 * distance/currentGuessImage?.mapSize!)
}

/** Takes guessMark and answerMark, and returns score for the round */
export function getCalculatedScore(
    guessMark: {key: string, xPercent: number, yPercent: number},
    answerMark: {key: string, xPercent: number, yPercent: number}
): number {

    /*
    // TODO: decide if there is a better distribution
    Scoring System:
    (out of 100%)
    Correct World:    <= 10%
    Correct Area:     <= 15%
    Correct Distance: >= 75% 


    Guess at spiral level:
    (World only guess)
    MAX score: 10% score

    Guess at world level:
    (World and Area only guess)
    Marker is calculated at 50% distance away from answer marker
    MAX score: 10% + 15% + (50% distance value)% = ?% score

    Guess at area level:
    (World, Area, and distance guess)
    MAX score: 10% + 15% + 75% = 100% score
    */
    
    let score = 0;

    // if guess marker is at spiral level
    if (guessMark.key === "spiral") {

        // get world class under guess mark and answer world class
        const hoveredWorldClass = getHoveredWorld(guessMark)?.class;
        const [, answerWorldClass, ] = answerMark.key.split(":");

        // if the the hovered world class matches the answer world class
        if (hoveredWorldClass === answerWorldClass) {
            // increase score by correct world score
            score += WORLD_SCORE;
        }
    }

    // if guess marker is at world level
    else if (guessMark.key.includes("world")) {

        // get world from guess mark
        const guessedWorld = guessMark.key.replace("world:", ""); // world:wizard-city
        
        // if guessed world in answer mark key
        // EX: 'marleybone' in 'area:marleybone:Royal Museum'
        if (answerMark.key.includes(guessedWorld)) {
            // add world score if world is correct
            score += WORLD_SCORE;
        }

        // add area score if area hotspot hovered is correct
        const hoveredArea = getHoveredArea(guessMark);

        // if there is an area hovered
        if (hoveredArea) {
            // if hovered area is in answer mark key
            if (answerMark.key.includes(hoveredArea.name)) {

                // add score from 50% distance
                const distance = 50;
                score += getDistanceScoreCalculation(distance);
            }
        }
    }

    // if guess marker is at area level
    else if (guessMark.key.includes("area")) {
        
        const [, guessWorld, guessArea] = guessMark.key.split(":");
        const [, answerWorld, answerArea] = answerMark.key.split(":");


        // if world incorrect
        if (guessWorld !== answerWorld) {
            score = 0;
        }
        // if world correct and area incorrect
        else if (guessArea !== answerArea) {
            score = WORLD_SCORE;
        }
        // if world correct and area correct
        else if (guessArea === answerArea) {
            const distance = getMarkDistance(guessMark, answerMark);
            score = getDistanceScoreCalculation(distance);
        }
        
        const distance = getMarkDistance(guessMark, answerMark);
    }
    
    return score;
}

export function getRandomImagePath(): string {
    //const worldName = "Dragonspyre";
    //const imageList = Object.values(guessImages).flat().filter(img => !img.imgSrc.includes('Dragonspyre'));
    //const imageList = Object.values(guessImages).flat();
    const imageList = Object.entries(guessImages)
    .filter(([worldClass]) => enabledWorlds.has(worldClass))
    .flatMap(([, images]) => images)
    .filter(image => image.difficulty !== Difficulty.GOOFY);

    const randomGuessImage = imageList[Math.floor(Math.random() * imageList.length)]!;
    const imgSrc = randomGuessImage.imgSrc!;
    currentGuessImage = randomGuessImage;
    
    // set icon to goofy src on goofy guess
    if (currentGuessImage.difficulty === Difficulty.GOOFY) {
        setMarkSrc(GOOFY_MARKER_SRC);
        setMarkSkinButtonSrc(GOOFY_MARKER_SRC);
    }
    else if (currentMarkSrc === GOOFY_MARKER_SRC) {
        setMarkSrc(lastNonGoofyMarkerSrc);
        setMarkSkinButtonSrc(lastNonGoofyMarkerSrc);
    }

    return imgSrc;

}

export function setLastNonGoofyMarkerSrc(markSrc: string): void {
    if (markSrc !== GOOFY_MARKER_SRC) {
        lastNonGoofyMarkerSrc = markSrc;
    }
}

/** Places new mark or replaces existing mark */
export function placeMarker(e: PointerEvent): void {
    
    // return early if guess has already been submitted
    if (hasSubmittedGuess) return;

    // return early if dragging map
    if (pointerDownPos) {
        const dx = e.clientX - pointerDownPos.x;
        const dy = e.clientY - pointerDownPos.y;

        if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
            return;
        }
    }

    // return early if map is not rendered yet
    const spiralContent = document.getElementById("spiral-content");
    if (!spiralContent) return;


    const markerElement = spiralContent.querySelector(".marker");

    const rect = container!.getBoundingClientRect();
    const {scale, tx, ty} = getTransform();

    // convert screen coords to content coords then to percenteges
    const contentX = (e.clientX - rect.left - tx) / scale;
    const contentY = (e.clientY - rect.top - ty) / scale;
    const xPercent = (contentX / rect.width) * 100;
    const yPercent = (contentY / rect.height) * 100;

    if (markerElement) {
        (markerElement as HTMLElement).style.left = xPercent + "%";
        (markerElement as HTMLElement).style.top = yPercent + "%";
    }
    else {
        const marker = document.createElement("img");
    
        marker.style.pointerEvents = "none";
        marker.src = currentMarkSrc;
        marker.classList.add("marker")
        marker.style.position = "absolute";
        marker.style.width = markerSize + "px";
        marker.style.height = markerSize + "px";
        // center on click, counter-scale to stay fixed size
        marker.style.transform = `translate(-50%, -50%) scale(${1 / scale})`;

        marker.style.left = xPercent + "%";
        marker.style.top = yPercent + "%";
    
        spiralContent!.appendChild(marker);

        
        // update submit button text
        submitAnswerButton!.textContent = "Submit your Guess!";
        submitAnswerButton!.style.backgroundColor = 'rgb(30, 2, 90)';
        
    }
    // update current mark
    currentMarker = {key: getLevelKey(), xPercent, yPercent};
    console.log(`x:${xPercent.toFixed(1)}\ny:${yPercent.toFixed(1)}`);
}

function placeAnswerMarker(): void {
    // return early if map is not rendered yet
    const spiralContent = document.getElementById("spiral-content");
    if (!spiralContent || !currentGuessImage) return;

    const answerMark = currentGuessImage.solutionMarker;

    if (answerMark.key !== getLevelKey()) return;

    const answerMarker = document.createElement("img");
    answerMarker.style.pointerEvents = "none";
    answerMarker.src = ANSWER_MARKER_SRC;
    answerMarker.classList.add("answer-marker")
    answerMarker.style.position = "absolute";
    answerMarker.style.width = answerMarkerSize + "px";
    answerMarker.style.height = answerMarkerSize + "px";
    
    const {scale} = getTransform();
    answerMarker.style.transform = `translate(-50%, -50%) scale(${1 / scale})`;

    answerMarker.style.left = answerMark.xPercent + "%";
    answerMarker.style.top = answerMark.yPercent + "%";
   
    spiralContent!.appendChild(answerMarker);

    // rerender so guess mark appears on top of answer mark
    rerenderMarkers();
}

/** Preserves mark through level changes (spiral/world/area) */
export function saveMarker(): void {
    const spiralContent = document.getElementById("spiral-content");
    
    // save guess marker
    const markerElement = spiralContent?.querySelector(".marker") as HTMLElement;
    if (markerElement) {
        currentMarker = {
            key: getLevelKey(),
            xPercent: parseFloat(markerElement.style.left),
            yPercent: parseFloat(markerElement.style.top)
        };
    }

    // save answer marker
    const answerMarkerElement = spiralContent?.querySelector(".answer-marker") as HTMLElement;
    if (answerMarkerElement) {
        currentAnswerMarker = {
            key: getLevelKey(),
            xPercent: parseFloat(answerMarkerElement.style.left),
            yPercent: parseFloat(answerMarkerElement.style.top)
        };
    }
}

/** Replaces existing mark when level with existing mark is loaded */
export function restoreMarker(): void {
    const spiralContent = document.getElementById("spiral-content");
    
    // return if a marker has not been placed yet
    if (!spiralContent || !currentMarker) return;
    
    const {scale} = getTransform();
    
    // restore answer marker if it exsits and is on current level
    if (currentAnswerMarker && currentAnswerMarker.key === getLevelKey()){
        const answerMarker = document.createElement("img");
        answerMarker.style.pointerEvents = "none";
        answerMarker.src = ANSWER_MARKER_SRC;
        answerMarker.classList.add("answer-marker")
        answerMarker.style.position = "absolute";
        answerMarker.style.width = answerMarkerSize + "px";
        answerMarker.style.height = answerMarkerSize + "px";
        answerMarker.style.transform = `translate(-50%, -50%) scale(${1 / scale})`;
        answerMarker.style.left = currentAnswerMarker.xPercent + "%";
        answerMarker.style.top = currentAnswerMarker.yPercent + "%";
        
        spiralContent!.appendChild(answerMarker);
        
    }

    // restore guess marker if it exsits and is on current level
    if (currentMarker && currentMarker.key === getLevelKey()){
        const marker = document.createElement("img");
        marker.style.pointerEvents = "none";
        marker.src = currentMarkSrc;
        marker.classList.add("marker")
        marker.style.position = "absolute";
        marker.style.width = markerSize + "px";
        marker.style.height = markerSize + "px";
        marker.style.transform = `translate(-50%, -50%) scale(${1 / scale})`;
        marker.style.left = currentMarker.xPercent + "%";
        marker.style.top = currentMarker.yPercent + "%";
        
        spiralContent!.appendChild(marker);
    }

}

/** Rerenders marks on current level */
export function rerenderMarkers(): void {
    const spiralContent = document.getElementById("spiral-content");
    if (!spiralContent) return;

    // save positions of all current markers
    saveMarker();

    // remove all rendered markers
    spiralContent.querySelectorAll(".marker, .answer-marker").forEach((marker) => marker.remove());

    // restore: answer marker first so guess marker is on top
    restoreMarker();
}

/** Removes markers from map */
function clearMarkers(): void {
    const spiralContent = document.getElementById("spiral-content");
    if (!spiralContent) return;

    // remove all rendered markers
    spiralContent.querySelectorAll(".marker, .answer-marker").forEach((marker) => marker.remove())

    // clear current guess marker
    currentMarker = null;
    // clear current answer marker
    currentAnswerMarker = null
}

// TODO: get punkkattv to create a function to convert worldClass to worldName
// ('wizard-city' -> 'Wizard City')
function formatWorldName(worldClass: string): string {
    return worldClass;
}