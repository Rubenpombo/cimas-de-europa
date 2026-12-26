import { describe, expect, it } from 'vitest';
import { createDefaultSave, exportSaveJson, importSaveJson } from '../src/retention/storage';
import { evaluateStreakOnOpen, recordDailyClimbForStreak } from '../src/retention/streaks';
import { buildDailyClimbMountain, getDailyLeaderboard } from '../src/retention/dailyClimb';
import { generateDailyMissions, updateMissionProgress, claimMissionReward } from '../src/retention/missions';
import { createWeeklyLeague, addLeaguePoints, syncLeagueWeek } from '../src/retention/leagues';
import { claimSeasonNode, getSeasonNodes } from '../src/retention/seasons';
import { encodeGhostCode, decodeGhostCode, generateRivalGhost, sampleGhostAtTime } from '../src/retention/ghosts';
import { ALL_MOUNTAINS } from '../src/mountains/index';
import { verifyMountainReachability } from '../src/core/physics';

describe('Retention & Live Events', () => {
  it('generates identical deterministic daily climb and leaderboard for the same UTC date', () => {
    const a = buildDailyClimbMountain(ALL_MOUNTAINS, '2026-12-25');
    const b = buildDailyClimbMountain(ALL_MOUNTAINS, '2026-12-25');
    expect(a.seed).toBe(b.seed);
    expect(a.mountain.id).toBe(b.mountain.id);
    expect(a.modifierLabel).toBe(b.modifierLabel);
    expect(a.mountain.holds).toEqual(b.mountain.holds);

    // Remixed daily climb must remain 100% reachable!
    const reach = verifyMountainReachability(a.mountain.holds, 0);
    expect(reach.canReachSummit).toBe(true);

    const lb1 = getDailyLeaderboard('2026-12-25', a.mountain, { name: 'Ana', timeSec: 88.5, falls: 0 });
    const lb2 = getDailyLeaderboard('2026-12-25', b.mountain, { name: 'Ana', timeSec: 88.5, falls: 0 });
    expect(lb1).toEqual(lb2);
    expect(lb1.some((e) => e.isPlayer && e.name === 'Ana')).toBe(true);
  });

  it('implements streak with 1 automatically forgiven missed day and breaks on 2+ missed days', () => {
    let streak = createDefaultSave().streak;
    streak = recordDailyClimbForStreak(streak, '2026-12-20');
    expect(streak.currentStreak).toBe(1);

    streak = recordDailyClimbForStreak(streak, '2026-12-21');
    expect(streak.currentStreak).toBe(2);

    // Missed 2026-12-22 (diff = 2 days) -> automatically forgiven!
    const evalForgiven = evaluateStreakOnOpen(streak, '2026-12-23');
    expect(evalForgiven.status).toBe('forgiven');
    expect(evalForgiven.streak.currentStreak).toBe(2);
    expect(evalForgiven.streak.forgivenGraceAvailable).toBe(false);

    // Completing on 2026-12-23 extends streak cleanly to 3
    streak = recordDailyClimbForStreak(evalForgiven.streak, '2026-12-23');
    expect(streak.currentStreak).toBe(3);

    // Missing another day immediately while grace is spent breaks the streak
    const evalBroken = evaluateStreakOnOpen(streak, '2026-12-25');
    expect(evalBroken.status).toBe('broken');
    expect(evalBroken.streak.currentStreak).toBe(0);
    expect(evalBroken.streak.forgivenGraceAvailable).toBe(true);
  });

  it('generates exactly 3 daily missions, tracks progress, and awards coins & XP on claim', () => {
    const save = createDefaultSave(new Date('2026-12-25T12:00:00Z'));
    const missions = generateDailyMissions('2026-12-25');
    expect(missions.length).toBe(3);

    save.dailyMissions = missions;
    const first = missions[0];
    save.dailyMissions = updateMissionProgress(save.dailyMissions, {
      kind: first.kind,
      delta: first.target,
    });
    expect(save.dailyMissions[0].progress).toBeGreaterThanOrEqual(first.target);

    const coinsBefore = save.coins;
    const xpBefore = save.season.xp;
    const claimed = claimMissionReward(save, first.id);
    expect(claimed.ok).toBe(true);
    expect(save.coins).toBe(coinsBefore + first.rewardCoins);
    expect(save.season.xp).toBe(xpBefore + first.rewardXp);
  });

  it('supports weekly leagues with promotion/demotion and free seasonal pass milestones', () => {
    let league = createWeeklyLeague('2026-W52', 'valle', 'Elena');
    expect(league.entries.length).toBeGreaterThanOrEqual(10);
    league = addLeaguePoints(league, 1500, 'Elena');
    expect(league.entries[0].isPlayer).toBe(true);

    const nextWeek = syncLeagueWeek(league, '2027-W01', 'Elena');
    expect(nextWeek.promoted).toBe(true);
    expect(nextWeek.league.tier).toBe('collado');

    const save = createDefaultSave();
    const nodes = getSeasonNodes(save.season);
    expect(nodes.length).toBeGreaterThanOrEqual(8);
    save.season.xp = nodes[0].xpRequired + 10;
    const claim = claimSeasonNode(save, nodes[0].level);
    expect(claim.ok).toBe(true);
  });

  it('encodes, decodes, and samples friend ghosts and rival ghosts safely', () => {
    const mountain = ALL_MOUNTAINS[0];
    const rival = generateRivalGhost(mountain);
    expect(rival.frames.length).toBeGreaterThan(10);

    const mid = sampleGhostAtTime(rival, rival.timeSec * 0.5);
    expect(mid.y).toBeGreaterThan(40);
    expect(mid.finished).toBe(false);

    const code = encodeGhostCode(rival);
    expect(code.startsWith('CIMAS1:')).toBe(true);
    const decoded = decodeGhostCode(code);
    expect(decoded).not.toBeNull();
    expect(decoded!.mountainId).toBe(mountain.id);
    expect(decoded!.isFriend).toBe(true);
    expect(decodeGhostCode('INVALID_CODE')).toBeNull();
  });

  it('exports and imports save JSON safely', () => {
    const save = createDefaultSave();
    save.coins = 777;
    const raw = exportSaveJson(save);
    const loaded = importSaveJson(raw);
    expect(loaded).not.toBeNull();
    expect(loaded!.coins).toBe(777);
    expect(importSaveJson('{broken json')).toBeNull();
  });
});
