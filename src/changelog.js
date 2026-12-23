export const CURRENT_VERSION = 'v3.0.0';

export const PATCH_NOTES = [
  {
    version: 'v3.0.0',
    title: 'YOU ARE THE BULLET',
    tag: 'MAJOR // OVERHAUL',
    changes: [
      'Rebuilt combat around unified Hold-to-Slow-Mo -> Aim -> Snap-Launch with the Breath Ring, HOT vs COLD momentum, and Head-On Clashes.',
      'Replaced the enemy roster with 12 new archetypes across Act I (Husk, Bastion, Fencer, Censor, Leech, Bell) and Act II (Thorn, Lodestone, Mirrorback, Slit Stalker, Pyre Runner, Weaver), plus reworked Arbiter Clash Core and Rift Warden Seam fights.',
      'Rebuilt the Fractured Monolith into 25 cohesive You-Are-The-Bullet plates across 5 sectors (Lung, Pulse, Rib, Vein, Debt) and streamlined Mutations to 30 Trigger-Family cards + 10 Cross-Family Duos.',
      'Replaced the physical 2-door exit with a Peglin-style branching Act Map (choose your connected route across Skirmish, Vault, Shrine, Black Market, and Boss nodes).',
    ],
  },
  {
    version: 'v2.8.1',
    title: 'ALTAR API & CACHE SYNC FIX',
    tag: 'FIX // ALTAR',
    changes: [
      'Fixed altarMgr.getState crash and bumped module cache-busters (?v=2.8.1) so Altar & Borrowed Pulse state load cleanly.',
    ],
  },
  {
    version: 'v2.8.0',
    title: 'THE BORROWED PULSE & ACT ARENA IDENTITIES',
    tag: 'ATMOSPHERE // ARENAS',
    changes: [
      'Added Act Visual Identities (Act I: The Drafting Floor, Act II: The Folded Press, Loop 3+: The Acid Bath) and Special Room overrides for Vault, Market, and Shrine rooms.',
      'Added Phase-Reactive Boss Arenas: Room 10 (The Guillotine Desk) with Y-tracking cutter needles & Phase 3 floor slashes, and Room 20 (The Misregister) with Slit Rails & Phase 2 off-register wall borders.',
      'Added Chamfered Cut, The Gutter, and Octagon Press arena footprints, plus BORROW: ON / OFF toggle in the Ink Altar and reactive Broker & Boss lines.',
    ],
  },
  {
    version: 'v2.7.3',
    title: 'VEX BULLET CAPTURE & RELEASE FIX',
    tag: 'FIX // VEX',
    changes: [
      'Fixed VEX leaving the bullet frozen on the floor (vx=0, vy=0, capturedBy still set) if killed while holding a bullet.',
      'Fixed VEX release with Twin Crown (bullet2) and ensured released bullets clear VEX radius cleanly for reliable Parrying.',
    ],
  },
  {
    version: 'v2.7.2',
    title: 'COLD OPEN DOOR, LIGHTNING HOOKS & DETONATOR MINES FIX',
    tag: 'FIX // TRIGGERS',
    changes: [
      'Fixed Room 0 Cold Open exit door not triggering on entry (fixed roomDoors.update argument order).',
      'Fixed VOLT lightning mutations & Thunderkeg/Midas Circuit synergies not firing (aliased spawnArcLightning -> spawnStaticBolt).',
      'Fixed Detonator Rally not detonating primed ember mines on Parry (aliased phantomMines -> mines).',
    ],
  },
  {
    version: 'v2.7.1',
    title: 'RED LEDGER DEBT, INDEX SCROLL FIX & COLD OPEN RIG FIX',
    tag: 'FIX // MARKET',
    changes: [
      'Fixed Room 0 Cold Open dummy rig crash (createEnemyRig signature mismatch).',
      'Fixed THE INDEX detail drawer clipping off-screen by constraining card height and scrolling the list & detail panes cleanly.',
      'Added Black Market Debt (Red Ledger): buy Market pedestals into negative Ink Shard debt (down to -60◆) at the cost of +1 aggressive Bounty Rusher per room until debt is repaid.',
    ],
  },
  {
    version: 'v2.7.0',
    title: 'ROOM 0 COLD OPEN & DISTINCT ARENA ARCHITECTURES',
    tag: 'ARENAS // ONBOARDING',
    changes: [
      'Added 15-Second Playable Cold Open (Room 0): first-time players drop into a silent arena with 1 dummy target (shoot -> bounce -> parry -> dash through the door) without tutorial popups.',
      'Added 4 Asymmetric Arena Footprints across Act I & II: Cross Vault, Choke Corridor, L-Bend, and Split Pillars.',
      'Added Void Cutouts: negative-space floor chasms that bullets and orbs fly over, enemies path around, and only Phase Dash can cross.',
      'Added persistent Wall Gouge scars stamped onto floorRT on every wall bounce alongside enemy ink splatters and Keg craters.',
    ],
  },
  {
    version: 'v2.6.0',
    title: '15 OVERHAULED SYNERGIES, PAIRWISE DUOS & THE INDEX',
    tag: 'SYNERGIES // INDEX',
    changes: [
      'Overhauled all 15 Cross-Family Synergies into room-warping payoffs: Tesla Cage, Thunderkeg, Railgun Parry, Midas Circuit, Short Circuit, Cluster Bomb, Bullet Mirage, Coin Shotgun, Hall of Mirrors, Detonator Rally, Shrapnel Pinata, Hellpress, Golden Guillotine, Phantom Duelist, and Blood Contract.',
      'Pairwise Duo Progression: Pick 1+2 unlocks Combo #1, Pick 3+4 unlocks Combo #2, Pick 5+6 unlocks Combo #3, and so on.',
      'Added THE INDEX (Title Screen, Draft ? INDEX, Pause Menu, or [TAB] mid-run) with 4 tabs: THIS RUN (Family pips & 1-AWAY tracker), MUTATIONS (60) with Family filter & search, SYNERGIES (15) with recipe status, and FAMILIES & GLOSSARY.',
    ],
  },
  {
    version: 'v2.5.0',
    title: '60 MUTATIONS, 6 INK FAMILIES & 15 CROSS-FAMILY DUOS',
    tag: 'BUILD // OVERHAUL',
    changes: [
      'Rebuilt the mutation pool into 6 Ink Families (10 mutations each = 60 total): VOLT, PRISM, PYRO, TEMPO, GREED, and HEX, each scaling Lv.1 -> Lv.2 -> Lv.3.',
      'Added Family Resonance (2 / 4 Set Bonuses) so stacking mutations in a Family triggers automatic passive set power.',
      'Expanded Duo Synergies from 9 to 15 Cross-Family Duos—one for every possible pair of Ink Families (Tesla Fence, Arc Barrel, Flash Step, Gold Conductor, Rift Coil, Glass Grenade, Mirror Parry, Diamond Dust, Folded Shatter, Ignition Rally, Blood Tax, Ashen Curse, High Roller, Blink Duelist, Forged Credit).',
      'Added Smart 3-Slot Draft weighting (Slot 1 Core/Upgrade, Slot 2 Duo Closer, Slot 3 Wildcard/Overprint) and Family Resonance display inside the Build Modal.',
    ],
  },
  {
    version: 'v2.4.1',
    title: 'SEAMLESS ACT I → ACT II TRANSITION & CACHE SYNC',
    tag: 'FIX // BOSS',
    changes: [
      'Beating Room 10 (The Arbiter) now flows straight into Room 11 (Act II) without interrupting the run with a Victory/Reset prompt.',
      'Victory screen now triggers after defeating The Rift Warden in Room 20.',
      'Added ?v=2.4.1 cache-busting to boss, physics, and arena ES module imports so Room 20 always loads The Rift Warden cleanly.',
    ],
  },
  {
    version: 'v2.4.0',
    title: 'THE RIFT WARDEN — ROOM 20 BOSS REHAUL',
    tag: 'BOSS // ACT II',
    changes: [
      'Overhauled The Rift Warden (Room 20) into a distinct 3-phase Act II Sovereign with its own cyan Rift-Halo, cut-in banner, and Dual Split Prism sanctum.',
      'Phase 1: Teleports between 4 Rift-Anchors and slices the arena with Paired Rift Tears (horizontal & vertical cyan beams).',
      'Phase 2: Deploys Dual Orbiting Rift-Gate Shields (pierced by Bank Shots, Dash-Parry, or Heavy Tier 2+), aims Slit-Warp Returns through the Wall-Warp Slits, and fires paired Void Orbs.',
      'Phase 3: Rapid-blinks on every return with 55% Slit-Volley Hijack and casts orthogonal Slit-Collapse Grids.',
    ],
  },
  {
    version: 'v2.3.0',
    title: '101-PLATE FRACTURED MONOLITH & MASTERWORK CAPSTONES',
    tag: 'ALTAR // 100 SHARDS',
    changes: [
      'Completed The Fractured Monolith at 101 total plates (100 carvable shards + Central Crown Plate) with Ring 4 Sector Keystones (#51–#90), 5 Outer Canyon Bridges (#91–#95), and 5 Ring 5 Capstones (#96–#100).',
      'Added Ring 5 Capstones: Obsidian Binding, Eternal Rally, Master Edition (LV.4 // MASTERWORK mutation forging), Open Vault (0◆ ON THE HOUSE market pedestal), and Crown Edition (+20% Crown Shards & MONOLITH GOLD Print Palette).',
      'Added Redline Cap (COMBO x10 // OVERDRIVE), Triple Sight (3-Door branching), Compound Ink, Boss Jackpot, Cleanse Seal, Tourniquet, Pillar Cover, Beam Dampener, Crucible Ward, and Double Guard.',
      'Updated Monolith pan/zoom bounds (0.30x–1.95x), compass rings, and LOD thresholds for crisp overview & close-up carving across all 101 plates.',
    ],
  },
  {
    version: 'v2.2.0',
    title: '50-SHARD FRACTURED MONOLITH & CANYON KEYSTONES',
    tag: 'ALTAR // EXPANSION',
    changes: [
      'Scaled The Fractured Monolith from 15 to 50 tessellated shards across Rings 1–3.',
      'Added 25 Ring 2 shards + 5 Ring 3 Sector Keystones (Dry Ink, Stubborn Clay, Quick Recall, Rift Momentum, Synergy Sight, Press Proof, Haggler Stamp, Black-Ink Credit, Trick Ledger, Master Plate & more).',
      'Added 5 Fault-Line Canyon Keystones (#46–#50: Counterweight, Overclocked Vault, Contraband Pass, Gilded Style, Cold Poise) requiring both neighboring sectors carved.',
      'Wired all 35 new shards into Act II recovery, Kegs, Split Prisms, Wall-Warp Slits, Black Market pricing, Draft weighting & Style Rank.',
    ],
  },
  {
    version: 'v2.1.1',
    title: 'ALTAR AFFORDABLE HIGHLIGHTS & RESET TREE',
    tag: 'POLISH // ALTAR',
    changes: [
      'Fractured Monolith now pulses highlights strictly on shards you can actually afford/upgrade.',
      'Replaced the Altar ON/OFF toggle with a 100% refund RESET TREE button to respec Crown Shards anytime.',
    ],
  },
  {
    version: 'v2.1.0',
    title: 'FRACTURED MONOLITH ALTAR, LEVEL GUIDE & ECONOMY BALANCE',
    tag: 'REWORK // ALTAR',
    changes: [
      'The Ink Altar — Fractured Monolith: 16 shared-vertex bevel-cut shards arranged as a 3-Spire Crown across 5 Tectonic Sectors with Fog-of-War shroud, color-shifting Rank 1/2/Max engraving, kintsugi veins, pan/zoom LOD, vernier rulers & bottom Chisel Tray.',
      'Expanded Altar to 15 upgrades (adding Ashen Vessel, Hair Trigger, Razor Ring, Blood Spark, Chalk Compass, Pocket Mint, Lodestone, Zine Poise & Monolith Seal).',
      'Clean Arena HUD & Level Guide: removed floating mutation badges, decluttered top bar, and added MUT N / GUIDE modal showing LV.1 / LV.2 / LV.3 breakdowns.',
      'Combo Combat Surge: x3+ Parry Chain pierces Aegis/Bulwark shields, boosts bullet speed (+6%/stack), and drops bonus Ink Shards.',
      'Black Market & Economy Rebalance: moved Black Market strictly pre-Boss (R08 & R18) with 3 bell rerolls (4 with VIP Market) and tuned Ink Shard drops.',
    ],
  },
  {
    version: 'v2.0.0',
    title: 'ROGUELITE LOOP: DOORS, BLACK MARKET, LEVELS & INK ALTAR',
    tag: 'MAJOR // V2.0',
    changes: [
      'Pick Your Next Door: 2 glowing top-wall chalk doorways (Mutation Cyan, Vault Crimson, Shrine Bone) open after clears—dash or walk right through.',
      'Mid-Run Black Market (R08, R18 — pre-Boss): Spend physical Ink Shards on 3–4 chalk pedestals (Patch Up / Gilded Guard, Forge Upgrade, Contraband, VIP Dice) with 3 bell rerolls (4 with VIP Market).',
      'Physical Ink Shards burst from enemies & A/S/CROWN Style Ranks and magnet-snap into you on room clear.',
      'Build Ramping: Start every Act with 2+ Draft Rerolls and level owned mutations Lv.1 -> Lv.2 -> Lv.3 (Static Arc chains lightning & leaves live wires; Overclocked Ring stuns & resets Phase Dash on Parry!).',
      'The Ink Altar (Fractured Monolith): 15 tessellated bevel-cut shards across 5 Tectonic Sectors (Bone, Crimson, Cyan, Ochre, Ash) + Fault-Line Keystones, pan/wheel-zoom woodcut LOD, 5 engraving states (Raw Slate -> Cross-Hatched + Kintsugi veins), and bottom Chisel Tray (incl. misc upgrades: Ashen Vessel, Blood Spark, Chalk Compass, Pocket Mint, Lodestone, Zine Poise).',
      'Added 4 Debug Console commands: shards, crownshards, market, door (54 total commands).',
    ],
  },
  {
    version: 'v1.9.0',
    title: 'ACT II ENEMY ROSTER (5 NEW ARCHETYPES)',
    tag: 'ACT II // ENEMIES',
    changes: [
      'Added RIFT-BLADE (R11): blinks through paired Wall-Warp Slits before a cyan dash-slash lunge.',
      'Added PRISM-MAGE (R12): orbits mid-range firing cyan orbs that split off Split Prisms.',
      'Added SLIT-SNIPER (R13): portal railgun firing dual-segment beams straight through Wall-Warp Slits.',
      'Added BULWARK (R14): 2 HP heavy shield tank deflecting straight Tier 1 & Tier 2 shots (±95° arc).',
      'Added CRUCIBLE (R15): 3 HP mortar juggernaut emitting shockwave rings before exposing its core.',
      'Updated Enemy Dossier (14 entries), spawn debug command, ACT2_ROOMS pacing, and ?v=1.9.0 cache sync.',
    ],
  },
  {
    version: 'v1.8.0',
    title: 'THE RAM, ACT II (R11–R20) & THE RIFT WARDEN',
    tag: 'ACT II // EXPANSION',
    changes: [
      'Added Room 5 Mid-Boss THE RAM: wall-to-wall charges smash Fracture Pillars & shove Crimson Kegs.',
      'Added Act II (R11–R20, Loop 2+) with paired Wall-Warp Slits across Rooms 11–19.',
      'Added Boss #2: THE RIFT WARDEN on Room 20 with faster warp-volleys & portal dueling.',
      'Updated Enemy Dossier (ram, rift_warden), act2 debug command, and ?v=1.8.0 cache sync.',
    ],
  },
  {
    version: 'v1.7.1',
    title: 'SYNERGY DRAFT FIX & PATCH NOTES',
    tag: 'HOTFIX // ZINE',
    changes: [
      'Fixed getReadySynergyForCard import/null-safety in Draft Synergy weighting.',
      'Added Midnight Zine Patch Notes modal & Title NEW version indicator.',
    ],
  },
  {
    version: 'v1.7.0',
    title: 'CRIMSON KEGS, SPLIT PRISMS & THE RONIN',
    tag: 'ACT I // EXPANSION',
    changes: [
      'Added Crimson Kegs (118px player-safe blast, non-recursive 0.08s chain fuse).',
      'Added Split Prisms (3.0s cooldown, spawns 2 isolated ±28° Phantom Shards).',
      'Added The Ronin duelist enemy (±75° straight Tier 1 blade deflect) & Dossier entry.',
    ],
  },
  {
    version: 'v1.6.0',
    title: 'ACT I IDENTITY & EARLY SYNERGY CURVE',
    tag: 'PACING // REBALANCE',
    changes: [
      'Authored Act I 3-beat arc (R01–R10) with I–X floor Roman watermarks & entry banners.',
      'Shifted Act I Drafts to R2/4/6/8 and Greed Deals to R3/5/7 for earlier Duo Synergies.',
      'Added deterministic Synergy-partner weighting (65% R4, 85% R6/R8) & act1 debug command.',
    ],
  },
  {
    version: 'v1.5.1',
    title: 'LIVE STYLE RANK',
    tag: 'COMBAT // SCORING',
    changes: [
      'Added Live Style Rank (C -> B -> A -> S -> CROWN) with 1.4s grace & 1.00x–1.75x multiplier.',
      'Added inline #hud-style-badge progress stamp and PEAK STYLE end-screen readouts.',
    ],
  },
  {
    version: 'v1.5.0',
    title: 'ENEMY DOSSIER & SUBPATH PWA',
    tag: 'ARCHIVES // DEPLOY',
    changes: [
      'Added Enemy Dossier tab inside Records tracking kills, fatalities, and counterplay.',
      'Added subpath-safe Service Worker (sw.js) and mobile viewport polish.',
    ],
  },
  {
    version: 'v1.4.5',
    title: 'ZINE PRINT PALETTES & ROOM 1 CHALK',
    tag: 'VISUALS // POLISH',
    changes: [
      'Added 4 unlockable Print Palettes (Obsidian, Paper Cut, Acid Proof, Gilded Noir).',
      'Added diegetic Room 1 Loop 1 floor chalk hints and targeted mobile haptic patterns.',
    ],
  },
  {
    version: 'v1.4.4',
    title: 'ZERO-PIVOT CAMERA & HUD FIX',
    tag: 'STABILITY',
    changes: [
      'Unified camera transforms via applyCameraTransform() with worldContainer.pivot at (0, 0).',
      'Fixed mobile HUD flex overlap and #08090C obsidian backdrop / flash resets.',
    ],
  },
  {
    version: 'v1.4.1',
    title: 'CRASH GUARD & WAVE-CLEAR STATE MACHINE',
    tag: 'STABILITY',
    changes: [
      'Added top crimson Crash Guard banner and unscaled realDt room-clear state machine.',
    ],
  },
  {
    version: 'v1.4.0',
    title: 'INK-KINETIC VISUALS & THE ARBITER REWORK',
    tag: 'BOSS // VISUALS',
    changes: [
      'Added persistent RenderTexture Ink-Scar floor, wall recoil, and B&W Impact Cut-Frames.',
      'Reworked Room 10 Arbiter into 3 phases with Mirror Pillars, Blink-Volley & [EXECUTE].',
    ],
  },
  {
    version: 'v1.3.0',
    title: 'MIDNIGHT ZINE UI, SNIPER-CONE & PHASE DASH',
    tag: 'COMBAT // UI',
    changes: [
      'Redesigned UI in Midnight Zine style with Greed Deals and Death-Frame Autopsy.',
      'Added ±26° Sniper-Cone Parry lock and Phase Dash with 0.11s manual Dash-Parry.',
    ],
  },
  {
    version: 'v1.2.0',
    title: '9 DUO SYNERGIES & 18 MUTATIONS',
    tag: 'CONTENT',
    changes: [
      'Expanded Mutation pool to 18 cards with 9 Duo Synergies and monotonic Tone.js audio.',
    ],
  },
  {
    version: 'v1.1.0',
    title: 'CROWNS, DECREES & ADAPTIVE OST',
    tag: 'CONTENT',
    changes: [
      'Added 4 Starting Crowns, 5 Cursed Decrees, and adaptive procedural Tone.js OST.',
    ],
  },
  {
    version: 'v1.0.0',
    title: 'INITIAL RELEASE',
    tag: 'FOUNDATION',
    changes: [
      'Launched ONE-SHOT CROWN core ricochet combat, 10-room progression, and PixiJS v8 engine.',
    ],
  },
];
