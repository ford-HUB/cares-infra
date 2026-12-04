import { asCase } from '../../../../config/test-case';
import { UpdateMobileProfileSchema } from '../../../../../src/modules/profile/validators/profile-mobile-validator';
import { AUDIT, BASE_FORM, SCHOOL_FORM, USER_ID, buildService } from '../profile-school-record-support';

const parse = (form: object) => UpdateMobileProfileSchema.parse(form);

describe('profile mobile · volunteer edits the school record by hand', () => {
  asCase('valid', 'The form carries the whole school record').it('is accepted by the schema', () => {
    expect(UpdateMobileProfileSchema.safeParse({ ...BASE_FORM, ...SCHOOL_FORM }).success).toBe(true);
  });

  asCase('valid', 'A beneficiary or donor form without school fields').it('is accepted as before', () => {
    expect(UpdateMobileProfileSchema.safeParse(BASE_FORM).success).toBe(true);
  });

  asCase('valid', 'A student ID scanned with a dash').it('is accepted', () => {
    expect(UpdateMobileProfileSchema.safeParse({ ...BASE_FORM, ...SCHOOL_FORM, school_id_number: '2021-00123' }).success).toBe(true);
  });

  asCase('valid', 'The volunteer changes program and year level').it('saves the school record and audits the change', async () => {
    const { service, repository, audit } = buildService();
    await service.updateMyProfile(USER_ID, parse({ ...BASE_FORM, ...SCHOOL_FORM }), undefined, undefined, AUDIT);
    expect(repository.updateSchoolRecord).toHaveBeenCalledWith(USER_ID, {
      id_number: '21001234',
      department: 'College of Computer Studies',
      major: 'BSCS - Bachelor of Science in Computer Science',
      year_level: '3rd Year',
    });
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'profile.school-record.updated',
        changes: [
          {
            field: 'major',
            before: 'BSIT - Bachelor of Science in Information Technology',
            after: 'BSCS - Bachelor of Science in Computer Science',
          },
          { field: 'year_level', before: '2nd Year', after: '3rd Year' },
        ],
      }),
    );
  });

  asCase('valid', 'The volunteer saves with the school record unchanged').it('leaves the school record alone', async () => {
    const { service, repository, audit } = buildService();
    const unchanged = {
      ...SCHOOL_FORM,
      school_major: 'BSIT - Bachelor of Science in Information Technology',
      school_year_level: '2nd Year',
    };
    await service.updateMyProfile(USER_ID, parse({ ...BASE_FORM, ...unchanged }), undefined, undefined, AUDIT);
    expect(repository.updateSchoolRecord).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalledWith(expect.objectContaining({ action: 'profile.school-record.updated' }));
  });

  asCase('valid', 'Non-teaching staff leave the year level blank').it('stores N/A, as the ID scan does', async () => {
    const { service, repository } = buildService();
    const staff = {
      school_id_number: '123456',
      school_department: 'Non-Teaching Personnel',
      school_major: 'NT - Non-Teaching Personnel',
      school_year_level: '',
    };
    await service.updateMyProfile(USER_ID, parse({ ...BASE_FORM, ...staff }));
    expect(repository.updateSchoolRecord).toHaveBeenCalledWith(USER_ID, expect.objectContaining({ year_level: 'N/A' }));
  });

  asCase('valid', 'An older duplicate student ID is on file and only the name changes').it('still saves', async () => {
    const { service, repository } = buildService(undefined, { idTaken: true });
    await service.updateMyProfile(USER_ID, parse({ ...BASE_FORM, firstname: 'Anna', ...SCHOOL_FORM }));
    expect(repository.findIdNumberOwner).not.toHaveBeenCalled();
    expect(repository.updateMobileProfile).toHaveBeenCalled();
  });

  asCase('valid', 'The form has no school fields').it('does not touch the school record', async () => {
    const { service, repository } = buildService();
    await service.updateMyProfile(USER_ID, parse(BASE_FORM));
    expect(repository.findIdNumberOwner).not.toHaveBeenCalled();
    expect(repository.updateSchoolRecord).not.toHaveBeenCalled();
  });
});
