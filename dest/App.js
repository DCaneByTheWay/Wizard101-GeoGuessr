import { init, saveAndScaleTransform, restoreTransform } from "./ZoomController.js";
import { worlds } from "./WorldData.js";
import { render } from "./Renderer.js";
import { submitGuess, nextRoundButton, startGame, handleNextRound } from "./GameController.js";
const spiral = document.getElementById("Spiral");
const container = document.getElementById("Wizard101GeoGuessrMap");
const submitButton = document.getElementById("submit-guess-button");
const fullscreenButton = document.getElementById("fullscreen-button");
const fullscreenCorners = document.querySelectorAll(".fullscreen-corner");
export const currentGamemode = "five-round";
document.addEventListener("fullscreenchange", () => {
    // edit button styling
    const rotation = document.fullscreenElement ? "180deg" : "0deg";
    document.documentElement.style.setProperty("--fullscreen-rotation", rotation);
});
// disable drag on spiral and children
spiral.ondragstart = () => false;
init(spiral, worlds);
var MAP_SIZES;
(function (MAP_SIZES) {
    MAP_SIZES[MAP_SIZES["SMALL"] = 1] = "SMALL";
    MAP_SIZES[MAP_SIZES["MEDIUM"] = 2] = "MEDIUM";
    MAP_SIZES[MAP_SIZES["LARGE"] = 3] = "LARGE";
})(MAP_SIZES || (MAP_SIZES = {}));
var currentMapSize = MAP_SIZES.MEDIUM;
const SCALE_FACTOR = 3;
/** Given MAP_SIZE enum value, changes size of spiral and world icons */
function setMapSize(mapSize) {
    const spiralMediumWidth = 810;
    const spiralMediumHeight = 720;
    const worldIconsMediumWidth = 85;
    const worldIconsMediumHeight = 85;
    // get root to access and modify data
    const root = document.documentElement;
    // get scale and opacity depending on map size
    const scale = mapSize === MAP_SIZES.SMALL ? (1 / SCALE_FACTOR) : 1;
    const opacity = mapSize === MAP_SIZES.SMALL ? "30%" : "100%";
    // change properties of spiral and world icons
    root.style.setProperty("--spiral-width", `${spiralMediumWidth * scale}px`);
    root.style.setProperty("--spiral-height", `${spiralMediumHeight * scale}px`);
    root.style.setProperty("--world-icons-width", `${worldIconsMediumWidth * scale}px`);
    root.style.setProperty("--world-icons-height", `${worldIconsMediumHeight * scale}px`);
    // change opacity of spiral
    root.style.setProperty("--spiral-opacity", opacity);
    currentMapSize = mapSize;
    // update maptext size
    const mapText = document.getElementById("current-map-text");
    if (!mapText)
        return;
    mapText.style.fontSize = mapSize === MAP_SIZES.SMALL ? "14px" : "30px";
}
/** Toggles map between sizes */
function toggleMapSize() {
    if (currentMapSize == MAP_SIZES.SMALL) {
        setMapSize(MAP_SIZES.MEDIUM);
    }
    else {
        setMapSize(MAP_SIZES.SMALL);
    }
}
/** Sets map size to medium */
function setMapSizeMedium() {
    setMapSize(MAP_SIZES.MEDIUM);
}
/** Sets map size to small */
function setMapSizeSmall() {
    setMapSize(MAP_SIZES.SMALL);
}
/** Function to be used to debug boarders */
function DebugWorldAreaBoarders() {
    const debugWorldName = "Khrysalis"; // change string to world name to debug
    const debugWorld = worlds.find(world => world.name === debugWorldName);
    setMapSize(MAP_SIZES.MEDIUM);
    render(spiral, 1, worlds, debugWorld, null);
}
/** Returns true if app is fullscreen */
function isFullscreen() {
    return window.innerHeight == screen.height;
}
/** Toggles fullscreen */
function toggleFullscreen() {
    const root = document.documentElement;
    // if not fullscreen
    if (!isFullscreen()) {
        // enter fullscreen
        root.requestFullscreen();
    }
    else {
        // exit fullscreen
        document.exitFullscreen();
        //TODO: fix bug where user cannot exit fullscreen if window zoom is not 100%
        //TODO: fix bug where exit misbehaves when user enters fullscreen via f11
    }
}
// start game
startGame(currentGamemode);
//DebugWorldAreaBoarders();
// const debugBoarderButton = document.getElementById('debug-boarder-button');
// debugBoarderButton!.onclick = DebugWorldAreaBoarders;
container.onmouseenter = () => {
    setMapSizeMedium();
    restoreTransform();
};
container.onmouseleave = () => {
    saveAndScaleTransform(1 / SCALE_FACTOR);
    setMapSizeSmall();
};
submitButton.onclick = submitGuess;
nextRoundButton.addEventListener("click", handleNextRound);
fullscreenButton.onclick = toggleFullscreen;
//# sourceMappingURL=App.js.map