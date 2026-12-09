import {
  COLS,
  DEATH_ANIM_TICKS,
  DIRS,
  FRUIT_LIFETIME_TICKS,
  FRUIT_POPUP_TICKS,
  FRUIT_SPAWN_COL,
  FRUIT_SPAWN_DOTS,
  FRUIT_SPAWN_ROW,
  GHOST_COMBO_SCORES,
  GHOST_FREEZE_TICKS,
  INITIAL_BONUS_FRUIT,
  INITIAL_LIVES,
  INITIAL_PACMAN,
  LEVEL_CLEAR_TICKS,
  LEVEL_SPECS,
  PACMAN_CHEW_FRAMES,
  PACMAN_DEATH_FIRST_FRAME,
  PACMAN_DEATH_FRAME_COUNT,
  READY_TICKS,
  ROWS,
  TILE,
  TUNNEL_ROW,
} from "./constants"
import { createInitialGhosts, getGlobalWaveMode, stepElroyBonus, stepGhosts } from "./ghost-ai"
import { INITIAL_MAZE } from "./maze"
import type {
  Direction,
  EngineStepResult,
  FruitScoreValue,
  GameState,
  Ghost,
  GhostMode,
  GhostPopupState,
  GhostScoreValue,
  LevelNumber,
  PacmanEntity,
  SoundEvent,
  TilePosition,
} from "./types"

const DOT_SCORE = 10
const ENERGIZER_SCORE = 50

/** The siren sound is retriggered every N ticks while no pellet is eaten. */
const SIREN_TICK_PERIOD = 2

const PACMAN_BLOCKING_TILES = new Set<number>([TILE.WALL, TILE.DOOR, TILE.HOUSE, TILE.VOID])

/** The level that follows each level, or null after the last one. */
const NEXT_LEVEL = {
  1: 2,
  2: 3,
  3: 4,
  4: 5,
  5: null,
} as const satisfies Readonly<Record<LevelNumber, LevelNumber | null>>

type Board = GameState["board"]
type BonusFruit = GameState["bonusFruit"]

type RoundState = Pick<
  GameState,
  | "pacman"
  | "ghosts"
  | "bonusFruit"
  | "ghostPopup"
  | "tick"
  | "waveTick"
  | "frightenedTimer"
  | "ghostCombo"
  | "globalMode"
  | "status"
  | "statusTimer"
>

/**
 * State reset at the start of every round: a new level and a respawn after a lost life.
 * The board, score, and dot counters are intentionally excluded.
 */
function createRoundState(level: LevelNumber): RoundState {
  return {
    pacman: INITIAL_PACMAN,
    ghosts: createInitialGhosts(level),
    bonusFruit: INITIAL_BONUS_FRUIT,
    ghostPopup: null,
    tick: 0,
    waveTick: 0,
    frightenedTimer: 0,
    ghostCombo: 0,
    globalMode: "SCATTER",
    status: "READY",
    statusTimer: READY_TICKS,
  }
}

/** Values that survive a level change; omitted fields start from scratch. */
export interface LevelStateOptions {
  readonly score?: number
  readonly highScore?: number
  readonly lives?: number
}

/**
 * Creates a fresh state for a given level. Score, high score and lives can be
 * carried over from the previous level through `options`.
 */
export function createLevelState(
  level: LevelNumber,
  { score = 0, highScore = 0, lives = INITIAL_LIVES }: LevelStateOptions = {}
): GameState {
  const { board, totalDots } = INITIAL_MAZE

  return {
    ...createRoundState(level),
    level,
    board,
    score,
    highScore,
    lives,
    dotsLeft: totalDots,
    dotsEaten: 0,
  }
}

/** Score for the n-th ghost eaten under one energizer; `combo` is 1-based. */
function getGhostComboScore(combo: number): GhostScoreValue {
  return GHOST_COMBO_SCORES[Math.min(combo, GHOST_COMBO_SCORES.length) - 1]
}

/** Advances the game by one tick. Pure: returns the next state and the sounds to play. */
export function stepGameTick(prev: GameState): EngineStepResult {
  switch (prev.status) {
    case "READY":
    case "GHOST_EATEN":
      return stepFreeze(prev)
    case "DYING":
      return stepDying(prev)
    case "LEVEL_CLEAR":
      return stepLevelClear(prev)
    case "PLAYING":
      return stepPlaying(prev)
    default:
      // Paused, Won, and Game Over are inert on tick.
      return { state: prev, sounds: [] }
  }
}

/**
 * Entities stand still while a countdown runs ("READY!" before a round,
 * the score popup after a ghost is eaten), then play resumes. The ghost
 * popup lives exactly as long as the freeze, so it is cleared here.
 */
function stepFreeze(prev: GameState): EngineStepResult {
  if (prev.statusTimer > 1) {
    return {
      state: { ...prev, statusTimer: prev.statusTimer - 1 },
      sounds: [],
    }
  }

  return {
    state: { ...prev, status: "PLAYING", statusTimer: 0, ghostPopup: null },
    sounds: [],
  }
}

/** Index into the death animation for the remaining `timer` ticks. */
function getDeathFrame(timer: number): number {
  const progress = DEATH_ANIM_TICKS - timer
  const index = Math.min(
    PACMAN_DEATH_FRAME_COUNT - 1,
    Math.floor((progress / DEATH_ANIM_TICKS) * PACMAN_DEATH_FRAME_COUNT)
  )

  return PACMAN_DEATH_FIRST_FRAME + index
}

/**
 * Plays Pac-Man's collapse animation, then either ends the game or respawns
 * entities on the current board without resetting dots.
 */
function stepDying(prev: GameState): EngineStepResult {
  if (prev.statusTimer > 1) {
    const statusTimer = prev.statusTimer - 1

    return {
      state: {
        ...prev,
        statusTimer,
        pacman: { ...prev.pacman, frame: getDeathFrame(statusTimer) },
      },
      sounds: [],
    }
  }

  const lives = prev.lives - 1

  if (lives <= 0) {
    return {
      state: { ...prev, lives: 0, status: "GAME_OVER", statusTimer: 0 },
      sounds: [],
    }
  }

  return {
    state: { ...prev, ...createRoundState(prev.level), lives },
    sounds: [],
  }
}

/** Flashes the maze walls, then advances to the next level or wins the game. */
function stepLevelClear(prev: GameState): EngineStepResult {
  if (prev.statusTimer > 1) {
    return {
      state: { ...prev, statusTimer: prev.statusTimer - 1 },
      sounds: [],
    }
  }

  const nextLevel = NEXT_LEVEL[prev.level]

  if (nextLevel === null) {
    return { state: { ...prev, status: "WON", statusTimer: 0 }, sounds: [] }
  }

  return {
    state: createLevelState(nextLevel, {
      score: prev.score,
      highScore: prev.highScore,
      lives: prev.lives,
    }),
    sounds: [{ type: "START_MELODY" }],
  }
}

function stepPlaying(prev: GameState): EngineStepResult {
  const spec = LEVEL_SPECS[prev.level]
  const tick = prev.tick + 1
  const pacman = movePacman(prev.pacman, prev.board)

  const pellet = consumePellet(
    { ...prev, frightenedTimer: Math.max(0, prev.frightenedTimer - 1) },
    pacman,
    spec.frightenedTicks
  )

  const fruit = updateBonusFruit(decayBonusFruit(prev.bonusFruit), {
    pacman,
    dotsEaten: pellet.dotsEaten,
    dotsEatenBefore: prev.dotsEaten,
    fruitPoints: spec.fruitPoints,
  })

  const pickupScore = pellet.score + fruit.points

  if (pellet.dotsLeft <= 0) {
    return {
      state: {
        ...prev,
        board: pellet.board,
        pacman,
        bonusFruit: fruit.bonusFruit,
        ghostPopup: null,
        score: pickupScore,
        highScore: Math.max(prev.highScore, pickupScore),
        dotsLeft: 0,
        dotsEaten: pellet.dotsEaten,
        statusTimer: LEVEL_CLEAR_TICKS,
        status: "LEVEL_CLEAR",
      },
      sounds: [{ type: "LEVEL_CLEAR" }],
    }
  }

  // The wave clock stands still while ghosts are frightened.
  const waveTick = pellet.frightenedTimer > 0 ? prev.waveTick : prev.waveTick + 1
  const nextMode = getGlobalWaveMode(waveTick, prev.level)
  const contact = advanceGhosts(prev, pellet, pacman, nextMode, tick)
  const score = pickupScore + contact.points

  const base: GameState = {
    ...prev,
    board: pellet.board,
    ghosts: contact.ghosts,
    bonusFruit: fruit.bonusFruit,
    score,
    highScore: Math.max(prev.highScore, score),
    dotsLeft: pellet.dotsLeft,
    dotsEaten: pellet.dotsEaten,
    tick,
    waveTick,
  }

  if (contact.pacCaught) {
    return {
      state: {
        ...base,
        pacman: { ...pacman, frame: PACMAN_DEATH_FIRST_FRAME },
        ghostPopup: null,
        status: "DYING",
        statusTimer: DEATH_ANIM_TICKS,
      },
      sounds: [{ type: "PACMAN_DEATH" }],
    }
  }

  return {
    state: {
      ...base,
      pacman,
      ghostPopup: contact.popup,
      frightenedTimer: pellet.frightenedTimer,
      ghostCombo: contact.ghostCombo,
      globalMode: nextMode,
      status: contact.ateGhost ? "GHOST_EATEN" : "PLAYING",
      statusTimer: contact.ateGhost ? GHOST_FREEZE_TICKS : 0,
    },
    sounds: collectSounds(pellet, fruit.collected, contact.ateGhost, tick),
  }
}

function canPacmanWalk(board: Board, from: TilePosition, dir: Direction): boolean {
  const r = from.r + DIRS[dir].dr
  const c = from.c + DIRS[dir].dc

  if (r === TUNNEL_ROW && (c < 0 || c >= COLS)) {
    return true
  }

  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) {
    return false
  }

  return !PACMAN_BLOCKING_TILES.has(board[r][c])
}

/**
 * Moves Pac-Man one tile with buffered input: the queued turn (`nextDir`) is
 * applied as soon as its corridor opens, otherwise he keeps going straight.
 */
function movePacman(pacman: PacmanEntity, board: Board): PacmanEntity {
  const dir = canPacmanWalk(board, pacman, pacman.nextDir) ? pacman.nextDir : pacman.dir

  if (!canPacmanWalk(board, pacman, dir)) {
    return { ...pacman, dir }
  }

  return {
    ...pacman,
    r: pacman.r + DIRS[dir].dr,
    c: (pacman.c + DIRS[dir].dc + COLS) % COLS,
    dir,
    frame: (pacman.frame + 1) % PACMAN_CHEW_FRAMES,
  }
}

type PelletResult = Pick<
  GameState,
  "board" | "score" | "dotsLeft" | "dotsEaten" | "frightenedTimer" | "ghostCombo"
> & {
  energizerEaten: boolean
  sound: SoundEvent | null
}

/** Eats the dot or energizer under Pac-Man, if any. Energizers start fright and reset the combo. */
function consumePellet(
  state: Pick<GameState, keyof PelletResult & keyof GameState>,
  at: TilePosition,
  frightenedTicks: number
): PelletResult {
  const { board, score, dotsLeft, dotsEaten, frightenedTimer, ghostCombo } = state
  const tile = board[at.r][at.c]

  if (tile !== TILE.DOT && tile !== TILE.ENERGIZER) {
    return {
      board,
      score,
      dotsLeft,
      dotsEaten,
      frightenedTimer,
      ghostCombo,
      energizerEaten: false,
      sound: null,
    }
  }

  const nextBoard = [...board]
  const nextRow = [...board[at.r]]

  nextRow[at.c] = TILE.EMPTY
  nextBoard[at.r] = nextRow

  const isEnergizer = tile === TILE.ENERGIZER
  const nextDotsEaten = dotsEaten + 1

  return {
    board: nextBoard,
    score: score + (isEnergizer ? ENERGIZER_SCORE : DOT_SCORE),
    dotsLeft: dotsLeft - 1,
    dotsEaten: nextDotsEaten,
    frightenedTimer: isEnergizer ? frightenedTicks : frightenedTimer,
    ghostCombo: isEnergizer ? 0 : ghostCombo,
    energizerEaten: isEnergizer,
    sound: isEnergizer
      ? { type: "EAT_ENERGIZER" }
      : { type: "WAKA", phase: nextDotsEaten % 2 === 0 ? 0 : 1 },
  }
}

function collectSounds(
  pellet: PelletResult,
  fruitCollected: boolean,
  ateGhost: boolean,
  tick: number
): Array<SoundEvent> {
  const sounds: Array<SoundEvent> = []

  if (pellet.sound) {
    sounds.push(pellet.sound)
  } else if (tick % SIREN_TICK_PERIOD === 0) {
    sounds.push({
      type: "SIREN",
      frightened: pellet.frightenedTimer > 0,
      tick,
    })
  }

  if (fruitCollected) {
    sounds.push({ type: "EAT_FRUIT" })
  }

  if (ateGhost) {
    sounds.push({ type: "EAT_GHOST" })
  }

  return sounds
}

/** Counts down the fruit's lifetime and the score popup shown after it is eaten. */
function decayBonusFruit(fruit: BonusFruit): BonusFruit {
  if (!fruit.active && fruit.popupTimer <= 0) {
    return fruit
  }

  const timer = fruit.active ? fruit.timer - 1 : 0
  const popupTimer = Math.max(0, fruit.popupTimer - 1)

  return {
    active: fruit.active && timer > 0,
    timer,
    scorePopup: popupTimer > 0 ? fruit.scorePopup : null,
    popupTimer,
  }
}

interface FruitInput {
  readonly pacman: TilePosition
  readonly dotsEaten: number
  readonly dotsEatenBefore: number
  readonly fruitPoints: FruitScoreValue
}

interface FruitUpdate {
  readonly bonusFruit: BonusFruit
  readonly points: number
  readonly collected: boolean
}

/** Spawns the fruit at the dot thresholds and lets Pac-Man collect it. */
function updateBonusFruit(
  fruit: BonusFruit,
  { pacman, dotsEaten, dotsEatenBefore, fruitPoints }: FruitInput
): FruitUpdate {
  const shouldSpawn = FRUIT_SPAWN_DOTS.includes(dotsEaten) && dotsEaten !== dotsEatenBefore

  const current: BonusFruit = shouldSpawn
    ? { ...INITIAL_BONUS_FRUIT, active: true, timer: FRUIT_LIFETIME_TICKS }
    : fruit

  const collected = current.active && pacman.r === FRUIT_SPAWN_ROW && pacman.c === FRUIT_SPAWN_COL

  if (!collected) {
    return { bonusFruit: current, points: 0, collected: false }
  }

  return {
    bonusFruit: {
      ...INITIAL_BONUS_FRUIT,
      scorePopup: fruitPoints,
      popupTimer: FRUIT_POPUP_TICKS,
    },
    points: fruitPoints,
    collected: true,
  }
}

interface GhostStateUpdate {
  readonly energizerEaten: boolean
  readonly frightenedTimer: number
  readonly modeSwitched: boolean
}

/**
 * Applies fright start/end and wave-switch reversals before ghosts move. A
 * ghost that recovers from fright on the same tick as a wave switch still
 * owes the reversal, so it is applied together with the recovery.
 */
function updateGhostStates(
  ghosts: ReadonlyArray<Ghost>,
  { energizerEaten, frightenedTimer, modeSwitched }: GhostStateUpdate
): Array<Ghost> {
  return ghosts.map((ghost): Ghost => {
    if (energizerEaten && ghost.state !== "EATEN") {
      return {
        ...ghost,
        state: "FRIGHTENED",
        dir: DIRS[ghost.dir].opposite,
      }
    }

    if (frightenedTimer === 0 && ghost.state === "FRIGHTENED") {
      return {
        ...ghost,
        state: "NORMAL",
        dir: modeSwitched ? DIRS[ghost.dir].opposite : ghost.dir,
      }
    }

    if (modeSwitched && ghost.state === "NORMAL") {
      return { ...ghost, dir: DIRS[ghost.dir].opposite }
    }

    return ghost
  })
}

type ContactOutcome = "NONE" | "EATEN" | "CAUGHT"

function getContactOutcome(ghost: Ghost, pacman: TilePosition): ContactOutcome {
  if (ghost.r !== pacman.r || ghost.c !== pacman.c) {
    return "NONE"
  }

  if (ghost.state === "FRIGHTENED") {
    return "EATEN"
  }

  return ghost.state === "NORMAL" ? "CAUGHT" : "NONE"
}

interface ContactResult {
  readonly ghosts: ReadonlyArray<Ghost>
  readonly ghostCombo: number
  /** Points earned from ghosts eaten in this pass. */
  readonly points: number
  /** Popup for the last ghost eaten in this pass. */
  readonly popup: GhostPopupState | null
  readonly ateGhost: boolean
  readonly pacCaught: boolean
}

/**
 * Resolves every ghost sharing Pac-Man's tile: frightened ghosts are eaten
 * for combo points, normal ghosts catch him. Eyes are harmless.
 */
function resolveContacts(
  ghosts: ReadonlyArray<Ghost>,
  pacman: TilePosition,
  ghostCombo: number
): ContactResult {
  const resolved: Array<Ghost> = []
  let combo = ghostCombo
  let points = 0
  let popup: GhostPopupState | null = null
  let pacCaught = false

  for (const ghost of ghosts) {
    const outcome = getContactOutcome(ghost, pacman)

    if (outcome === "EATEN") {
      combo += 1

      const ghostPoints = getGhostComboScore(combo)

      points += ghostPoints
      popup = { r: pacman.r, c: pacman.c, points: ghostPoints }
      resolved.push({ ...ghost, state: "EATEN" })

      continue
    }

    if (outcome === "CAUGHT") {
      pacCaught = true
    }

    resolved.push(ghost)
  }

  return {
    ghosts: resolved,
    ghostCombo: combo,
    points,
    popup,
    ateGhost: popup !== null,
    pacCaught,
  }
}

/** A contact that ends the tick's ghost movement: Pac-Man is caught or a ghost is eaten. */
function isDecisive(result: ContactResult): boolean {
  return result.pacCaught || result.ateGhost
}

/**
 * Updates ghost states, then checks contact after every movement phase: before
 * the ghosts move (a ghost standing on the tile Pac-Man just entered), after
 * the regular step, and after Blinky's Elroy bonus step. Checking only the end
 * positions would let Pac-Man and a ghost moving head-on swap tiles and pass
 * through each other.
 */
function advanceGhosts(
  prev: GameState,
  pellet: PelletResult,
  pacman: PacmanEntity,
  nextMode: GhostMode,
  tick: number
): ContactResult {
  const ghosts = updateGhostStates(prev.ghosts, {
    energizerEaten: pellet.energizerEaten,
    frightenedTimer: pellet.frightenedTimer,
    modeSwitched: nextMode !== prev.globalMode,
  })

  const beforeMove = resolveContacts(ghosts, pacman, pellet.ghostCombo)

  if (isDecisive(beforeMove)) {
    return beforeMove
  }

  const stepContext = {
    board: pellet.board,
    pacman,
    globalMode: nextMode,
    dotsLeft: pellet.dotsLeft,
    tick,
    level: prev.level,
  }

  const moved = stepGhosts(beforeMove.ghosts, stepContext)
  const afterMove = resolveContacts(moved, pacman, beforeMove.ghostCombo)

  if (isDecisive(afterMove)) {
    return afterMove
  }

  const boosted = stepElroyBonus(afterMove.ghosts, stepContext)

  if (boosted === afterMove.ghosts) {
    return afterMove
  }

  return resolveContacts(boosted, pacman, afterMove.ghostCombo)
}
