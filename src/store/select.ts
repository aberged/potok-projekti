// What the views ask the state for: the latest value of each key, the tasks of
// a project, the comments of a task, and the revisions behind a task.

import { liveComments, liveProjects, liveTasks } from '../model/task';
import { revisionsOf } from '../model/history';
import type { Comment, Project, Task } from '../model/types';
import { getState } from './state';

export function tasks(): Task[] {
  return liveTasks(getState().tasks);
}

export function projects(): Project[] {
  return liveProjects(getState().projects);
}

export function comments(task: string): Comment[] {
  return liveComments(getState().comments, task);
}

export function projectOf(key: string | null): Project | undefined {
  return key === null ? undefined : projects().find((project) => project.key === key);
}

export function task(key: string): Task | undefined {
  return tasks().find((item) => item.key === key);
}

export function revisions(key: string): Task[] {
  return revisionsOf(getState().tasks, key);
}

export function assignees(): { id: number; name: string }[] {
  const seen = new Map<number, string>();

  for (const item of tasks()) {
    if (item.assignee !== null && !seen.has(item.assignee)) {
      seen.set(item.assignee, item.assigneeName ?? `#${item.assignee}`);
    }
  }

  return [...seen.entries()].map(([id, name]) => ({ id, name }));
}
