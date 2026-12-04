import { asCase } from '../../../../config/test-case';
import { CreateEventOrganizerSchema } from '../../../../../src/modules/events/validators/event-organizers-site-validator';
import { CALLER, CHILD_ID, PARENT, PARENT_ID, makeService } from '../event-organizers-site-support';

describe('event organizers · build the pick list', () => {
  asCase('valid', 'Listing the organizers').it('returns parents with their sub items', async () => {
    const { service } = makeService();
    const list = await service.list();
    expect(list[0].name).toBe('Computer Science');
    expect(list[0].children.map((c) => c.organizer_id)).toEqual([CHILD_ID]);
  });

  asCase('valid', 'Adding a top-level organizer').it('saves it without a parent and audits it', async () => {
    const { service, repository, auditLogRecorder } = makeService();
    const created = await service.create(CALLER, { name: 'College of Nursing' });
    expect(repository.create).toHaveBeenCalledWith('College of Nursing', null);
    expect(created.parent_id).toBeNull();
    expect(auditLogRecorder.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'event-organizer.created', targetLabel: 'College of Nursing' }),
    );
  });

  asCase('valid', 'Adding a sub item under a parent').it('saves it under that parent', async () => {
    const { service, repository, auditLogRecorder } = makeService({ byId: { [PARENT_ID]: PARENT } });
    await service.create(CALLER, { name: 'Maria Santos', parent_id: PARENT_ID });
    expect(repository.create).toHaveBeenCalledWith('Maria Santos', PARENT_ID);
    expect(auditLogRecorder.record).toHaveBeenCalledWith(
      expect.objectContaining({ targetLabel: 'Computer Science - Maria Santos' }),
    );
  });

  asCase('valid', 'Removing an organizer').it('deletes it and audits the removal', async () => {
    const { service, repository, auditLogRecorder } = makeService({ byId: { [PARENT_ID]: PARENT } });
    await service.remove(CALLER, PARENT_ID);
    expect(repository.delete).toHaveBeenCalledWith(PARENT_ID);
    expect(auditLogRecorder.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'event-organizer.deleted' }),
    );
  });

  asCase('valid', 'A name with surrounding spaces').it('is trimmed by the schema', () => {
    const parsed = CreateEventOrganizerSchema.parse({ name: '  Computer Science  ' });
    expect(parsed.name).toBe('Computer Science');
  });
});
