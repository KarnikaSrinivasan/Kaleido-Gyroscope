(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const moveCountEl = document.getElementById("moveCount");
  const levelDisplayEl = document.getElementById("levelDisplay");
  const angleDisplayEl = document.getElementById("angleDisplay");
  const stabilityDisplayEl = document.getElementById("stabilityDisplay");
  const stabilityFillEl = document.getElementById("stabilityFill");
  const alignmentDisplayEl = document.getElementById("alignmentDisplay");
  const nodeChargesDisplayEl = document.getElementById("nodeChargesDisplay");
  const gemCountEl = document.getElementById("gemCount");
  const selectedRingLabel = document.getElementById("selectedRingLabel");
  const levelHintEl = document.getElementById("levelHint");
  const warningBanner = document.getElementById("warningBanner");
  const tutorialCoachmark = document.getElementById("tutorialCoachmark");
  const coachStepLabel = document.getElementById("coachStepLabel");
  const coachTitle = document.getElementById("coachTitle");
  const coachBody = document.getElementById("coachBody");
  const coachNextBtn = document.getElementById("coachNextBtn");
  const winOverlay = document.getElementById("winOverlay");
  const winTitle = document.getElementById("winTitle");
  const winSubtitle = document.getElementById("winSubtitle");
  const winMoves = document.getElementById("winMoves");
  const nextBtn = document.getElementById("nextBtn");
  const replayBtn = document.getElementById("replayBtn");
  const winMenuBtn = document.getElementById("winMenuBtn");
  const resetBtn = document.getElementById("resetBtn");
  const muteBtn = document.getElementById("muteBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const menuBtn = document.getElementById("menuBtn");
  const mainMenuOverlay = document.getElementById("mainMenuOverlay");
  const instructionsOverlay = document.getElementById("instructionsOverlay");
  const levelSelectOverlay = document.getElementById("levelSelectOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const gameCompletedOverlay = document.getElementById("gameCompletedOverlay");
  const completedMovesEl = document.getElementById("completedMoves");
  const playAgainBtn = document.getElementById("playAgainBtn");
  const completedLevelSelectBtn = document.getElementById("completedLevelSelectBtn");
  const completedMenuBtn = document.getElementById("completedMenuBtn");
  const playBtn = document.getElementById("playBtn");
  const tutorialBtn = document.getElementById("tutorialBtn");
  const levelSelectBtn = document.getElementById("levelSelectBtn");
  const instructionsBtn = document.getElementById("instructionsBtn");
  const menuSoundBtn = document.getElementById("menuSoundBtn");
  const instructionsBackBtn = document.getElementById("instructionsBackBtn");
  const instructionsStartBtn = document.getElementById("instructionsStartBtn");
  const levelSelectBackBtn = document.getElementById("levelSelectBackBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseRestartBtn = document.getElementById("pauseRestartBtn");
  const pauseMenuBtn = document.getElementById("pauseMenuBtn");
  const retryBtn = document.getElementById("retryBtn");
  const gameOverMenuBtn = document.getElementById("gameOverMenuBtn");
  const levelSelectCards = Array.from(document.querySelectorAll(".level-select-card"));
  const rotCCWBtn = document.getElementById("rotCCWBtn");
  const rotCWBtn = document.getElementById("rotCWBtn");
  const rotShardBtn = document.getElementById("rotShardBtn");
  const levelBtns = Array.from(document.querySelectorAll(".level-btn"));

  const COLORS = {
    red: "#ff4d6d",
    blue: "#4ea8ff",
    yellow: "#ffd166",
    green: "#38e59b",
    white: "#ffffff",
  };

  const NODE_SYMBOLS = {
    red: "▲",
    blue: "◆",
    yellow: "★",
    green: "●",
  };

  // --- Minimal Web Audio Synthesizer ---
  let audioCtx = null;
  let muted = false;

  function playTone(freq, duration = 0.08, type = "sine", gainVal = 0.08) {
    if (muted) return;
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  function playRotateSound(dir) {
    playTone(dir > 0 ? 320 : 270, 0.06, "triangle", 0.06);
  }

  function playWinSound() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => playTone(f, 0.22, "sine", 0.09), idx * 90);
    });
  }

  // --- Exactly 3 Playable Levels ---
  // Each level is designed around a solved state at rotation = 0 for all rings,
  // then scrambled with initialRotations.
  const LEVELS = [
    {
      name: "Harmonic Alignment",
      sectors: 6,
      maxMoves: 12,
      joltConfig: { intervalMs: 12000, warnMs: 2000, strength: 5 },
      hint: "Level 1 (Easy): Rotate Ring 2 once (A / ←) to align the symmetry axis, light the blue node, and stabilize the platform.",
      emitters: [
        { pos: "outer", sector: 0, dir: "in", color: "blue" },
      ],
      targets: [
        { pos: "core", sector: 1, color: "blue" },
      ],
      rings: [
        {
          // Ring 0 (inner) - starts aligned on symmetry axis
          initialRotation: 0,
          elements: {
            0: { type: "block" },
          },
        },
        {
          // Ring 1 (outer) - 1 step from alignment
          initialRotation: 1,
          elements: {
            0: { type: "mirrorCW" },
            1: { type: "mirrorCW" },
          },
        },
      ],
    },
    {
      name: "Prismatic Split",
      sectors: 8,
      maxMoves: 16,
      joltConfig: { intervalMs: 6500, warnMs: 1500, strength: 14 },
      hint: "Level 2 (Medium): Reposition shards & align all 3 rings to light Blue, Green, and Red nodes without rail conflicts.",
      emitters: [
        { pos: "outer", sector: 0, dir: "in", color: "blue" },
        { pos: "outer", sector: 4, dir: "in", color: "red" },
      ],
      targets: [
        { pos: "core", sector: 1, color: "blue" },
        { pos: "core", sector: 7, color: "green" },
        { pos: "core", sector: 5, color: "red" },
      ],
      rings: [
        {
          // Ring 0 (inner)
          initialRotation: 3,
          elements: {
            4: { type: "block" },
            5: { type: "pass" },
            7: { type: "tint", color: "green" },
          },
        },
        {
          // Ring 1 (middle)
          initialRotation: 5,
          elements: {
            1: { type: "mirrorCW" },
            7: { type: "mirrorCCW" },
            4: { type: "mirrorCW" },
            5: { type: "mirrorCW" },
          },
        },
        {
          // Ring 2 (outer)
          initialRotation: 2,
          elements: {
            0: { type: "split" },
            1: { type: "mirrorCW" },
            7: { type: "mirrorCCW" },
          },
        },
      ],
    },
    {
      name: "Kaleido Core",
      sectors: 12,
      maxMoves: 22,
      joltConfig: { intervalMs: 4500, warnMs: 1200, strength: 20 },
      hint: "Level 3: Combine chromatic lenses, splitters, and mirrors across all 3 rings to ignite all 4 receptors.",
      emitters: [
        { pos: "outer", sector: 0, dir: "in", color: "white" },
        { pos: "outer", sector: 6, dir: "in", color: "red" },
      ],
      targets: [
        { pos: "core", sector: 1, color: "blue" },
        { pos: "core", sector: 11, color: "yellow" },
        { pos: "core", sector: 7, color: "green" },
        { pos: "core", sector: 5, color: "red" },
      ],
      rings: [
        {
          // Ring 0 (inner)
          initialRotation: 7,
          elements: {
            0: { type: "block" },
            1: { type: "tint", color: "blue" },
            11: { type: "tint", color: "yellow" },
            7: { type: "tint", color: "green" },
            6: { type: "block" },
          },
        },
        {
          // Ring 1 (middle)
          initialRotation: 4,
          elements: {
            1: { type: "mirrorCW" },
            11: { type: "mirrorCCW" },
            5: { type: "mirrorCCW" },
            7: { type: "mirrorCW" },
          },
        },
        {
          // Ring 2 (outer)
          initialRotation: 9,
          elements: {
            0: { type: "split" },
            1: { type: "mirrorCW" },
            11: { type: "mirrorCCW" },
            6: { type: "split" },
            5: { type: "mirrorCCW" },
            7: { type: "mirrorCW" },
          },
        },
      ],
    },
  ];

  // --- Game State Machine ---
  // States: "menu" | "instructions" | "levels" | "gameplay" | "pause" | "victory" | "gameover"
  let gameState = "menu";
  let currentLevelIdx = 0;
  let moves = 0;
  let failures = 0;
  const MAX_FAILURES = 3;
  let selectedRing = 0;
  let ringStates = []; // { rotation: int, visualAngle: float, elements: {} }
  let completedLevels = new Set();
  let unlockedLevels = new Set([0]);
  let isTutorialMode = false;
  let tutorialTasks = { ringRotated: false, shardRotated: false };
  let coachStepIdx = -1; // 0..5 during walkthrough, -1 when done
  let ringPracticeStep = -1; // 0 = select Ring 1, 1 = select Ring 2, 2 = select Ring 3, -1 = done
  let rotatePracticeActive = false;
  let shardPracticeActive = false;

  const COACH_STEPS = [
    {
      title: "Gyroscope Rings",
      body: "These concentric rings hold optical shards. Click a ring or press A / D (← / →) to rotate it.",
      hudEl: null,
    },
    {
      title: "Central Shard",
      body: "The central symmetry-shard gyroscope reflects your active ring's angle. Press Space / E to rotate selected shards.",
      hudEl: null,
    },
    {
      title: "Charged Nodes & Rails",
      body: "Red (▲), Blue (◆), Yellow (★), and Green (●) nodes sit on connected rails. Identical charges cannot share the same rail.",
      hudEl: null,
    },
    {
      title: "Stability, Angle & Jolts",
      body: "Angle shows ring rotation; Stability (%) shows platform balance. Watch for ◀ JOLT ▶ warnings and reach ≥ 75% stability.",
      hudEl: () => stabilityDisplayEl.closest(".stat"),
    },
    {
      title: "Moves Counter",
      body: "Tracks your rotations against the level's move limit.",
      hudEl: () => moveCountEl.closest(".stat"),
    },
    {
      title: "Gems Lit",
      body: "Shows how many charged nodes are currently illuminated. Light them all to win!",
      hudEl: () => gemCountEl.closest(".stat"),
    },
  ];

  function updateCoachmark() {
    document.querySelectorAll(".hud-highlight").forEach((el) => el.classList.remove("hud-highlight"));
    if (!isTutorialMode) {
      tutorialCoachmark.classList.add("hidden");
      return;
    }
    if (ringPracticeStep >= 0 && ringPracticeStep < 3) {
      coachStepLabel.textContent = `Ring Practice ${ringPracticeStep + 1} / 3`;
      coachTitle.textContent = `Select Ring ${ringPracticeStep + 1}`;
      coachBody.textContent = `Click Ring ${ringPracticeStep + 1} on the gyroscope or press key ${ringPracticeStep + 1} to continue.`;
      coachNextBtn.style.display = "none";
      tutorialCoachmark.classList.remove("hidden");
      return;
    }
    if (rotatePracticeActive) {
      coachStepLabel.textContent = "Rotation Practice";
      coachTitle.textContent = "Rotate Ring 2 to 0°";
      coachBody.textContent = "Use ⟲ Ring Left / Ring Right ⟳ buttons (or A / D, ← / →) to rotate Ring 2 counter-clockwise (⟲) to 0°.";
      rotCCWBtn.classList.add("hud-highlight");
      rotCWBtn.classList.add("hud-highlight");
      coachNextBtn.style.display = "none";
      tutorialCoachmark.classList.remove("hidden");
      return;
    }
    if (shardPracticeActive) {
      const shEl = selectedShard ? ringStates[selectedShard.ringIdx].elements[selectedShard.localSector] : null;
      const orient = shEl ? (shEl.type === "mirrorCW" ? "/ (CW)" : "\\ (CCW)") : "";
      coachStepLabel.textContent = "Shard Practice";
      coachTitle.textContent = "Rotate Symmetry Shard";
      coachBody.textContent = `Current orientation: ${orient}. Click ◈ Rotate Shard (or press Space / E) to align it to / (CW).`;
      rotShardBtn.classList.add("hud-highlight");
      coachNextBtn.style.display = "none";
      tutorialCoachmark.classList.remove("hidden");
      return;
    }
    if (coachStepIdx < 0 || coachStepIdx >= COACH_STEPS.length) {
      tutorialCoachmark.classList.add("hidden");
      return;
    }
    coachNextBtn.style.display = "inline-block";
    const step = COACH_STEPS[coachStepIdx];
    coachStepLabel.textContent = `${coachStepIdx + 1} / ${COACH_STEPS.length}`;
    coachTitle.textContent = step.title;
    coachBody.textContent = step.body;
    coachNextBtn.textContent = coachStepIdx === COACH_STEPS.length - 1 ? "Practice Rings" : "Next";
    if (step.hudEl) {
      const targetEl = step.hudEl();
      if (targetEl) targetEl.classList.add("hud-highlight");
    }
    tutorialCoachmark.classList.remove("hidden");
  }

  function checkRingPractice(ringIdx) {
    if (!isTutorialMode || ringPracticeStep < 0) return;
    if (ringIdx === ringPracticeStep) {
      playTone(520, 0.08, "sine", 0.07);
      ringPracticeStep += 1;
      if (ringPracticeStep >= 3) {
        ringPracticeStep = -1;
        rotatePracticeActive = true;
        selectedRing = 1;
        updateHUD();
      }
      updateCoachmark();
    }
  }

  const TUTORIAL_LEVEL = {
    name: "Interactive Tutorial",
    sectors: 6,
    maxMoves: 99,
    joltConfig: null,
    hint: "Tutorial: Complete each interactive task below.",
    emitters: [{ pos: "outer", sector: 0, dir: "in", color: "blue" }],
    targets: [{ pos: "core", sector: 1, color: "blue" }],
    rings: [
      { initialRotation: 0, elements: { 0: { type: "block" } } },
      { initialRotation: 1, elements: { 0: { type: "mirrorCCW" }, 1: { type: "mirrorCW" } } },
      { initialRotation: 0, elements: {} },
    ],
  };

  function activeLevel() {
    return isTutorialMode ? TUTORIAL_LEVEL : LEVELS[currentLevelIdx];
  }
  let beams = []; // Computed ray segments for rendering
  let litTargets = new Set();
  let pulseTime = 0;
  let selectedShard = null; // { ringIdx, localSector }
  let draggingShard = null; // { ringIdx, localSector, el, x, y, hoverRing, hoverLocalSector }
  let draggingNode = null; // { targetIdx, node, x, y, hoverSector }
  let warningTimer = null;

  // External Jolt State
  let joltTimerMs = 0;
  let nextJoltIntervalMs = 9000;
  let joltWarnActive = false;
  let joltNextDir = 1; // 1 = right, -1 = left
  let joltTiltOffset = 0;
  let lastFrameTime = 0;

  function showWarning(msg, countAsFailure = false) {
    warningBanner.textContent = `⚠ ${msg}`;
    warningBanner.classList.remove("hidden");
    playTone(180, 0.14, "sawtooth", 0.07);
    if (warningTimer) clearTimeout(warningTimer);
    warningTimer = setTimeout(() => {
      warningBanner.classList.add("hidden");
    }, 2400);
    if (countAsFailure && gameState === "gameplay") {
      failures += 1;
      if (failures >= MAX_FAILURES) {
        setState("gameover");
      }
    }
  }

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  // Prevent two identically charged nodes from occupying the same rail simultaneously
  function enforceUniqueRailCharges(lvl) {
    const seen = new Set();
    return lvl.targets.filter((t) => {
      const key = `${t.sector}:${t.color}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function loadTutorial() {
    isTutorialMode = true;
    moves = 0;
    failures = 0;
    selectedRing = 1;
    selectedShard = { ringIdx: 1, localSector: 0 };
    draggingShard = null;
    draggingNode = null;
    tutorialTasks = { ringRotated: false, shardRotated: false };
    coachStepIdx = 0;
    ringPracticeStep = -1;
    rotatePracticeActive = false;
    shardPracticeActive = false;
    joltTimerMs = 0;
    joltWarnActive = false;
    joltTiltOffset = 0;
    ringStates = TUTORIAL_LEVEL.rings.map((r) => ({
      rotation: r.initialRotation,
      visualAngle: (r.initialRotation * Math.PI * 2) / TUTORIAL_LEVEL.sectors,
      elements: JSON.parse(JSON.stringify(r.elements)),
    }));
    updateLevelButtons();
    recomputeRays();
    updateHUD();
    updateCoachmark();
  }

  function loadLevel(idx) {
    isTutorialMode = false;
    coachStepIdx = -1;
    ringPracticeStep = -1;
    rotatePracticeActive = false;
    shardPracticeActive = false;
    updateCoachmark();
    currentLevelIdx = idx;
    const lvl = LEVELS[idx];
    lvl.targets = enforceUniqueRailCharges(lvl);
    moves = 0;
    failures = 0;
    selectedRing = 0;
    selectedShard = null;
    draggingShard = null;
    draggingNode = null;
    joltTimerMs = 0;
    nextJoltIntervalMs = lvl.joltConfig ? lvl.joltConfig.intervalMs : 9000;
    joltWarnActive = false;
    joltNextDir = 1;
    joltTiltOffset = 0;
    ringStates = lvl.rings.map((r) => ({
      rotation: r.initialRotation,
      visualAngle: (r.initialRotation * Math.PI * 2) / lvl.sectors,
      elements: JSON.parse(JSON.stringify(r.elements)),
    }));

    levelHintEl.textContent = lvl.hint;
    updateLevelButtons();
    recomputeRays();
    updateHUD();
  }

  function updateLevelButtons() {
    const labels = ["L1 Easy", "L2 Medium", "L3 Hard"];
    const cardLabels = ["Level 1 · Easy", "Level 2 · Medium", "Level 3 · Hard"];
    levelBtns.forEach((btn, idx) => {
      const unlocked = unlockedLevels.has(idx);
      btn.disabled = !unlocked;
      btn.classList.toggle("locked", !unlocked);
      btn.classList.toggle("active", idx === currentLevelIdx);
      btn.classList.toggle("completed", completedLevels.has(idx));
      btn.textContent = unlocked ? labels[idx] : `${labels[idx]} 🔒`;
    });
    levelSelectCards.forEach((card, idx) => {
      const unlocked = unlockedLevels.has(idx);
      card.disabled = !unlocked;
      card.classList.toggle("locked", !unlocked);
      const numEl = card.querySelector(".ls-num");
      if (numEl) {
        numEl.textContent = unlocked ? cardLabels[idx] : `${cardLabels[idx]} 🔒`;
      }
    });
  }

  function computePlatformStability() {
    const lvl = LEVELS[currentLevelIdx];
    // Measure how close all rings are to aligned equilibrium (0)
    let totalOffset = 0;
    ringStates.forEach((rs) => {
      const dist = Math.min(rs.rotation, lvl.sectors - rs.rotation);
      totalOffset += dist;
    });
    const maxOffset = ringStates.length * (lvl.sectors / 2);
    const ratio = maxOffset > 0 ? 1 - totalOffset / maxOffset : 1;
    const stabilityPct = Math.max(0, Math.min(100, Math.round(ratio * 100)));
    // Signed tilt angle in degrees (-25° to +25°)
    const signedTilt = ringStates.reduce((acc, rs, idx) => {
      const half = lvl.sectors / 2;
      const d = rs.rotation <= half ? rs.rotation : rs.rotation - lvl.sectors;
      return acc + d * (idx % 2 === 0 ? 1 : -1);
    }, 0);
    const platformTiltDeg = Math.max(-25, Math.min(25, signedTilt * 4 + joltTiltOffset));
    return { stabilityPct, platformTiltDeg };
  }

  function updateHUD() {
    const lvl = activeLevel();
    const deg = Math.round((ringStates[selectedRing].rotation * 360) / lvl.sectors);
    const { stabilityPct, platformTiltDeg } = computePlatformStability();
    const stabilityColor = stabilityPct >= 75 ? "#38e59b" : stabilityPct >= 45 ? "#ffd166" : "#ff4d6d";

    levelDisplayEl.textContent = isTutorialMode ? "Tutorial" : `${currentLevelIdx + 1} / ${LEVELS.length}`;
    angleDisplayEl.textContent = `${deg}°`;
    stabilityDisplayEl.textContent = `${stabilityPct}%`;
    stabilityDisplayEl.style.color = stabilityColor;
    stabilityFillEl.style.width = `${stabilityPct}%`;
    stabilityFillEl.style.backgroundColor = stabilityColor;

    // Status message: Stable, Misaligned, or Platform Tilting
    const rot = ringStates[selectedRing].rotation;
    if (Math.abs(joltTiltOffset) > 1.5 || Math.abs(platformTiltDeg) > 10) {
      alignmentDisplayEl.textContent = "Platform Tilting";
      alignmentDisplayEl.style.color = "#ff4d6d";
    } else if (rot === 0 && stabilityPct >= 75) {
      alignmentDisplayEl.textContent = "Stable";
      alignmentDisplayEl.style.color = "#38e59b";
    } else {
      const dirHint = rot === 0 ? "" : rot <= lvl.sectors / 2 ? " ⟲" : " ⟳";
      alignmentDisplayEl.textContent = `Misaligned${dirHint}`;
      alignmentDisplayEl.style.color = "#ffd166";
    }

    // Node charges display
    nodeChargesDisplayEl.innerHTML = lvl.targets
      .map((t, idx) => {
        const col = COLORS[t.color] || "#ffffff";
        const sym = NODE_SYMBOLS[t.color] || "●";
        const litClass = litTargets.has(idx) ? "lit" : "";
        return `<span class="charge-pill ${litClass}" style="color:${col}">${sym}</span>`;
      })
      .join("");

    moveCountEl.textContent = `${moves} / ${lvl.maxMoves}`;
    gemCountEl.textContent = `${litTargets.size} / ${lvl.targets.length}`;
    selectedRingLabel.textContent = `Ring ${selectedRing + 1}`;

    if (isTutorialMode) {
      const t1 = tutorialTasks.ringRotated ? "✓" : "○";
      const t2 = tutorialTasks.shardRotated ? "✓" : "○";
      const t3 = litTargets.size === lvl.targets.length && stabilityPct >= 75 ? "✓" : "○";
      levelHintEl.textContent = `Interactive Tutorial: [${t1}] Rotate Ring (A/D) · [${t2}] Rotate Shard (Space/E) · [${t3}] Light Node & Stabilize (≥75%)`;
    } else {
      levelHintEl.textContent = lvl.hint;
    }
  }

  function rotateRing(ringIdx, delta) {
    if (gameState !== "gameplay") return;
    const lvl = activeLevel();
    if (ringIdx < 0 || ringIdx >= lvl.rings.length) return;
    ringStates[ringIdx].rotation = mod(ringStates[ringIdx].rotation + delta, lvl.sectors);
    moves += 1;
    if (isTutorialMode) {
      tutorialTasks.ringRotated = true;
      if (rotatePracticeActive && ringIdx === 1 && ringStates[1].rotation === 0) {
        rotatePracticeActive = false;
        shardPracticeActive = true;
        selectedShard = { ringIdx: 1, localSector: 0 };
        coachTitle.textContent = "✓ Target Position Reached!";
        coachBody.textContent = "Ring 2 is aligned at 0°. Now let's practice rotating the symmetry shard!";
        setTimeout(() => updateCoachmark(), 1600);
      }
    }
    playRotateSound(delta);
    recomputeRays();
    updateHUD();
    checkWinOrGameOver();
  }

  function checkWinOrGameOver() {
    const lvl = activeLevel();
    const { stabilityPct } = computePlatformStability();
    if (isTutorialMode) {
      if (
        tutorialTasks.ringRotated &&
        tutorialTasks.shardRotated &&
        litTargets.size === lvl.targets.length &&
        stabilityPct >= 75
      ) {
        playWinSound();
        winTitle.textContent = "Tutorial Completed!";
        winSubtitle.textContent = "You're ready for Level 1 (Easy).";
        winMoves.textContent = String(moves);
        nextBtn.textContent = "Play Level 1";
        nextBtn.style.display = "inline-block";
        setTimeout(() => setState("victory"), 280);
      }
      return;
    }
    const symmetryAligned =
      currentLevelIdx === 0 || ringStates.every((rs) => rs.rotation === 0);
    if (litTargets.size === lvl.targets.length && stabilityPct >= 75 && symmetryAligned) {
      completedLevels.add(currentLevelIdx);
      if (currentLevelIdx + 1 < LEVELS.length) {
        unlockedLevels.add(currentLevelIdx + 1);
      }
      updateLevelButtons();
      playWinSound();

      winMoves.textContent = String(moves);
      if (currentLevelIdx < LEVELS.length - 1) {
        winTitle.textContent = `Level ${currentLevelIdx + 1} Complete`;
        winSubtitle.textContent = `${lvl.name} — All nodes charged & platform stabilized (${stabilityPct}%).`;
        nextBtn.textContent = "Next Level";
        nextBtn.style.display = "inline-block";
        setTimeout(() => {
          setState("victory");
        }, 280);
      } else {
        completedMovesEl.textContent = String(moves);
        setTimeout(() => {
          setState("completed");
        }, 280);
      }
    } else if (moves >= lvl.maxMoves || failures >= MAX_FAILURES) {
      setState("gameover");
    }
  }

  // --- Discrete Sector-Grid Ray Tracer ---
  function getElementAt(ringIdx, worldSector) {
    const lvl = LEVELS[currentLevelIdx];
    const rot = ringStates[ringIdx].rotation;
    const localSector = mod(worldSector - rot, lvl.sectors);
    return ringStates[ringIdx].elements[localSector] || null;
  }

  function recomputeRays() {
    const lvl = LEVELS[currentLevelIdx];
    beams = [];
    litTargets = new Set();

    const queue = [];
    const visited = new Set();

    lvl.emitters.forEach((em) => {
      const startRing = em.pos === "outer" ? lvl.rings.length - 1 : 0;
      queue.push({
        fromPos: em.pos,
        ring: startRing,
        sector: em.sector,
        dir: em.dir,
        color: em.color,
      });
    });

    let safety = 0;
    while (queue.length > 0 && safety < 250) {
      safety++;
      const ray = queue.shift();
      const key = `${ray.ring}:${ray.sector}:${ray.dir}:${ray.color}`;
      if (visited.has(key)) continue;
      visited.add(key);

      // Record visual segment entering this cell
      beams.push({
        fromPos: ray.fromPos,
        ring: ray.ring,
        sector: ray.sector,
        dir: ray.dir,
        color: ray.color,
      });

      const el = getElementAt(ray.ring, ray.sector);
      let nextDirs = [];
      let nextColor = ray.color;

      if (!el || el.type === "pass") {
        nextDirs = [ray.dir];
      } else if (el.type === "block") {
        nextDirs = [];
      } else if (el.type === "tint") {
        nextColor = el.color;
        nextDirs = [ray.dir];
      } else if (el.type === "mirrorCW") {
        if (ray.dir === "in") nextDirs = ["cw"];
        else if (ray.dir === "cw") nextDirs = ["in"];
        else if (ray.dir === "out") nextDirs = ["ccw"];
        else if (ray.dir === "ccw") nextDirs = ["out"];
      } else if (el.type === "mirrorCCW") {
        if (ray.dir === "in") nextDirs = ["ccw"];
        else if (ray.dir === "ccw") nextDirs = ["in"];
        else if (ray.dir === "out") nextDirs = ["cw"];
        else if (ray.dir === "cw") nextDirs = ["out"];
      } else if (el.type === "split") {
        if (ray.dir === "in" || ray.dir === "out") {
          nextDirs = ["cw", "ccw"];
        } else {
          nextDirs = [ray.dir];
        }
      }

      for (const nd of nextDirs) {
        let nr = ray.ring;
        let ns = ray.sector;
        let fromPos = `ring:${ray.ring}`;

        if (nd === "in") nr -= 1;
        else if (nd === "out") nr += 1;
        else if (nd === "cw") ns = mod(ns + 1, lvl.sectors);
        else if (nd === "ccw") ns = mod(ns - 1, lvl.sectors);

        if (nr < 0) {
          // Hit Core
          beams.push({
            fromPos: `ring:${ray.ring}`,
            toPos: "core",
            sector: ns,
            color: nextColor,
          });
          lvl.targets.forEach((t, idx) => {
            if (t.pos === "core" && t.sector === ns && (t.color === "any" || t.color === nextColor)) {
              litTargets.add(idx);
            }
          });
        } else if (nr >= lvl.rings.length) {
          // Hit Outer Frame
          beams.push({
            fromPos: `ring:${ray.ring}`,
            toPos: "outer",
            sector: ns,
            color: nextColor,
          });
          lvl.targets.forEach((t, idx) => {
            if (t.pos === "outer" && t.sector === ns && (t.color === "any" || t.color === nextColor)) {
              litTargets.add(idx);
            }
          });
        } else {
          queue.push({
            fromPos,
            ring: nr,
            sector: ns,
            dir: nd,
            color: nextColor,
          });
        }
      }
    }
  }

  // --- Geometry Helpers ---
  function getRingRadii(lvl) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const maxR = Math.min(cx, cy) - 56;
    const coreR = 76;
    const ringCount = lvl.rings.length;
    const step = (maxR - coreR) / ringCount;
    const radii = [];
    for (let i = 0; i < ringCount; i++) {
      const inner = coreR + i * step + 5;
      const outer = coreR + (i + 1) * step - 5;
      radii.push({ inner, outer, mid: (inner + outer) / 2 });
    }
    return { cx, cy, coreR, maxR, radii };
  }

  function sectorAngle(sector, sectors) {
    return (sector * Math.PI * 2) / sectors - Math.PI / 2;
  }

  function polarToXY(cx, cy, r, angle) {
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  }

  // --- Rendering ---
  function draw(timestamp) {
    const dt = lastFrameTime ? Math.min(100, timestamp - lastFrameTime) : 16;
    lastFrameTime = timestamp;
    pulseTime = timestamp * 0.003;
    const lvl = LEVELS[currentLevelIdx];

    // Update External Jolts during gameplay (unpredictable but fair with pre-jolt warning)
    if (gameState === "gameplay" && lvl.joltConfig) {
      const jc = lvl.joltConfig;
      joltTimerMs += dt;
      if (!joltWarnActive && joltTimerMs >= nextJoltIntervalMs - jc.warnMs) {
        joltWarnActive = true;
        joltNextDir = Math.random() < 0.5 ? -1 : 1;
        showWarning(`External Jolt Incoming (${joltNextDir < 0 ? "◀ Left" : "Right ▶"})!`);
      }
      if (joltTimerMs >= nextJoltIntervalMs) {
        joltTimerMs = 0;
        joltWarnActive = false;
        nextJoltIntervalMs = jc.intervalMs + Math.round((Math.random() - 0.5) * 1800);
        joltTiltOffset = joltNextDir * jc.strength;
        playTone(110, 0.18, "triangle", 0.1);
      }
      // Smoothly decay jolt tilt back toward 0
      joltTiltOffset *= 0.96;
      if (Math.abs(joltTiltOffset) < 0.1) joltTiltOffset = 0;
    }
    const { cx, cy, coreR, maxR, radii } = getRingRadii(lvl);

    // Smoothly interpolate visualAngle toward target rotation
    ringStates.forEach((rs) => {
      const targetAngle = (rs.rotation * Math.PI * 2) / lvl.sectors;
      let diff = targetAngle - rs.visualAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rs.visualAngle += diff * 0.22;
    });

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // --- Stained-Glass Rose Window Backdrop ---
    const stainedPalette = [
      "rgba(78, 242, 255, 0.10)",
      "rgba(255, 92, 225, 0.10)",
      "rgba(255, 209, 102, 0.10)",
      "rgba(120, 92, 255, 0.11)",
      "rgba(64, 224, 168, 0.10)",
    ];

    // Outer rose-window stone/brass bezel & degree ticks
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, maxR + 36, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 209, 102, 0.35)";
    ctx.lineWidth = 3;
    ctx.stroke();

    for (let t = 0; t < 72; t++) {
      const ta = (t * Math.PI * 2) / 72;
      const isMajor = t % 6 === 0;
      const p1 = polarToXY(cx, cy, maxR + (isMajor ? 24 : 29), ta);
      const p2 = polarToXY(cx, cy, maxR + 36, ta);
      ctx.strokeStyle = isMajor ? "rgba(255, 209, 102, 0.65)" : "rgba(255, 209, 102, 0.22)";
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    ctx.restore();

    // Stained-glass petal wedges & kaleidoscope tracery
    ctx.save();
    const wedgeStep = (Math.PI * 2) / lvl.sectors;
    for (let s = 0; s < lvl.sectors; s++) {
      const a0 = sectorAngle(s - 0.5, lvl.sectors);
      const a1 = sectorAngle(s + 0.5, lvl.sectors);
      const aMid = (a0 + a1) / 2;

      // Colored stained-glass sector fill
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR + 22, a0, a1);
      ctx.closePath();
      ctx.fillStyle = stainedPalette[s % stainedPalette.length];
      ctx.fill();

      // Gothic rose-window arch petal near outer rim
      const archTip = polarToXY(cx, cy, maxR + 18, aMid);
      const archL = polarToXY(cx, cy, maxR - 14, a0 + wedgeStep * 0.12);
      const archR = polarToXY(cx, cy, maxR - 14, a1 - wedgeStep * 0.12);
      ctx.beginPath();
      ctx.moveTo(archL.x, archL.y);
      ctx.quadraticCurveTo(archTip.x, archTip.y, archR.x, archR.y);
      ctx.strokeStyle = "rgba(255, 209, 102, 0.22)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Radial lead-came divider
      const p1 = polarToXY(cx, cy, coreR, aMid);
      const p2 = polarToXY(cx, cy, maxR + 24, aMid);
      ctx.strokeStyle = "rgba(255, 209, 102, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    ctx.restore();

    // Draw Rings with Glowing Rails & Gyroscope Gimbal Markers
    lvl.rings.forEach((ring, rIdx) => {
      const { inner, outer, mid } = radii[rIdx];
      const isSelected = rIdx === selectedRing;
      const rotAngle = ringStates[rIdx].visualAngle;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, outer, 0, Math.PI * 2);
      ctx.arc(cx, cy, inner, 0, Math.PI * 2, true);
      ctx.fillStyle = isSelected ? "rgba(78, 242, 255, 0.11)" : "rgba(255, 255, 255, 0.03)";
      ctx.fill();

      // Glowing rail tracks
      ctx.shadowColor = isSelected ? "#4ef2ff" : "#ffd166";
      ctx.shadowBlur = isSelected ? 14 : 5;
      ctx.lineWidth = isSelected ? 2.8 : 1.4;
      ctx.strokeStyle = isSelected ? "rgba(78, 242, 255, 0.88)" : "rgba(255, 209, 102, 0.36)";
      ctx.beginPath();
      ctx.arc(cx, cy, outer, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, inner, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Draw sector dividers & geometric diamond accents on ring
      for (let s = 0; s < lvl.sectors; s++) {
        const a = sectorAngle(s + 0.5, lvl.sectors) + rotAngle;
        const p1 = polarToXY(cx, cy, inner, a);
        const p2 = polarToXY(cx, cy, outer, a);
        ctx.strokeStyle = "rgba(255, 209, 102, 0.2)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // Gyroscope cardinal gimbal nodes on the ring
      for (let g = 0; g < 4; g++) {
        const ga = rotAngle + (g * Math.PI) / 2;
        const gp = polarToXY(cx, cy, outer, ga);
        ctx.fillStyle = isSelected ? "#4ef2ff" : "#ffd166";
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw ring elements
      Object.entries(ringStates[rIdx].elements).forEach(([localSecStr, el]) => {
        const localSec = Number(localSecStr);
        if (draggingShard && draggingShard.ringIdx === rIdx && draggingShard.localSector === localSec) {
          return; // Rendered at pointer while dragging
        }
        const a = sectorAngle(localSec, lvl.sectors) + rotAngle;
        const pos = polarToXY(cx, cy, mid, a);
        const isShardSelected =
          selectedShard && selectedShard.ringIdx === rIdx && selectedShard.localSector === localSec;
        drawElement(pos.x, pos.y, a, el, isShardSelected);
      });
      ctx.restore();
    });

    // Draw Dragging Shard Ghost & Target Slot Highlight
    if (draggingShard) {
      if (draggingShard.hoverRing !== null && draggingShard.hoverLocalSector !== null) {
        const hr = draggingShard.hoverRing;
        const hs = draggingShard.hoverLocalSector;
        const ha = sectorAngle(hs, lvl.sectors) + ringStates[hr].visualAngle;
        const hp = polarToXY(cx, cy, radii[hr].mid, ha);
        const occupied = Boolean(ringStates[hr].elements[hs]);
        ctx.save();
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 18, 0, Math.PI * 2);
        ctx.strokeStyle = occupied ? "#ff5ce1" : "#4ef2ff";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.restore();
      }
      drawElement(draggingShard.x, draggingShard.y, 0, draggingShard.el, true);
    }

    // Draw Rose Window Fixed Symmetry Axes & Active Ring Symmetry Axis
    ctx.save();
    // Fixed rose-window vertical & horizontal symmetry axes
    ctx.strokeStyle = "rgba(255, 209, 102, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, cy - maxR - 26);
    ctx.lineTo(cx, cy + maxR + 26);
    ctx.moveTo(cx - maxR - 26, cy);
    ctx.lineTo(cx + maxR + 26, cy);
    ctx.stroke();

    // Active ring's symmetry axis (glows green when aligned, magenta when misaligned)
    const isAxisAligned = ringStates[selectedRing].rotation === 0;
    const axisAngle = ringStates[selectedRing].visualAngle - Math.PI / 2;
    const ax1 = polarToXY(cx, cy, maxR + 14, axisAngle);
    const ax2 = polarToXY(cx, cy, maxR + 14, axisAngle + Math.PI);
    ctx.setLineDash([]);
    ctx.strokeStyle = isAxisAligned ? "rgba(56, 229, 155, 0.65)" : "rgba(255, 92, 225, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ax1.x, ax1.y);
    ctx.lineTo(ax2.x, ax2.y);
    ctx.stroke();
    ctx.restore();

    // Draw Core Symmetry-Shard Gyroscope
    const activeGyroAngle = ringStates[selectedRing].visualAngle;
    const activeDeg = Math.round(mod((activeGyroAngle * 180) / Math.PI, 360));
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, coreR - 4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(16, 12, 34, 0.94)";
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "rgba(255, 209, 102, 0.65)";
    ctx.stroke();

    // Central rotating symmetry-shard gyroscope blades
    const shardCount = lvl.sectors;
    const shardColors = ["#4ef2ff", "#ff5ce1", "#ffd166"];
    for (let i = 0; i < shardCount; i++) {
      const sa = sectorAngle(i, shardCount) + activeGyroAngle;
      const tip = polarToXY(cx, cy, coreR - 14, sa);
      const left = polarToXY(cx, cy, 18, sa - 0.22);
      const right = polarToXY(cx, cy, 18, sa + 0.22);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(left.x, left.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.lineTo(right.x, right.y);
      ctx.closePath();
      ctx.fillStyle = shardColors[i % shardColors.length];
      ctx.globalAlpha = 0.24;
      ctx.fill();
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = shardColors[i % shardColors.length];
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Hub degree readout
    ctx.fillStyle = "rgba(12, 10, 26, 0.9)";
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#eef3ff";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${activeDeg}°`, cx, cy);
    ctx.restore();

    // Visible Colored Node Rails (connecting outer emitters & core nodes)
    ctx.save();
    lvl.targets.forEach((t) => {
      const a = sectorAngle(t.sector, lvl.sectors);
      const pNode = polarToXY(cx, cy, t.pos === "core" ? coreR - 22 : maxR + 22, a);
      const pRim = polarToXY(cx, cy, t.pos === "core" ? radii[0].inner : radii[lvl.rings.length - 1].outer, a);
      ctx.strokeStyle = COLORS[t.color] || "#ffffff";
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pNode.x, pNode.y);
      ctx.lineTo(pRim.x, pRim.y);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.restore();

    // Draw Light Beams (additive glow)
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    beams.forEach((b) => {
      const col = COLORS[b.color] || "#ffffff";
      let p1, p2;
      const a = sectorAngle(b.sector, lvl.sectors);

      if (b.toPos === "core") {
        p1 = polarToXY(cx, cy, radii[0].mid, a);
        p2 = polarToXY(cx, cy, coreR - 18, a);
      } else if (b.toPos === "outer") {
        p1 = polarToXY(cx, cy, radii[lvl.rings.length - 1].mid, a);
        p2 = polarToXY(cx, cy, maxR + 22, a);
      } else {
        const rMid = radii[b.ring].mid;
        p2 = polarToXY(cx, cy, rMid, a);
        if (b.fromPos === "outer") {
          p1 = polarToXY(cx, cy, maxR + 22, a);
        } else if (b.fromPos === "core") {
          p1 = polarToXY(cx, cy, coreR - 18, a);
        } else {
          const prevRing = Number(b.fromPos.split(":")[1]);
          if (prevRing !== b.ring) {
            p1 = polarToXY(cx, cy, radii[prevRing].mid, a);
          } else {
            const prevSec = b.dir === "cw" ? mod(b.sector - 1, lvl.sectors) : mod(b.sector + 1, lvl.sectors);
            const prevA = sectorAngle(prevSec, lvl.sectors);
            p1 = polarToXY(cx, cy, rMid, prevA);
          }
        }
      }

      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });
    ctx.restore();

    // Draw Emitters
    lvl.emitters.forEach((em) => {
      const a = sectorAngle(em.sector, lvl.sectors);
      const r = em.pos === "outer" ? maxR + 22 : coreR - 18;
      const p = polarToXY(cx, cy, r, a);
      const col = COLORS[em.color];

      ctx.save();
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });

    // Draw Target Receptors (Charged Nodes with Color + Symbol)
    lvl.targets.forEach((t, idx) => {
      if (draggingNode && draggingNode.targetIdx === idx) return;
      const a = sectorAngle(t.sector, lvl.sectors);
      const r = t.pos === "core" ? coreR - 22 : maxR + 22;
      const p = polarToXY(cx, cy, r, a);
      const col = COLORS[t.color] || "#ffffff";
      const sym = NODE_SYMBOLS[t.color] || "●";
      const isLit = litTargets.has(idx);
      const scale = isLit ? 1 + Math.sin(pulseTime * 2) * 0.1 : 1;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(scale, scale);

      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fillStyle = isLit ? col : "rgba(15, 20, 38, 0.92)";
      ctx.shadowColor = col;
      ctx.shadowBlur = isLit ? 20 : 4;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = col;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = isLit ? "#090714" : col;
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sym, 0, 1);
      ctx.restore();
    });

    // Draw Tilting Balance Platform(s) & Stability Zone at bottom of stage
    const { stabilityPct, platformTiltDeg } = computePlatformStability();
    const platCount = currentLevelIdx === 0 ? 1 : currentLevelIdx === 1 ? 2 : 3;
    const platPositions =
      platCount === 1
        ? [cx]
        : platCount === 2
        ? [cx - 130, cx + 130]
        : [cx - 180, cx, cx + 180];
    const platY = canvas.height - 26;
    const inZone = stabilityPct >= 75;

    platPositions.forEach((platX, pIdx) => {
      const localTilt = pIdx % 2 === 0 ? platformTiltDeg : -platformTiltDeg * 0.85;
      ctx.save();
      ctx.fillStyle = "rgba(16, 12, 34, 0.85)";
      ctx.strokeStyle = "rgba(255, 209, 102, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(platX - 75, platY - 12, 150, 24, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = inZone ? "rgba(56, 229, 155, 0.32)" : "rgba(56, 229, 155, 0.16)";
      ctx.fillRect(platX - 24, platY - 9, 48, 18);

      ctx.translate(platX, platY);
      ctx.rotate((localTilt * Math.PI) / 180);
      ctx.strokeStyle = inZone ? "#38e59b" : "#ffd166";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-50, 0);
      ctx.lineTo(50, 0);
      ctx.stroke();
      ctx.fillStyle = "#4ef2ff";
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Pre-jolt warning indicator next to platform
    if (joltWarnActive && gameState === "gameplay") {
      ctx.save();
      ctx.fillStyle = Math.sin(pulseTime * 8) > 0 ? "#ff4d6d" : "#ffd166";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        joltNextDir < 0 ? "◀ JOLT" : "JOLT ▶",
        cx + (joltNextDir < 0 ? -240 : 240),
        platY + 4
      );
      ctx.restore();
    }

    // Draw Dragging Node Ghost & Target Rail Slot
    if (draggingNode) {
      if (draggingNode.hoverSector !== null) {
        const ha = sectorAngle(draggingNode.hoverSector, lvl.sectors);
        const hp = polarToXY(cx, cy, coreR - 22, ha);
        const conflict = checkNodePlacement(draggingNode.targetIdx, draggingNode.hoverSector);
        ctx.save();
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 16, 0, Math.PI * 2);
        ctx.strokeStyle = conflict ? "#ff4d6d" : "#38e59b";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.restore();
      }
      const col = COLORS[draggingNode.node.color] || "#ffffff";
      const sym = NODE_SYMBOLS[draggingNode.node.color] || "●";
      ctx.save();
      ctx.translate(draggingNode.x, draggingNode.y);
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = "#090714";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sym, 0, 1);
      ctx.restore();
    }

    requestAnimationFrame(draw);
  }

  function drawElement(x, y, angle, el, isSelected = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    if (isSelected) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffd166";
      ctx.shadowColor = "#ffd166";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    if (el.type === "block") {
      ctx.fillStyle = "#5c4a2e";
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(-12, -8, 24, 16);
      ctx.fill();
      ctx.stroke();
    } else if (el.type === "mirrorCW" || el.type === "mirrorCCW") {
      const tilt = el.type === "mirrorCW" ? Math.PI / 4 : -Math.PI / 4;
      ctx.rotate(tilt);
      ctx.strokeStyle = "#b8ecff";
      ctx.shadowColor = "#4ef2ff";
      ctx.shadowBlur = 8;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
    } else if (el.type === "split") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(12, 9);
      ctx.lineTo(-12, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (el.type === "tint") {
      const col = COLORS[el.color];
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  // --- Input Handling (Ring Clicks + Shard Drag/Reposition/Rotate) ---
  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      mx: (e.clientX - rect.left) * (canvas.width / rect.width),
      my: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function hitTestRingSector(mx, my) {
    const lvl = LEVELS[currentLevelIdx];
    const { cx, cy, radii } = getRingRadii(lvl);
    const dist = Math.hypot(mx - cx, my - cy);
    for (let i = 0; i < radii.length; i++) {
      if (dist >= radii[i].inner && dist <= radii[i].outer) {
        const rawAngle = Math.atan2(my - cy, mx - cx) + Math.PI / 2 - ringStates[i].visualAngle;
        const normAngle = mod(rawAngle, Math.PI * 2);
        const localSector = mod(Math.round((normAngle / (Math.PI * 2)) * lvl.sectors), lvl.sectors);
        return { ringIdx: i, localSector };
      }
    }
    return null;
  }

  function rotateSelectedShard() {
    if (gameState !== "gameplay" || !selectedShard) return;
    const el = ringStates[selectedShard.ringIdx].elements[selectedShard.localSector];
    if (!el) return;
    if (el.type === "mirrorCW") el.type = "mirrorCCW";
    else if (el.type === "mirrorCCW") el.type = "mirrorCW";
    else return;

    if (isTutorialMode) {
      tutorialTasks.shardRotated = true;
      if (shardPracticeActive && el.type === "mirrorCW") {
        shardPracticeActive = false;
        coachTitle.textContent = "✓ Shard Oriented (/ CW)!";
        coachBody.textContent = "Great! The beam now deflects into the blue node.";
        setTimeout(() => updateCoachmark(), 1600);
      }
    }
    playRotateSound(1);
    recomputeRays();
    updateHUD();
    checkWinOrGameOver();
  }

  function hitTestNode(mx, my) {
    const lvl = LEVELS[currentLevelIdx];
    const { cx, cy, coreR, maxR } = getRingRadii(lvl);
    for (let i = 0; i < lvl.targets.length; i++) {
      const t = lvl.targets[i];
      const a = sectorAngle(t.sector, lvl.sectors);
      const r = t.pos === "core" ? coreR - 22 : maxR + 22;
      const p = polarToXY(cx, cy, r, a);
      if (Math.hypot(mx - p.x, my - p.y) <= 16) {
        return i;
      }
    }
    return null;
  }

  function hitTestCoreRailSector(mx, my) {
    const lvl = LEVELS[currentLevelIdx];
    const { cx, cy, coreR } = getRingRadii(lvl);
    const dist = Math.hypot(mx - cx, my - cy);
    if (dist <= coreR + 8) {
      const rawAngle = Math.atan2(my - cy, mx - cx) + Math.PI / 2;
      const normAngle = mod(rawAngle, Math.PI * 2);
      return mod(Math.round((normAngle / (Math.PI * 2)) * lvl.sectors), lvl.sectors);
    }
    return null;
  }

  function checkNodePlacement(targetIdx, destSector) {
    const lvl = LEVELS[currentLevelIdx];
    const movingNode = lvl.targets[targetIdx];
    for (let i = 0; i < lvl.targets.length; i++) {
      if (i === targetIdx) continue;
      const other = lvl.targets[i];
      if (other.sector === destSector) {
        return "Rail Conflict: Slot occupied. Drag the node to an empty rail slot.";
      }
      if (other.color === movingNode.color && other.sector === destSector) {
        return "Rail Conflict: Identical charges cannot share a rail. Move to a different rail.";
      }
    }
    return null;
  }

  let pointerDownPos = null;

  canvas.addEventListener("mousedown", (e) => {
    if (gameState !== "gameplay") return;
    const { mx, my } = getCanvasCoords(e);
    pointerDownPos = { mx, my };

    const nodeIdx = hitTestNode(mx, my);
    if (nodeIdx !== null) {
      const lvl = LEVELS[currentLevelIdx];
      draggingNode = {
        targetIdx: nodeIdx,
        node: lvl.targets[nodeIdx],
        x: mx,
        y: my,
        hoverSector: lvl.targets[nodeIdx].sector,
      };
      return;
    }

    const hit = hitTestRingSector(mx, my);
    if (!hit) return;

    const el = ringStates[hit.ringIdx].elements[hit.localSector];
    if (el) {
      selectedShard = { ringIdx: hit.ringIdx, localSector: hit.localSector };
      if (currentLevelIdx === 0) {
        tutorialProgress.shardInteracted = true;
        updateHUD();
      }
      draggingShard = {
        ringIdx: hit.ringIdx,
        localSector: hit.localSector,
        el,
        x: mx,
        y: my,
        hoverRing: hit.ringIdx,
        hoverLocalSector: hit.localSector,
      };
    }
  });

  canvas.addEventListener("mousemove", (e) => {
    const { mx, my } = getCanvasCoords(e);
    if (draggingNode) {
      draggingNode.x = mx;
      draggingNode.y = my;
      draggingNode.hoverSector = hitTestCoreRailSector(mx, my);
      return;
    }
    if (!draggingShard) return;
    draggingShard.x = mx;
    draggingShard.y = my;
    const hit = hitTestRingSector(mx, my);
    if (hit) {
      draggingShard.hoverRing = hit.ringIdx;
      draggingShard.hoverLocalSector = hit.localSector;
    } else {
      draggingShard.hoverRing = null;
      draggingShard.hoverLocalSector = null;
    }
  });

  canvas.addEventListener("mouseup", (e) => {
    if (gameState !== "gameplay") {
      draggingShard = null;
      draggingNode = null;
      return;
    }
    const { mx, my } = getCanvasCoords(e);
    const movedDist = pointerDownPos ? Math.hypot(mx - pointerDownPos.mx, my - pointerDownPos.my) : 0;

    if (draggingNode) {
      const destSector = draggingNode.hoverSector;
      if (movedDist > 8 && destSector !== null && destSector !== draggingNode.node.sector) {
        const conflict = checkNodePlacement(draggingNode.targetIdx, destSector);
        if (conflict) {
          showWarning(conflict, true);
        } else {
          draggingNode.node.sector = destSector;
          playTone(520, 0.07, "sine", 0.07);
          recomputeRays();
          updateHUD();
          checkWinOrGameOver();
        }
      }
      draggingNode = null;
      return;
    }

    if (draggingShard) {
      const hr = draggingShard.hoverRing;
      const hs = draggingShard.hoverLocalSector;
      if (
        movedDist > 10 &&
        hr !== null &&
        hs !== null &&
        (hr !== draggingShard.ringIdx || hs !== draggingShard.localSector)
      ) {
        if (ringStates[hr].elements[hs]) {
          showWarning("Rail Conflict: That ring slot already holds a symmetry shard.", true);
        } else {
          delete ringStates[draggingShard.ringIdx].elements[draggingShard.localSector];
          ringStates[hr].elements[hs] = draggingShard.el;
          selectedShard = { ringIdx: hr, localSector: hs };
          selectedRing = hr;
          playTone(440, 0.07, "sine", 0.07);
          recomputeRays();
          updateHUD();
          checkWinOrGameOver();
        }
      }
      draggingShard = null;
      return;
    }

    if (movedDist <= 10) {
      const hit = hitTestRingSector(mx, my);
      if (hit) {
        if (selectedRing === hit.ringIdx) {
          rotateRing(hit.ringIdx, 1);
        } else {
          selectedRing = hit.ringIdx;
          checkRingPractice(hit.ringIdx);
          updateHUD();
        }
      }
    }
  });

  function cycleSelectedShard(step) {
    const shards = [];
    ringStates.forEach((rs, rIdx) => {
      Object.keys(rs.elements)
        .map(Number)
        .sort((a, b) => a - b)
        .forEach((localSector) => {
          shards.push({ ringIdx: rIdx, localSector });
        });
    });
    if (shards.length === 0) return;

    let curIdx = -1;
    if (selectedShard) {
      curIdx = shards.findIndex(
        (s) => s.ringIdx === selectedShard.ringIdx && s.localSector === selectedShard.localSector
      );
    }
    const nextIdx = mod(curIdx + step, shards.length);
    selectedShard = shards[nextIdx];
    selectedRing = selectedShard.ringIdx;
    if (currentLevelIdx === 0) tutorialProgress.shardInteracted = true;
    playTone(380, 0.05, "sine", 0.05);
    updateHUD();
  }

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
      e.preventDefault();
    }
    if (e.key === "Escape" || e.key === "p" || e.key === "P") {
      if (gameState === "gameplay") {
        setState("pause");
        return;
      } else if (gameState === "pause") {
        setState("gameplay");
        return;
      }
    }
    if (gameState !== "gameplay") return;

    const lvl = LEVELS[currentLevelIdx];
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      rotateRing(selectedRing, -1);
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      rotateRing(selectedRing, 1);
    } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      cycleSelectedShard(1);
    } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      cycleSelectedShard(-1);
    } else if (e.key === " " || e.key === "e" || e.key === "E") {
      rotateSelectedShard();
    } else if (["1", "2", "3"].includes(e.key)) {
      const idx = Number(e.key) - 1;
      if (idx < lvl.rings.length) {
        selectedRing = idx;
        checkRingPractice(idx);
        updateHUD();
      }
    } else if (e.key === "r" || e.key === "R") {
      loadLevel(currentLevelIdx);
    }
  });

  rotCCWBtn.addEventListener("click", () => rotateRing(selectedRing, -1));
  rotCWBtn.addEventListener("click", () => rotateRing(selectedRing, 1));
  rotShardBtn.addEventListener("click", rotateSelectedShard);
  resetBtn.addEventListener("click", () => {
    loadLevel(currentLevelIdx);
    setState("gameplay");
  });
  replayBtn.addEventListener("click", () => {
    loadLevel(currentLevelIdx);
    setState("gameplay");
  });
  winMenuBtn.addEventListener("click", () => setState("menu"));
  nextBtn.addEventListener("click", () => {
    const nextIdx = isTutorialMode ? 0 : (currentLevelIdx + 1) % LEVELS.length;
    loadLevel(nextIdx);
    setState("gameplay");
  });

  function toggleMute() {
    muted = !muted;
    muteBtn.textContent = muted ? "🔇" : "🔊";
    menuSoundBtn.textContent = muted ? "Sound: Off 🔇" : "Sound: On 🔊";
  }

  function setState(nextState) {
    gameState = nextState;
    mainMenuOverlay.classList.toggle("hidden", gameState !== "menu");
    instructionsOverlay.classList.toggle("hidden", gameState !== "instructions");
    levelSelectOverlay.classList.toggle("hidden", gameState !== "levels");
    pauseOverlay.classList.toggle("hidden", gameState !== "pause");
    winOverlay.classList.toggle("hidden", gameState !== "victory");
    gameOverOverlay.classList.toggle("hidden", gameState !== "gameover");
    gameCompletedOverlay.classList.toggle("hidden", gameState !== "completed");
  }

  muteBtn.addEventListener("click", toggleMute);
  menuSoundBtn.addEventListener("click", toggleMute);

  pauseBtn.addEventListener("click", () => {
    if (gameState === "gameplay") setState("pause");
    else if (gameState === "pause") setState("gameplay");
  });
  resumeBtn.addEventListener("click", () => setState("gameplay"));
  pauseRestartBtn.addEventListener("click", () => {
    loadLevel(currentLevelIdx);
    setState("gameplay");
  });
  pauseMenuBtn.addEventListener("click", () => setState("menu"));

  retryBtn.addEventListener("click", () => {
    loadLevel(currentLevelIdx);
    setState("gameplay");
  });
  gameOverMenuBtn.addEventListener("click", () => setState("menu"));

  playAgainBtn.addEventListener("click", () => {
    loadLevel(0);
    setState("gameplay");
  });
  completedLevelSelectBtn.addEventListener("click", () => setState("levels"));
  completedMenuBtn.addEventListener("click", () => setState("menu"));

  menuBtn.addEventListener("click", () => setState("menu"));
  playBtn.addEventListener("click", () => {
    loadLevel(currentLevelIdx);
    setState("gameplay");
  });
  tutorialBtn.addEventListener("click", () => {
    loadTutorial();
    setState("gameplay");
  });
  coachNextBtn.addEventListener("click", () => {
    if (coachStepIdx < COACH_STEPS.length - 1) {
      coachStepIdx += 1;
    } else {
      coachStepIdx = -1;
      ringPracticeStep = 0;
    }
    updateCoachmark();
  });
  instructionsBtn.addEventListener("click", () => setState("instructions"));
  instructionsBackBtn.addEventListener("click", () => setState("menu"));
  instructionsStartBtn.addEventListener("click", () => {
    loadLevel(currentLevelIdx);
    setState("gameplay");
  });
  levelSelectBtn.addEventListener("click", () => setState("levels"));
  levelSelectBackBtn.addEventListener("click", () => setState("menu"));

  levelSelectCards.forEach((card) => {
    card.addEventListener("click", () => {
      const idx = Number(card.dataset.level);
      if (!unlockedLevels.has(idx)) return;
      loadLevel(idx);
      setState("gameplay");
    });
  });

  levelBtns.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      if (!unlockedLevels.has(idx)) return;
      loadLevel(idx);
      setState("gameplay");
    });
  });

  // Start Game (Main Menu visible initially)
  loadLevel(0);
  setState("menu");
  requestAnimationFrame(draw);
})();
