import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'package:mobile/core/constants/uclm_departments.dart';
import 'package:mobile/core/theme/app_theme.dart';
import 'package:mobile/features/auth/presentation/widgets/register_form_field.dart';
import 'package:mobile/features/auth/presentation/widgets/registration_form_card.dart';

/// College year levels; departments with grades use their own list.
const _collegeYearLevels = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

/// Same shape the server accepts: digits, dashes allowed after the first.
final _studentIdPattern = RegExp(r'^\d[\d-]{3,19}$');

bool isValidStudentId(String value) => _studentIdPattern.hasMatch(value.trim());

/// Year levels offered for [department]; null when it has none (staff).
List<String>? yearLevelsFor(String? department) {
  if (UclmDepartments.isNonTeaching(department)) return null;
  return UclmDepartments.gradeLevelsFor(department) ?? _collegeYearLevels;
}

/// The volunteer's school record as editable fields, picked from the same lists
/// as registration. A value on file that isn't in a list stays selectable.
class ProfileSchoolRecordFields extends StatelessWidget {
  const ProfileSchoolRecordFields({
    super.key,
    required this.department,
    required this.course,
    required this.yearLevel,
    required this.studentIdController,
    required this.onDepartmentChanged,
    required this.onCourseChanged,
    required this.onYearLevelChanged,
    this.studentIdError,
    this.showRequired = false,
    this.onRescan,
  });

  final String? department;
  final String? course;
  final String? yearLevel;
  final TextEditingController studentIdController;
  final ValueChanged<String> onDepartmentChanged;
  final ValueChanged<String> onCourseChanged;
  final ValueChanged<String> onYearLevelChanged;
  final String? studentIdError;

  /// Flags empty picks once the person has started editing.
  final bool showRequired;

  /// Re-reads the record from a new ID scan instead; null hides the link.
  final VoidCallback? onRescan;

  static List<String> _withCurrent(List<String> options, String? current) =>
      current == null || current.isEmpty || options.contains(current)
      ? options
      : [current, ...options];

  @override
  Widget build(BuildContext context) {
    final departments = _withCurrent(UclmDepartments.names, department);
    final courses = _withCurrent(
      department == null ? const [] : UclmDepartments.coursesFor(department!),
      course,
    );
    final yearLevels = yearLevelsFor(department);

    return RegistrationFormCard(
      icon: Icons.school_outlined,
      title: 'School record',
      subtitle: 'Your department, program, year level and student ID.',
      children: [
        _SchoolDropdown(
          label: 'Department',
          value: department,
          items: departments,
          error: showRequired && department == null ? 'Required' : null,
          onChanged: onDepartmentChanged,
        ),
        const SizedBox(height: 14),
        _SchoolDropdown(
          label: 'Program',
          value: course,
          items: courses,
          hint: department == null ? 'Pick a department first' : null,
          error: showRequired && course == null ? 'Required' : null,
          onChanged: onCourseChanged,
        ),
        if (yearLevels != null) ...[
          const SizedBox(height: 14),
          _SchoolDropdown(
            label: 'Year level',
            value: yearLevel,
            items: _withCurrent(yearLevels, yearLevel),
            error: showRequired && yearLevel == null ? 'Required' : null,
            onChanged: onYearLevelChanged,
          ),
        ],
        const SizedBox(height: 14),
        RegisterFormField(
          label: 'Student ID',
          hint: 'e.g. 21001234',
          controller: studentIdController,
          keyboardType: TextInputType.number,
          textInputAction: TextInputAction.done,
          inputFormatters: [
            FilteringTextInputFormatter.allow(RegExp(r'[0-9-]')),
            LengthLimitingTextInputFormatter(20),
          ],
          errorText: studentIdError,
        ),
        if (onRescan != null) ...[
          const SizedBox(height: 8),
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton.icon(
              onPressed: onRescan,
              icon: const Icon(Icons.badge_outlined, size: 18),
              label: const Text('Update from a new ID scan instead'),
            ),
          ),
        ],
      ],
    );
  }
}

class _SchoolDropdown extends StatelessWidget {
  const _SchoolDropdown({
    required this.label,
    required this.value,
    required this.items,
    required this.onChanged,
    this.hint,
    this.error,
  });

  final String label;
  final String? value;
  final List<String> items;
  final ValueChanged<String> onChanged;
  final String? hint;
  final String? error;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w600,
            color: AppColors.textSecondary,
          ),
        ),
        const SizedBox(height: 6),
        DropdownButtonFormField<String>(
          // Rebuilt per value so a reset (new department) clears the pick.
          key: ValueKey('$label:$value'),
          isExpanded: true,
          initialValue: value,
          hint: hint == null ? null : Text(hint!),
          items: items
              .map(
                (item) => DropdownMenuItem(
                  value: item,
                  child: Text(item, overflow: TextOverflow.ellipsis),
                ),
              )
              .toList(),
          onTap: () => FocusManager.instance.primaryFocus?.unfocus(),
          onChanged: items.isEmpty
              ? null
              : (picked) {
                  if (picked != null) onChanged(picked);
                },
          decoration: InputDecoration(
            filled: true,
            fillColor: AppColors.fieldFill,
            errorText: error,
          ),
        ),
      ],
    );
  }
}
