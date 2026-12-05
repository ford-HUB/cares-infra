// Unit tests for where the verification QR prints on a certificate (local
// fixtures, no network):
//
//   CertificateDesign.fromJson / qrPosition   the portal's `layout.qr`
//   CertificateSheet                          QR centred on the saved point,
//                                             bottom-right when none is saved,
//                                             quiet zone around the code
//   CertificateQrDesign / qr_design, qr_color the template's QR look
//   qr_size                                   the mark's size, held on the sheet

import 'package:flutter/material.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/features/dashboard/data/certificate_data.dart';
import 'package:mobile/features/dashboard/presentation/widgets/certificate_sheet.dart';
import 'package:mobile/features/dashboard/presentation/widgets/certificate_verification_mark.dart';
import 'package:mobile/features/dashboard/presentation/utils/certificate_palette.dart';
import 'package:mobile/features/dashboard/presentation/widgets/certificate_qr_code.dart';

const _sheetWidth = 800.0;

Map<String, dynamic> _layout({Map<String, dynamic>? qr}) => {
  'headline': {'x': 50, 'y': 25},
  'title': {'x': 50, 'y': 43},
  'body': {'x': 50, 'y': 58},
  'seal': {'x': 50, 'y': 73},
  'signatures': {'x': 50, 'y': 88},
  'qr': ?qr,
};

CertificateDesign _design({
  Map<String, dynamic>? qr,
  String? qrDesign,
  String? qrColor,
  num? qrSize,
}) => CertificateDesign.fromJson({
  'accent': 'sky',
  'frame': 'plain',
  'layout': _layout(qr: qr),
  'qr_design': ?qrDesign,
  'qr_color': ?qrColor,
  'qr_size': ?qrSize,
  'headline': 'Certificate of Participation',
  'body': 'This certifies that Ana Reyes took part in Coastal Cleanup.',
});

CaresCertificate _certificate(
  CertificateDesign design, {
  String orientation = 'landscape',
}) => CaresCertificate(
  id: 'cert-1',
  title: 'Community Participation',
  eventName: 'Coastal Cleanup',
  organization: 'UCLM CARES Office',
  issuedDate: DateTime(2026, 12, 4),
  certificateNumber: 'CERT-2026-000001',
  hoursCompleted: 4,
  verificationCode: 'CERT-2026-000001-4BDEB5B8',
  verificationUrl: 'https://cares-online.com/verify/CERT-2026-000001-4BDEB5B8',
  recipientName: 'Ana Reyes',
  orientation: orientation,
  design: design,
);

Future<void> _pumpSheet(
  WidgetTester tester,
  CaresCertificate certificate,
) async {
  tester.view.physicalSize = const Size(1200, 1400);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(
    MaterialApp(
      home: Align(
        alignment: Alignment.topLeft,
        child: SizedBox(
          width: _sheetWidth,
          child: CertificateSheet(certificate: certificate),
        ),
      ),
    ),
  );
}

Rect _sheetRect(WidgetTester tester) =>
    tester.getRect(find.byType(CertificateSheet));

/// Blocks are placed inside the frame's hairline border, in shares of the
/// whole sheet's size, like every other block.
Rect _drawArea(WidgetTester tester) => tester.getRect(
  find
      .descendant(
        of: find.byType(CertificateSheet),
        matching: find.byType(Stack),
      )
      .first,
);

void main() {
  setUp(() {
    dotenv.testLoad(
      fileInput: 'APP_ENV=development\nDEVELOPMENT_ORIGIN=http://api.test/\n',
    );
  });

  group('CertificateDesign.qrPosition', () {
    test('reads the QR position the portal saved', () {
      final position = _design(qr: {'x': 12, 'y': 90}).qrPosition;
      expect(position?.x, 12);
      expect(position?.y, 90);
    });

    test('is null on a design saved before the QR could move', () {
      expect(_design().qrPosition, isNull);
    });
  });

  group('QR design and colour', () {
    test('reads the design and colour the portal saved', () {
      final design = _design(qrDesign: 'rounded', qrColor: 'accent');
      expect(design.qrDesign, 'rounded');
      expect(design.qrColor, 'accent');
    });

    test('keeps the plain black square on designs saved before the choice', () {
      final design = _design();
      expect(design.qrDesign, 'classic');
      expect(design.qrColor, 'ink');
    });

    test('maps each portal design to its drawing', () {
      expect(
        CertificateQrDesign.fromName('classic'),
        CertificateQrDesign.classic,
      );
      expect(CertificateQrDesign.fromName('dots'), CertificateQrDesign.dots);
      expect(
        CertificateQrDesign.fromName('rounded'),
        CertificateQrDesign.rounded,
      );
      expect(
        CertificateQrDesign.fromName('round_eyes'),
        CertificateQrDesign.roundEyes,
      );
      expect(
        CertificateQrDesign.fromName('something_new'),
        CertificateQrDesign.classic,
      );
      expect(CertificateQrDesign.fromName(null), CertificateQrDesign.classic);
    });

    test('dots and rounded eyes are the only things a design changes', () {
      expect(CertificateQrDesign.classic.roundModules, isFalse);
      expect(CertificateQrDesign.classic.roundedEyes, isFalse);
      expect(CertificateQrDesign.dots.roundModules, isTrue);
      expect(CertificateQrDesign.dots.roundedEyes, isFalse);
      expect(CertificateQrDesign.rounded.roundModules, isTrue);
      expect(CertificateQrDesign.rounded.roundedEyes, isTrue);
      expect(CertificateQrDesign.roundEyes.roundModules, isFalse);
      expect(CertificateQrDesign.roundEyes.roundedEyes, isTrue);
    });

    testWidgets('draws the saved design in the sheet accent', (tester) async {
      await _pumpSheet(
        tester,
        _certificate(
          _design(qr: {'x': 50, 'y': 50}, qrDesign: 'dots', qrColor: 'accent'),
        ),
      );

      final code = tester.widget<CertificateQrCode>(
        find.byType(CertificateQrCode),
      );
      expect(code.design, CertificateQrDesign.dots);
      expect(code.color, certificatePalette('sky').headline);
      expect(code.data, contains('/verify/CERT-2026-000001-4BDEB5B8'));
    });

    testWidgets('draws an older certificate as the plain black square', (
      tester,
    ) async {
      await _pumpSheet(tester, _certificate(_design()));

      final code = tester.widget<CertificateQrCode>(
        find.byType(CertificateQrCode),
      );
      expect(code.design, CertificateQrDesign.classic);
      expect(code.color, certificateInk);
    });
  });

  group('CertificateSheet QR placement', () {
    testWidgets('centres the QR mark on the saved position', (tester) async {
      await _pumpSheet(tester, _certificate(_design(qr: {'x': 12, 'y': 85})));

      final sheet = _sheetRect(tester);
      final area = _drawArea(tester);
      final mark = tester.getRect(find.byType(CertificateVerificationMark));
      expect(mark.center.dx, closeTo(area.left + sheet.width * 0.12, 0.5));
      expect(mark.center.dy, closeTo(area.top + sheet.height * 0.85, 0.5));
    });

    testWidgets('follows the saved position on a portrait sheet', (
      tester,
    ) async {
      await _pumpSheet(
        tester,
        _certificate(_design(qr: {'x': 80, 'y': 10}), orientation: 'portrait'),
      );

      final sheet = _sheetRect(tester);
      final area = _drawArea(tester);
      final mark = tester.getRect(find.byType(CertificateVerificationMark));
      expect(sheet.height, closeTo(sheet.width * 4 / 3, 0.5));
      expect(mark.center.dx, closeTo(area.left + sheet.width * 0.80, 0.5));
      expect(mark.center.dy, closeTo(area.top + sheet.height * 0.10, 0.5));
    });

    testWidgets('keeps the bottom-right corner when no position is saved', (
      tester,
    ) async {
      await _pumpSheet(tester, _certificate(_design()));

      final sheet = _sheetRect(tester);
      final area = _drawArea(tester);
      final mark = tester.getRect(find.byType(CertificateVerificationMark));
      expect(mark.right, closeTo(area.right - sheet.width * 0.035, 0.5));
      expect(mark.bottom, closeTo(area.bottom - sheet.height * 0.035, 0.5));
    });

    testWidgets('keeps the whole mark on the sheet when placed at an edge', (
      tester,
    ) async {
      for (final qr in [
        {'x': 100, 'y': 100},
        {'x': 0, 'y': 0},
      ]) {
        await _pumpSheet(tester, _certificate(_design(qr: qr)));

        final area = _drawArea(tester);
        final mark = tester.getRect(find.byType(CertificateVerificationMark));
        expect(mark.left, greaterThanOrEqualTo(area.left - 0.5));
        expect(mark.top, greaterThanOrEqualTo(area.top - 0.5));
        expect(mark.right, lessThanOrEqualTo(area.right + 0.5));
        expect(mark.bottom, lessThanOrEqualTo(area.bottom + 0.5));
      }
    });

    testWidgets('leaves a quiet zone of white around the code', (tester) async {
      await _pumpSheet(tester, _certificate(_design(qr: {'x': 50, 'y': 50})));

      final code = tester.getRect(find.byType(CertificateQrCode));
      final pad = find.ancestor(
        of: find.byType(CertificateQrCode),
        matching: find.byType(Container),
      );
      final box = tester.getRect(pad.first);
      final quietZone = code.width / 8;
      expect(code.width, closeTo(_sheetWidth * 0.085, 0.5));
      expect(code.left - box.left, closeTo(quietZone, 0.5));
      expect(box.bottom - code.bottom, closeTo(quietZone, 0.5));
      expect(tester.widget<Container>(pad.first).color, Colors.white);
    });

    testWidgets('draws no QR on a certificate without a verification link', (
      tester,
    ) async {
      await _pumpSheet(
        tester,
        CaresCertificate(
          id: 'cert-2',
          title: 'Community Participation',
          eventName: 'Coastal Cleanup',
          organization: 'UCLM CARES Office',
          issuedDate: DateTime(2026, 12, 4),
          certificateNumber: 'CERT-2026-000002',
          hoursCompleted: 4,
          design: _design(qr: {'x': 12, 'y': 90}),
        ),
      );

      expect(find.byType(CertificateVerificationMark), findsNothing);
    });
  });

  group('QR size', () {
    test('reads the size the portal saved', () {
      expect(_design(qrSize: 24).qrSize, 24);
      expect(_design(qrSize: 14.5).qrSize, 14.5);
    });

    test('keeps the size it always printed at on older designs', () {
      expect(_design().qrSize, 17);
    });

    Rect codeRect(WidgetTester tester) =>
        tester.getRect(find.byType(CertificateQrCode));

    Rect padRect(WidgetTester tester) => tester.getRect(
      find
          .ancestor(
            of: find.byType(CertificateQrCode),
            matching: find.byType(Container),
          )
          .first,
    );

    for (final size in [14.0, 17.0, 24.0, 30.0]) {
      testWidgets('draws a $size% mark with the code at half of it', (
        tester,
      ) async {
        await _pumpSheet(
          tester,
          _certificate(_design(qr: {'x': 50, 'y': 50}, qrSize: size)),
        );

        final mark = tester.getRect(find.byType(CertificateVerificationMark));
        final code = codeRect(tester);
        final pad = padRect(tester);
        expect(mark.width, closeTo(_sheetWidth * size / 100, 0.5));
        expect(code.width, closeTo(_sheetWidth * size / 200, 0.5));
        // The quiet zone grows with the code.
        expect(code.left - pad.left, closeTo(code.width / 8, 0.5));
        expect(
          mark.height,
          closeTo(_sheetWidth * 0.148 * size / 17, _sheetWidth * 0.004),
        );
      });
    }

    testWidgets('scales the captions with the mark', (tester) async {
      double codeCaption() => tester
          .widget<Text>(find.text('CERT-2026-000001-4BDEB5B8'))
          .style!
          .fontSize!;

      await _pumpSheet(tester, _certificate(_design(qr: {'x': 50, 'y': 50})));
      final base = codeCaption();
      await _pumpSheet(
        tester,
        _certificate(_design(qr: {'x': 50, 'y': 50}, qrSize: 25.5)),
      );
      expect(codeCaption(), closeTo(base * 1.5, 0.01));
    });

    testWidgets('holds a size outside the limits to the nearest limit', (
      tester,
    ) async {
      for (final (saved, drawn) in [(5, 14), (60, 30)]) {
        await _pumpSheet(
          tester,
          _certificate(_design(qr: {'x': 50, 'y': 50}, qrSize: saved)),
        );
        final mark = tester.getRect(find.byType(CertificateVerificationMark));
        expect(mark.width, closeTo(_sheetWidth * drawn / 100, 0.5));
      }
    });

    testWidgets('keeps the largest mark whole at every edge and orientation', (
      tester,
    ) async {
      for (final orientation in ['landscape', 'portrait']) {
        for (final qr in [
          {'x': 100, 'y': 100},
          {'x': 0, 'y': 0},
          {'x': 100, 'y': 0},
          {'x': 0, 'y': 100},
        ]) {
          await _pumpSheet(
            tester,
            _certificate(_design(qr: qr, qrSize: 30), orientation: orientation),
          );

          final area = _drawArea(tester);
          final mark = tester.getRect(find.byType(CertificateVerificationMark));
          expect(mark.left, greaterThanOrEqualTo(area.left - 0.5));
          expect(mark.top, greaterThanOrEqualTo(area.top - 0.5));
          expect(mark.right, lessThanOrEqualTo(area.right + 0.5));
          expect(mark.bottom, lessThanOrEqualTo(area.bottom + 0.5));
        }
      }
    });
  });
}
