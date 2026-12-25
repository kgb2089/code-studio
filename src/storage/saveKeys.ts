export type SaveKey = `file:${string}` | `project:${string}` | 'settings' | 'layout' | 'session' | 'workspace';
export const fileKey = (id: string): SaveKey => `file:${id}`;
export const projectKey = (id: string): SaveKey => `project:${id}`;
