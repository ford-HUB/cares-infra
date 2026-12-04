import { autoMock } from '../../../config/layer-harness';
import { setCaseUnit } from '../../../config/test-case';
import {
  BeneficiaryType,
  RoleType,
} from '../../../../src/infastructures/prisma/common/client';
import { ProfileMobileService } from '../../../../src/modules/profile/services/profile-mobile-service';

setCaseUnit({ module: 'Profile Module', unit: 'Edit School Record', prefix: 'PROF-SCH' });

export const USER_ID = 'volunteer-user-id';

/** The rest of the edit form, as the app sends it. */
export const BASE_FORM = {
  firstname: 'Ana',
  middle_name: '',
  lastname: 'Reyes',
  phone_number: '+639171234567',
  gender: 'FEMALE',
  age: '21',
};

export const SCHOOL_FORM = {
  school_id_number: '21001234',
  school_department: 'College of Computer Studies',
  school_major: 'BSCS - Bachelor of Science in Computer Science',
  school_year_level: '3rd Year',
};

/** What is on file before the edit. */
export function profileRow(overrides: Record<string, unknown> = {}) {
  return {
    user_id: USER_ID,
    firstname: 'Ana',
    middle_name: null,
    lastname: 'Reyes',
    phone_number: '+639171234567',
    gender: 'FEMALE',
    age: 21,
    role: { type: RoleType.VOLUNTEER },
    beneficiary_type: null as BeneficiaryType | null,
    user_school_info: [
      {
        id_number: '21001234',
        graduation_year: 2027,
        department: { name: 'College of Computer Studies' },
        major: { name: 'BSIT - Bachelor of Science in Information Technology' },
        year_level: { name: '2nd Year' },
      },
    ],
    ...overrides,
  };
}

/** Real service over mocked collaborators; the final profile re-read is stubbed. */
export function buildService(row = profileRow(), { idTaken = false } = {}) {
  const repository = autoMock<any>({
    findMobileProfile: jest.fn(async () => row),
    findPhoneOwner: jest.fn(async () => null),
    findIdNumberOwner: jest.fn(async () => (idTaken ? { user_id: 'someone-else' } : null)),
    updateMobileProfile: jest.fn(async () => ({ user_id: USER_ID })),
    updateSchoolRecord: jest.fn(async () => ({ user_school_info_id: 'school-1' })),
  });
  const audit = autoMock<any>();
  const service = new ProfileMobileService(
    repository,
    autoMock<any>(),
    autoMock<any>(),
    autoMock<any>(),
    autoMock<any>(),
    audit,
    autoMock<any>(),
  );
  jest.spyOn(service, 'getMyProfile').mockResolvedValue({} as never);
  return { service, repository, audit };
}

export const AUDIT = {
  actor: { sub: USER_ID, email: 'ana@example.com' },
  context: {},
} as never;
