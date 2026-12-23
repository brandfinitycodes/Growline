import { describe, it, expect, vi } from 'vitest';

vi.mock('../../config/firebase', () => ({
  db: {},
  auth: {},
  storage: {}
}));

import { taskService } from '../taskService';

describe('taskService.isTaskAssignedToUser', () => {
  it('returns true for everyone tasks (assigned_to is null and no assigned_to_ids)', () => {
    const task = { title: 'Morning sync', assigned_to: null };
    expect(taskService.isTaskAssignedToUser(task, 'user-1')).toBe(true);
    expect(taskService.isTaskAssignedToUser(task, 'user-2')).toBe(true);
  });

  it('returns true only for matching single assignee', () => {
    const task = { title: 'Call lead', assigned_to: 'user-2', assigned_scope: 'single' };
    expect(taskService.isTaskAssignedToUser(task, 'user-2')).toBe(true);
    expect(taskService.isTaskAssignedToUser(task, 'user-1')).toBe(false);
  });

  it('matches members inside assigned_to_ids for downline groups', () => {
    const task = {
      title: 'Downline sprint',
      assigned_to: null,
      assigned_to_ids: ['leader-a', 'member-b', 'member-c'],
      assigned_scope: 'member_and_downline'
    };
    expect(taskService.isTaskAssignedToUser(task, 'leader-a')).toBe(true);
    expect(taskService.isTaskAssignedToUser(task, 'member-c')).toBe(true);
    expect(taskService.isTaskAssignedToUser(task, 'outsider-z')).toBe(false);
  });

  it('returns false when task is null or userId is missing for scoped task', () => {
    expect(taskService.isTaskAssignedToUser(null, 'user-1')).toBe(false);
    expect(
      taskService.isTaskAssignedToUser({ assigned_to_ids: ['user-1'] }, null)
    ).toBe(false);
  });
});
