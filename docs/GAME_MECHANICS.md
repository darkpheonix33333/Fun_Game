# ODDVERSE — Game Mechanics

## Movement
- 2D top-down, server-authoritative positions.
- Clients send input direction (normalized vector); server applies speed, clamps to world bounds and wall collision, broadcasts positions.
- Interpolation on client to smooth remote players.

## Combat
- Basic attacks + ability-based attacks + weapon-based attacks.
- Attack range, damage calculation, cooldowns, health, knockback (where appropriate).
- Server validates: range, cooldown, damage, health changes, elimination.
- Client never submits arbitrary damage or elimination.

## Loot
- Health, temporary boosts, weapons, equipment, upgrade materials, ability items, rare loot.
- Server-authoritative collection; no duplicate collection.

## Progression
- Personality questionnaire -> archetype -> attributes + manual stat allocation.
- Six attributes: Strength, Agility, Vitality, Intelligence, Perception, Charisma.
- Attribute caps and diminishing returns; balanced so no build dominates.

## Hazards
- Traps, dangerous terrain, falling objects, moving obstacles, enemy ambushes, environmental damage zones, shrinking safe area (optional).

## Race mechanics (Phase 2)
- Common destination with directional indicator.
- Navigation + survival + player encounters + ability usage.
- Qualification is server-controlled; synchronized transition to Phase 3.
