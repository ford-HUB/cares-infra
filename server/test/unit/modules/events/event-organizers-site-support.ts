import { setCaseUnit } from '../../../config/test-case';
import { EventOrganizersSiteService } from '../../../../src/modules/events/services/event-organizers-site-service';

setCaseUnit({ module: 'Event Module', unit: 'Organizer List', prefix: 'EVT-ORG' });

export const CALLER = { sub: 'director-user-id' } as never;

export const PARENT_ID = '0b8f2f4e-3c1a-4d2b-9a7e-1f2e3d4c5b6a';
export const CHILD_ID = '9c7d6e5f-4a3b-4c2d-8e1f-0a9b8c7d6e5f';

export const PARENT = { organizer_id: PARENT_ID, name: 'Computer Science', parent_id: null };
export const CHILD = { organizer_id: CHILD_ID, name: 'Juan Dela Cruz', parent_id: PARENT_ID };

interface Rows {
  byId?: Record<string, unknown>;
  sibling?: unknown;
}

export function makeService({ byId = {}, sibling = null }: Rows = {}) {
  const repository = {
    findTree: jest.fn().mockResolvedValue([{ ...PARENT, children: [CHILD] }]),
    findById: jest.fn((id: string) => Promise.resolve(byId[id] ?? null)),
    findSibling: jest.fn().mockResolvedValue(sibling),
    create: jest.fn((name: string, parent_id: string | null) =>
      Promise.resolve({ organizer_id: 'new-id', name, parent_id, children: [] }),
    ),
    delete: jest.fn().mockResolvedValue(undefined),
  };
  const auditLogRecorder = { record: jest.fn().mockResolvedValue(undefined) };
  return {
    service: new EventOrganizersSiteService(repository as never, auditLogRecorder as never),
    repository,
    auditLogRecorder,
  };
}
