import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/features/auth/domain/register_ocr_sample.dart';
import 'package:mobile/features/auth/domain/registration_role_type.dart';
import 'package:mobile/features/auth/domain/volunteer_type.dart';
import 'package:mobile/features/auth/presentation/widgets/steps/register_ocr_review_step.dart';

void main() {
  Widget host(RegisterOcrReviewStep step) => MaterialApp(
    home: Scaffold(body: SingleChildScrollView(child: step)),
  );

  RegisterOcrReviewStep review({
    bool extractFailed = false,
    VoidCallback? onManualEntry,
    String? idNumberError,
  }) => RegisterOcrReviewStep(
    data: RegisterOcrSample.sample,
    roleType: RegistrationRoleType.volunteer,
    volunteerType: VolunteerType.student,
    isExtracting: false,
    extractFailed: extractFailed,
    onChanged: (_) {},
    onRetry: () {},
    onManualEntry: onManualEntry,
    idNumberError: idNumberError,
  );

  TextField idNumberField(WidgetTester tester) => tester.widget<TextField>(
    find.descendant(
      of: find
          .ancestor(of: find.text('ID Number'), matching: find.byType(Column))
          .first,
      matching: find.byType(TextField),
    ),
  );

  testWidgets('a failed extraction offers manual entry when one exists', (
    tester,
  ) async {
    var picked = false;
    await tester.pumpWidget(
      host(review(extractFailed: true, onManualEntry: () => picked = true)),
    );
    await tester.tap(find.byKey(const ValueKey('id-extract-manual')));
    expect(picked, isTrue);
  });

  testWidgets('a failed extraction without a manual path shows only Retry', (
    tester,
  ) async {
    await tester.pumpWidget(host(review(extractFailed: true)));
    expect(find.byKey(const ValueKey('id-extract-manual')), findsNothing);
    expect(find.text('Retry'), findsOneWidget);
  });

  testWidgets('a locked ID number can be overridden for correction', (
    tester,
  ) async {
    await tester.pumpWidget(host(review()));
    expect(idNumberField(tester).readOnly, isTrue);

    final override = find.byKey(const ValueKey('id-number-override'));
    await tester.ensureVisible(override);
    await tester.tap(override);
    await tester.pump();

    expect(idNumberField(tester).readOnly, isFalse);
    expect(override, findsNothing);
  });

  testWidgets('an ID number the server rejected is never locked', (
    tester,
  ) async {
    await tester.pumpWidget(
      host(review(idNumberError: 'This ID number is already registered')),
    );
    expect(idNumberField(tester).readOnly, isFalse);
  });
}
