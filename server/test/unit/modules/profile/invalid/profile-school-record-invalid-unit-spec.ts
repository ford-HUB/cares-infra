import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { asCase } from '../../../../config/test-case';
import { BeneficiaryType, RoleType } from '../../../../../src/infastructures/prisma/common/client';
import { UpdateMobileProfileSchema } from '../../../../../src/modules/profile/validators/profile-mobile-validator';
import { BASE_FORM, SCHOOL_FORM, USER_ID, buildService, profileRow } from '../profile-school-record-support';

const parse = (form: object) => UpdateMobileProfileSchema.parse(form);
const issues = (form: object) => {
  const result = UpdateMobileProfileSchema.safeParse(form);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('profile mobile · school record edit — refused', () => {
  asCase('invalid', 'Only the department is sent').it('asks for the whole school record', () => {
    expect(issues({ ...BASE_FORM, school_department: 'College of Nursing' })).toContain(
      'Send the whole school record together',
    );
  });

  asCase('invalid', 'The student ID has letters in it').it('is refused by the schema', () => {
    expect(issues({ ...BASE_FORM, ...SCHOOL_FORM, school_id_number: 'ABC123' })).toContain(
      'Student ID can only use digits and dashes',
    );
  });

  asCase('invalid', 'The department is blank').it('is refused by the schema', () => {
    expect(issues({ ...BASE_FORM, ...SCHOOL_FORM, school_department: ' ' })).toContain('Department is required');
  });

  asCase('invalid', 'The student ID belongs to another account').it('responds with a conflict and saves nothing', async () => {
    const { service, repository } = buildService(profileRow(), { idTaken: true });
    await expect(
      service.updateMyProfile(USER_ID, parse({ ...BASE_FORM, ...SCHOOL_FORM, school_id_number: '21009999' })),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(repository.updateMobileProfile).not.toHaveBeenCalled();
    expect(repository.updateSchoolRecord).not.toHaveBeenCalled();
  });

  asCase('invalid', 'A non-student beneficiary sends school fields').it('is forbidden', async () => {
    const row = profileRow({ role: { type: RoleType.BENEFICIARY }, beneficiary_type: BeneficiaryType.REGULAR });
    const { service, repository } = buildService(row);
    await expect(service.updateMyProfile(USER_ID, parse({ ...BASE_FORM, ...SCHOOL_FORM }))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(repository.updateMobileProfile).not.toHaveBeenCalled();
  });

  asCase('invalid', 'The volunteer has no scanned school record yet').it('asks for an ID scan first', async () => {
    const { service, repository } = buildService(profileRow({ user_school_info: [] }));
    await expect(service.updateMyProfile(USER_ID, parse({ ...BASE_FORM, ...SCHOOL_FORM }))).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repository.updateMobileProfile).not.toHaveBeenCalled();
  });
});
