import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { asCase } from '../../../../config/test-case';
import { CreateEventOrganizerSchema } from '../../../../../src/modules/events/validators/event-organizers-site-validator';
import { CALLER, CHILD, CHILD_ID, PARENT, PARENT_ID, makeService } from '../event-organizers-site-support';

describe('event organizers · reject bad list changes', () => {
  asCase('invalid', 'A name already in the list (any case)').it('is a conflict and nothing is saved', async () => {
    const { service, repository } = makeService({ sibling: PARENT });
    await expect(service.create(CALLER, { name: 'computer science' })).rejects.toBeInstanceOf(ConflictException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  asCase('invalid', 'A sub item under a parent that was removed').it('is not found', async () => {
    const { service, repository } = makeService();
    await expect(service.create(CALLER, { name: 'Maria Santos', parent_id: PARENT_ID })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repository.create).not.toHaveBeenCalled();
  });

  asCase('invalid', 'A sub item under another sub item').it('is refused (two levels only)', async () => {
    const { service, repository } = makeService({ byId: { [CHILD_ID]: CHILD } });
    await expect(service.create(CALLER, { name: 'Assistant', parent_id: CHILD_ID })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repository.create).not.toHaveBeenCalled();
  });

  asCase('invalid', 'Removing an organizer that is already gone').it('is not found and nothing is deleted', async () => {
    const { service, repository } = makeService();
    await expect(service.remove(CALLER, PARENT_ID)).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.delete).not.toHaveBeenCalled();
  });

  asCase('invalid', 'A one-letter name').it('fails the schema', () => {
    expect(CreateEventOrganizerSchema.safeParse({ name: 'A' }).success).toBe(false);
  });

  asCase('invalid', 'Script markup as a name').it('fails the schema', () => {
    expect(CreateEventOrganizerSchema.safeParse({ name: '<script>alert(1)</script>' }).success).toBe(false);
  });

  asCase('invalid', 'A parent id that is not a UUID').it('fails the schema', () => {
    expect(CreateEventOrganizerSchema.safeParse({ name: 'Maria Santos', parent_id: '1 OR 1=1' }).success).toBe(false);
  });
});
