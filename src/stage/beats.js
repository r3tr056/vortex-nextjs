// The times (beats) of the scenes. The pages use them for the text, and the 3D scenes use them for the movement.
export const HOME = { BT: [4.05, 5.25, 6.45, 7.65, 8.85], FAM: 9.75, NIGHT: 11.05, END: 16.4 };
/** A platform page: opens, three stops, its own scene, the drawing, the next platform. */
export const PLATFORM = { OPEN: 2.15, STOP: 4.25, STEP: 1.05, SIG: 7.75, SPEC: 11.15, NEXT: 12.65, END: 13.6 };
export const MISSIONS = { survey: [0.45, 1.6], watch: [1.65, 2.55], search: [2.7, 3.75], supply: [3.95, 5.0], END: 6.6 };
export const SYSTEMS = { FIRST: 1.0, STEP: 1.05, ALL: 6.5, END: 7.3 };
export const AUTONOMY = { BOARD: 1.0, MESH: 2.15, GROUND: 3.3, END: 4.6 };
export const SIGHT = { FIND: 1.0, FOLLOW: 2.05, ALONE: 3.1, MOVE: 4.15, END: 5.3 };
export const FLIGHTCLOUD = { FLEET: 0.95, PLAN: 1.95, RESULT: 3.0, SPACE: 4.05, END: 5.2 };
export const COMPANY = { BUILD: 0.9, WHOLE: 2.2, END: 3.2 };
export const PARTNER = { MEET: 0.8, END: 1.7 };
export const LOST = { END: 1 };
