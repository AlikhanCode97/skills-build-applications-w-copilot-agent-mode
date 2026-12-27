import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireNonEmptyString(value: unknown, field: string) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw httpError(400, `${field} is required`);
  }
  return value.trim();
}

function requireObjectId(value: unknown, field: string) {
  if (typeof value !== 'string' || !Types.ObjectId.isValid(value)) {
    throw httpError(400, `${field} must be a well-formed ObjectId`);
  }
  return value;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) {
    throw httpError(400, 'Activity input is required');
  }

  const userId = requireObjectId(input.userId, 'userId');
  const teamId = requireObjectId(input.teamId, 'teamId');
  const type = requireNonEmptyString(input.type, 'type');
  if (typeof input.minutes !== 'number' || !Number.isFinite(input.minutes) || input.minutes <= 0) {
    throw httpError(400, 'minutes must be a positive number');
  }

  const [userExists, teamExists] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!userExists) {
    throw httpError(400, 'userId does not reference an existing user');
  }
  if (!teamExists) {
    throw httpError(400, 'teamId does not reference an existing team');
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) {
    throw httpError(400, 'Team input is required');
  }

  const name = requireNonEmptyString(input.name, 'name');
  const mascot = requireNonEmptyString(input.mascot, 'mascot');
  const members = input.members === undefined ? [] : input.members;
  if (!Array.isArray(members) || members.some((member) => typeof member !== 'string' || !Types.ObjectId.isValid(member))) {
    throw httpError(400, 'members must be an array of well-formed ObjectIds');
  }

  return Team.create({ name, mascot, members });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw httpError(404, 'No user found for that email');
  }

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const workouts = await Workout.find().lean();
  const recentFocus = recentActivity?.type.trim().toLowerCase();
  const goalFocus = user.fitnessGoal.trim().toLowerCase();
  const preferredFocuses = [recentFocus, goalFocus].filter(
    (focus, index, values): focus is string => Boolean(focus) && values.indexOf(focus) === index,
  );

  const orderedWorkouts = preferredFocuses
    .flatMap((focus) => workouts.filter((workout) => workout.focus.trim().toLowerCase() === focus))
    .concat(workouts.filter((workout) => !preferredFocuses.includes(workout.focus.trim().toLowerCase())));

  return orderedWorkouts.map((workout) => {
    const focus = workout.focus.trim().toLowerCase();
    let reason = 'A general workout recommendation.';
    if (focus === recentFocus) {
      reason = `Based on your recent ${recentActivity?.type} activity.`;
    } else if (focus === goalFocus) {
      reason = `Matches your ${user.fitnessGoal} fitness goal.`;
    }
    return { ...workout, reason };
  });
}

export { User };
